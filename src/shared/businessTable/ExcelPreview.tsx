import { memo, useState } from "react";
import { getPageRange } from "../../utils/getPageRange/getPageRange";
import { excelValue } from "./spreadsheet";
import { excelColumnWidth, totalLayout } from "./spreadsheetLayout";
import type { TableField, TableRecord, TableSummaryGroup } from "./types";

interface Props {
  columns: TableField[];
  readable: TableField[];
  rows: TableRecord[];
  project?: (row: TableRecord) => TableRecord;
  count: number;
  offset: number;
  totals?: string[];
  groups?: TableSummaryGroup[];
  styled: boolean;
  remote: boolean;
}

const money = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const financial = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
const numberFormat = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 8 });

function columnLetter(index: number) {
  let result = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    result = String.fromCharCode(65 + (n - 1) % 26) + result;
  }
  return result;
}

function numericText(value: number, field: TableField, formatted: boolean) {
  if (field.type === "money") return money.format(value);
  if (field.financial) return financial.format(value);
  return formatted ? numberFormat.format(value) : String(value);
}

function DetailCell({ row, field, visible }: { row: TableRecord; field: TableField; visible: boolean }) {
  if (!visible) return <td className="bt-sheet-muted">仅导出</td>;
  let value: ReturnType<typeof excelValue>;
  try {
    value = excelValue(row, field);
  } catch (error) {
    return <td className="bt-sheet-muted" title={error instanceof Error ? error.message : undefined}>格式异常</td>;
  }
  const text = value instanceof Date ? value.toISOString().slice(0, 16).replace("T", " ")
    : typeof value === "number" ? numericText(value, field, false) : value;
  return <td className={typeof value === "string" ? undefined : "bt-sheet-number"} title={text}>{text}</td>;
}

function ExcelPreview({ columns, readable, rows, count, offset, totals, groups, styled, remote, project }: Props) {
  const [page, setPage] = useState(1);
  const range = getPageRange({ total: rows.length, page, pageSize: 5 });
  if (!columns.length || !count || !rows.length) {
    return <small role="status">{!columns.length ? "请选择导出字段以预览工作表。" : "当前范围没有可预览的明细。"}</small>;
  }
  // 先取当前预览页，再应用导出限制。只获准导出原文的字段不能借预览显示。
  const allowed = new Set(readable.map(field => field.key));
  allowed.add("id");
  const sample = rows.slice(range.offset, range.end).map(row => project ? project(row) : row);
  const layout = totalLayout(columns, totals ?? [], styled);
  const footer = groups?.slice(0, 5).map(layout.cells) ?? (totals ? [layout.cells()] : []);
  const widths = columns.map((field, i) => Math.max(excelColumnWidth(field), ...footer.map(row => row[i].width)) * 7);
  return <section className="bt-sheet-preview" aria-label="Excel 导出预览">
    <div className="bt-sheet-toolbar">
      <strong>Excel 预览</strong>
      <small aria-live="polite">第 {offset + range.start}–{offset + range.end} 条，共 {count} 条 · {columns.length} 列</small>
      {range.totalPages > 1 && <div>
        <button type="button" disabled={!range.hasPrevious} onClick={() => setPage(range.page - 1)}>上一页</button>
        <button type="button" disabled={!range.hasNext} onClick={() => setPage(range.page + 1)}>下一页</button>
      </div>}
    </div>
    <div className="bt-sheet-frame">
      <div className="bt-sheet-scroll" role="region" tabIndex={0} aria-label="工作表，可横向滚动">
        <table aria-label="Sheet1" style={{ width: 48 + widths.reduce((sum, w) => sum + w, 0) }}>
          <colgroup><col style={{ width: 48 }} />{columns.map((field, i) => <col key={field.key} style={{ width: widths[i] }} />)}</colgroup>
          <thead>
            <tr className="bt-sheet-letters"><th aria-label="行号" />{columns.map((field, i) =>
              <th key={field.key} scope="col">{columnLetter(i)}</th>)}</tr>
            <tr className="bt-sheet-head"><th scope="row">1</th>{columns.map(field =>
              <th key={field.key} scope="col" title={field.label}>{field.label}</th>)}</tr>
          </thead>
          <tbody>{sample.map((row, i) => <tr key={row.id}>
            <th scope="row">{offset + range.start + i + 1}</th>
            {columns.map(field => <DetailCell key={field.key} row={row} field={field} visible={allowed.has(field.key)} />)}
          </tr>)}</tbody>
          <tfoot>{footer.map((cells, i) => <tr key={i} className={styled ? "bt-sheet-styled" : undefined}>
            <th scope="row">{groups ? count + 2 + i : "…"}</th>
            {cells.map(({ value, text }, j) => {
              const content = typeof value === "string" ? value : value === undefined || !Number.isFinite(value)
                ? (remote ? "服务端计算" : "仅导出")
                : (text ? text + "  " : "") + numericText(value, columns[j], styled || !!text);
              return <td key={columns[j].key} title={content} className={typeof value === "string" ? undefined : "bt-sheet-number"}>{content}</td>;
            })}
          </tr>)}</tfoot>
        </table>
      </div>
      <div className="bt-sheet-tabs"><span>Sheet1</span>
        {remote ? "仅预览已加载的明细，最终文件由服务端生成。"
          : totals && (groups?.length ?? 0) > 5 ? "预览前 5 组合计，导出包含所有分组。"
          : totals && !groups ? "受限分组合计仅写入文件。"
          : totals ? "合计按全部 " + count + " 条导出记录计算" : "仅导出明细"}
      </div>
    </div>
  </section>;
}

// 文件名和下载进度变化时，不重复计算预览中的派生字段。
export default memo(ExcelPreview);
