export type CellValue = string | number | null;

export interface ReportSheet {
  name: string;
  headers: string[];
  rows: CellValue[][];
  /** 从 0 开始。传入比例原值，例如 0.12。 */
  percentages?: number[];
}

export function reportCSV(sheet: ReportSheet) {
  function quote(cell: CellValue) {
    if (cell == null) return "";
    if (typeof cell === "number") return String(cell);
    // 引号只解决分隔符，不会阻止电子表格软件求值。
    const safe = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/.test(cell) ? "'" + cell : cell;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const rows = sheet.rows.map(row => row.map((value, i) =>
    typeof value === "number" && sheet.percentages?.includes(i) ? (value * 100).toFixed(2) + "%" : value));
  return new Blob(["\uFEFF", [sheet.headers, ...rows].map(row => row.map(quote).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" });
}

export async function reportWorkbook(sheets: ReportSheet[]) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  for (const { name, headers, rows, percentages } of sheets) {
    const sheet = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.columns = headers.map(header => ({ header, width: Math.max(19, header.length * 2 + 4) }));
    sheet.addRows(rows);
    const first = sheet.getRow(1);
    first.height = 24;
    first.eachCell(cell => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF245ACA" } };
    });
    headers.forEach((_, index) => {
      sheet.getColumn(index + 1).eachCell((cell, row) => {
        if (row > 1 && typeof cell.value === "number")
          cell.numFmt = percentages?.includes(index) ? "0.00%" : "#,##0.00";
        if (row > 1 && typeof cell.value === "string") cell.alignment = { wrapText: true };
      });
    });
  }
  return new Blob([await workbook.xlsx.writeBuffer()],
    { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
