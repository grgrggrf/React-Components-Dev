import ExcelJS, { type Cell } from "exceljs";
import type { RawCell, SheetData, WorkerRequest } from "./spreadsheet";

function read(cell: Cell): RawCell {
  const value = cell.value;
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") {
    if (/^0{2,64}$/.test(cell.numFmt)) return { number: value, digits: cell.numFmt.length };
    return value;
  }
  if (value instanceof Date) return value;
  if (typeof value === "object" && "richText" in value) return value.richText.map(run => run.text).join("").trim();
  return { error: "公式或特殊单元格请先转换为值" };
}

function progress(value: number) { self.postMessage({ progress: value }); }

async function run(job: WorkerRequest) {
  const book = new ExcelJS.Workbook();
  if (job.kind === "read") {
    progress(5);
    await book.xlsx.load(await job.file.arrayBuffer());
    const sheet = book.worksheets[0];
    if (!sheet?.rowCount) throw new Error("工作表为空");
    if (sheet.rowCount > job.limit + 1) throw new Error("单次导入最多 " + job.limit + " 行，请分批导入");
    const head = sheet.getRow(1);
    if (!head.cellCount || head.cellCount > 256) throw new Error("请在首行填写列名，最多支持 256 列");
    const headers = Array.from({ length: head.cellCount }, (_, index) => {
      const value = read(head.getCell(index + 1));
      return typeof value === "object" || value === "" ? "未命名列 " + (index + 1) : String(value);
    });
    const data: SheetData = { name: sheet.name, headers, date1904: !!book.properties.date1904, rows: [] };
    progress(30);
    sheet.eachRow((row, line) => {
      if (line === 1) return;
      const cells: RawCell[] = [];
      row.eachCell((cell, n) => { if (n <= headers.length) cells[n - 1] = read(cell); });
      data.rows.push({ line, cells });
      if (line % 400 === 0) progress(30 + Math.floor(65 * line / sheet.rowCount));
    });
    return data;
  }
  const sheet = book.addWorksheet("Sheet1");
  sheet.addRow(job.columns.map(field => field.label));
  sheet.getRow(1).eachCell(cell => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF385D60" } };
  });
  job.rows.forEach((row, index) => {
    sheet.addRow(row);
    if (index % 400 === 0) progress(Math.floor(65 * index / job.rows.length));
  });
  job.columns.forEach((field, index) => {
    const column = sheet.getColumn(index + 1);
    column.width = Math.min(48, Math.max(field.type === "date" ? 24 : 18, field.label.length * 2 + 4));
    if (field.type === "money") column.numFmt = "#,##0.00";
    if (field.type === "date") column.numFmt = "yyyy-mm-dd hh:mm";
    if (field.key === "id") column.numFmt = "@";
  });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  progress(75);
  const buffer = await book.xlsx.writeBuffer();
  return new Blob([new Uint8Array(buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
  run(data).then(result => self.postMessage({ result })).catch(error => {
    self.postMessage({ error: error instanceof Error ? error.message : "工作簿处理失败" });
  });
};
