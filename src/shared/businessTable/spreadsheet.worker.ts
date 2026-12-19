import ExcelJS, { type Cell, type Worksheet } from "exceljs";
import { sumRows } from "./analysis";
import { excelColumnWidth, totalLayout } from "./spreadsheetLayout";
import type { RawCell, SheetData, WorkerRequest } from "./spreadsheet";

// 用工作簿命名区域识别本组件生成的合计行，保留编号或内容恰好叫“合计”的业务记录。
const totalMarker = "_BusinessTableTotals";

function appendTotals(sheet: Worksheet, job: Extract<WorkerRequest, { kind: "write" }>) {
  const { totals, columns, rows } = job;
  if (!totals || !rows.length) return;
  const groupIndex = columns.findIndex(field => field.key === totals.groupBy);
  if (totals.groupBy && groupIndex < 0) throw new Error("请同时导出分组字段");
  const layout = totalLayout(columns, totals.fields, !!totals.styled);
  const groups = sumRows(rows, layout.metrics, (row, field) => row[field.index],
    groupIndex < 0 ? undefined : row => row[groupIndex]);
  for (const group of groups) {
    const cells = layout.cells(group);
    const row = sheet.addRow(cells.map(cell => cell.value));
    row.getCell(1).addName(totalMarker);
    if (totals.styled) row.height = 24;
    cells.forEach(({ value, text, width }, index) => {
      // 普通合计行沿用明细列的格式。全为求和列时保留首格的条数标记。
      if (!totals.styled && !text) return;
      const cell = row.getCell(index + 1);
      if (totals.styled) {
        cell.font = { bold: true, color: { argb: "FF194D49" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F2EF" } };
        cell.alignment = { vertical: "middle", horizontal: typeof value === "number" ? "right" : "left", wrapText: true };
      }
      if (typeof value === "number") {
        const field = columns[index];
        const format = field.type === "money" ? "#,##0.00" : field.financial ? "#,##0.00######"
          : Number.isInteger(value) ? "#,##0" : "#,##0.########";
        cell.numFmt = text ? '"' + text + '  "' + format : format;
      }
      if (width) {
        const column = sheet.getColumn(index + 1);
        column.width = Math.max(column.width ?? 18, width);
      }
    });
  }
}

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
    const head = sheet.getRow(1);
    if (!head.cellCount || head.cellCount > 256) throw new Error("请在首行填写列名，最多支持 256 列");
    const headers = Array.from({ length: head.cellCount }, (_, index) => {
      const value = read(head.getCell(index + 1));
      return typeof value === "object" || value === "" ? "未命名列 " + (index + 1) : String(value);
    });
    const data: SheetData = { name: sheet.name, headers, date1904: !!book.properties.date1904, rows: [] };
    progress(30);
    sheet.eachRow((row, line) => {
      if (line === 1 || row.findCell(1)?.names.includes(totalMarker)) return;
      if (data.rows.length >= job.limit) throw new Error("单次导入最多 " + job.limit + " 行，请分批导入");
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
    column.width = excelColumnWidth(field);
    if (field.type === "money") column.numFmt = "#,##0.00";
    if (field.type === "number" && field.financial) column.numFmt = "#,##0.00######";
    if (field.type === "date") column.numFmt = "yyyy-mm-dd hh:mm";
    if (field.key === "id") column.numFmt = "@";
  });
  appendTotals(sheet, job);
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
