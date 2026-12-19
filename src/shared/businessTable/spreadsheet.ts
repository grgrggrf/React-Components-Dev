import { fieldValue, validateRecord } from "./model";
import type { ExcelColumn } from "./spreadsheetLayout";
import type { DuplicatePolicy, ImportIdentity, TableExportRequest, TableField, TableRecord, TableSource } from "./types";

export type RawCell = string | number | Date | { number: number; digits: number } | { error: string };
export interface SheetData {
  name: string;
  date1904: boolean;
  headers: string[];
  rows: { line: number; cells: RawCell[] }[];
}
export type WorkerRequest = { kind: "read"; file: File; limit: number }
  | { kind: "write"; columns: ExcelColumn[];
      rows: (string | number | Date)[][]; totals?: TableExportRequest["totals"] };
export interface Work {
  signal: AbortSignal;
  progress: (percent: number) => void;
}
export interface ImportIssue { line: number; message: string; cells: RawCell[] }
export interface Preview {
  valid: TableRecord[];
  issues: ImportIssue[];
  overwriteIds: string[];
  blocked: boolean;
}
const idField: TableField = { key: "id", label: "编号", type: "text", required: true };
const dayInMs = 86_400_000;

export function withId(fields: TableField[]) {
  return fields.some(field => field.key === "id") ? fields : [idField, ...fields];
}
export function fileBase(name: string) {
  return name.trim().replace(/\.(xlsx|pdf)$/i, "").replace(/[<>:"/\\|?*]/g, "_").slice(0, 120) || "表格";
}

function workBook<T>(job: WorkerRequest, { signal, progress }: Work): Promise<T> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./spreadsheet.worker.ts", import.meta.url), { type: "module" });
    function stop() {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    }
    function cancel() { stop(); reject(signal.reason); }
    signal.addEventListener("abort", cancel, { once: true });
    worker.onmessage = ({ data }) => {
      if (typeof data.progress === "number") { progress(data.progress); return; }
      stop();
      if (data.error) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = () => { stop(); reject(new Error("无法启动 Excel 处理任务，请检查 Worker 配置")); };
    try { worker.postMessage(job); } catch (e) { stop(); reject(e); }
  });
}

export function readWorkbook(file: File, maxMB: number, limit: number, work: Work) {
  if (!/\.xlsx$/i.test(file.name)) throw new Error("请选择 .xlsx 工作簿");
  if (file.size > maxMB * 1024 * 1024) throw new Error("文件超过 " + maxMB + " MB");
  return workBook<SheetData>({ kind: "read", file, limit }, work);
}

export async function yieldToPage(signal: AbortSignal) {
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  signal.throwIfAborted();
}
/** 以 UTC 表示 Excel 中无时区的墙上时间，避免浏览器时区造成跨日。 */
function dateText(value: string | number | Date, date1904: boolean) {
  let result: Date
  if (value instanceof Date) {
    result = value
  } else if (typeof value === 'number') {
    if (!date1904 && Math.floor(value) === 60) throw new Error('Excel 日期 1900-02-29 无效')
    const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, value < 60 ? 31 : 30)
    result = new Date(epoch + Math.round(value * dayInMs))
  } else {
    const match = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2})(?::([0-5]\d))?)?$/.exec(value)
    if (!match) throw new Error('日期请使用 Excel 日期或 YYYY-MM-DD HH:mm')
    const stamp = match[1] + 'T' + (match[2] ?? '00:00')
    result = new Date(stamp + ':00Z')
    if (!Number.isFinite(result.getTime()) || result.toISOString().slice(0, 16) !== stamp) throw new Error('日期或时间无效')
  }
  if (!Number.isFinite(result.getTime()) || result.getUTCFullYear() < 1 || result.getUTCFullYear() > 9999) throw new Error('日期超出有效范围')
  return result.toISOString().slice(0, 16).replace('T', ' ')
}

function readValue(value: RawCell, field: TableField, date1904: boolean) {
  if (value === "") return "";
  if (typeof value === "object" && !(value instanceof Date)) {
    if ("error" in value) throw new Error(value.error);
    if (field.key === "id") return String(value.number).padStart(value.digits, "0");
    value = value.number;
  }
  if (field.type === "date" || value instanceof Date) return dateText(value, date1904);
  if (field.type === "number" || field.type === "money") {
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error("请输入有效数字");
    return number;
  }
  return String(value);
}

export function matchHeaders(fields: TableField[], headers: string[]) {
  const normalize = (s: string) => s.normalize("NFKC").replace(/[\s_-]/g, "").toLowerCase();
  const normalized = headers.map(normalize);
  const mapping: Record<string, number> = {};
  const used = new Set<number>();
  for (const field of fields) {
    for (const word of [field.label, field.key, ...(field.key === "id" ? ["编号"] : [])]) {
      const name = normalize(word);
      const index = normalized.indexOf(name);
      if (index < 0 || used.has(index) || index !== normalized.lastIndexOf(name)) continue;
      mapping[field.key] = index;
      used.add(index);
      break;
    }
  }
  return mapping;
}

export function mappingError(fields: TableField[], mapping: Record<string, number>) {
  const missing = fields.filter(f => (f.key === "id" || f.required) && !(mapping[f.key] >= 0));
  if (missing.length) return "请匹配必填列 " + missing.map(f => f.label).join("、");
  const indexes = Object.values(mapping).filter(i => i >= 0);
  return indexes.length !== new Set(indexes).size ? "同一来源列只能匹配一个字段" : "";
}

export async function checkSheet(data: SheetData, fields: TableField[], mapping: Record<string, number>,
  policy: DuplicatePolicy, existing: ImportIdentity[], work: Work,
  validate?: (row: TableRecord) => string, source?: TableSource): Promise<Preview> {
  const problem = mappingError(fields, mapping);
  if (problem) throw new Error(problem);
  const issues: ImportIssue[] = [];
  const candidates = new Map<string, { record: TableRecord; sourceRow: SheetData["rows"][number] }>();
  const seen = new Set<string>();
  const idColumn = fields.find(field => field.key === "id") ?? idField;
  const valueColumns = fields.filter(field => field.key !== "id" && mapping[field.key] >= 0);
  let blocked = false;
  for (const [index, sourceRow] of data.rows.entries()) {
    if (index % 400 === 0) {
      work.progress(Math.floor(65 * index / data.rows.length));
      await yieldToPage(work.signal);
    }
    const record: TableRecord = { id: "", values: {} };
    try {
      function parse(field: TableField) {
        try {
          return readValue(sourceRow.cells[mapping[field.key]] ?? "", field, data.date1904);
        } catch (e) { throw new Error(field.label + " · " + (e instanceof Error ? e.message : "单元格无效"), { cause: e }); }
      }
      // 先查编号，避免其他单元格报错后漏掉本应终止整批导入的重复记录。
      record.id = String(parse(idColumn));
      if (policy === "abort" && record.id) {
        if (seen.has(record.id)) {
          blocked = true;
          throw new Error("文件内编号重复 · " + record.id);
        }
        seen.add(record.id);
      }
      for (const field of valueColumns) record.values[field.key] = parse(field);
      if (!record.id && Object.values(record.values).every(v => v === "")) continue;
      const reason = validateRecord(record, fields) || validate?.(record);
      if (reason) throw new Error(reason);
      const previous = candidates.get(record.id);
      if (previous) {
        if (policy !== "overwrite") throw new Error("文件内编号重复 · " + record.id);
        issues.push({ ...previous.sourceRow, message: "同编号采用最后一条有效记录" });
      }
      candidates.set(record.id, { record, sourceRow });
    } catch (e) {
      issues.push({ ...sourceRow, message: e instanceof Error ? e.message : "数据无效" });
    }
  }
  work.progress(65);
  const ids = policy === "abort" ? [...seen] : [...candidates.keys()];
  const identities = source?.inspectImport && ids.length
    ? await source.inspectImport(ids, work.signal) : existing;
  work.signal.throwIfAborted();
  const known = new Map(identities.map(item => [item.id, item]));
  if (policy === "abort" && ids.some(id => known.has(id))) blocked = true;
  const valid: TableRecord[] = [], overwriteIds: string[] = [];
  let index = 0;
  for (const [id, { record, sourceRow }] of candidates) {
    if (++index % 500 === 0) {
      work.progress(65 + Math.floor(34 * index / candidates.size));
      await yieldToPage(work.signal);
    }
    const old = known.get(id);
    if (old) {
      if (old.deletedAt || policy !== "overwrite") {
        issues.push({ ...sourceRow, message: old.deletedAt ? "编号已保留，不能导入" : "编号已存在 · " + id });
        continue;
      }
      record.version = old.version;
      overwriteIds.push(id);
    }
    valid.push(record);
  }
  work.progress(100);
  return { valid, overwriteIds, blocked, issues: issues.sort((a, b) => a.line - b.line) };
}
function templateRecord(fields: TableField[], sample?: TableRecord): TableRecord {
  const values = { ...sample?.values }
  if (!sample) {
    for (const field of fields) {
      if (field.key === 'id' || field.derive) continue
      if (field.type === 'date') values[field.key] = new Date().toISOString().slice(0, 10) + ' 09:00'
      else if (field.type === 'money' || field.type === 'number') values[field.key] = field.min ?? Math.min(1, field.max ?? 1)
      else if (field.type === 'select') values[field.key] = field.options?.[0] ?? ''
      else values[field.key] = field.required ? '示例' + field.label : ''
    }
  }
  return { id: '示例-' + (sample?.id ?? '001'), values }
}

export function excelValue(row: TableRecord, field: TableField) {
  const value = fieldValue(row, field)
  if ((field.type === 'money' || field.type === 'number') && String(value).trim() && Number.isFinite(Number(value))) {
    return Number(value)
  }
  if (field.type === 'date' && value) {
    const stamp = dateText(value, false).replace(' ', 'T')
    return new Date(stamp + ':00Z')
  }
  return value ?? ''
}

export async function makeWorkbook(fields: TableField[], records: TableRecord[], work: Work,
  options: { template?: boolean; totals?: TableExportRequest["totals"] } = {}) {
  const labels = fields.map(f => f.label);
  if (new Set(labels).size !== labels.length) throw new Error("请使用唯一的列标题");
  const rows = options.template ? [templateRecord(fields, records[0])] : records;
  const values: (string | number | Date)[][] = [];
  for (const [index, row] of rows.entries()) {
    if (index % 500 === 0) {
      work.progress(Math.floor(25 * index / rows.length));
      await yieldToPage(work.signal);
    }
    values.push(fields.map(field => excelValue(row, field)));
  }
  const columns = fields.map(({ key, type, label, financial, totalLabel }) => ({ key, type, label, financial, totalLabel }));
  return workBook<Blob>({ kind: "write", columns, rows: values, totals: options.template ? undefined : options.totals },
    { signal: work.signal, progress: n => work.progress(25 + Math.floor(n * 0.74)) });
}

export function issueBook(sheet: SheetData, issues: ImportIssue[], work: Work) {
  const columns = ["原始行号", "失败原因", ...sheet.headers].map((label, i) => ({ key: String(i), label, type: "text" as const }));
  const rows = issues.map(issue => [issue.line, issue.message, ...sheet.headers.map((_, i) => {
    const cell = issue.cells[i] ?? "";
    if (cell instanceof Date) return cell.toISOString();
    if (typeof cell === "object") return "error" in cell ? "[公式或特殊单元格]" : String(cell.number).padStart(cell.digits, "0");
    return cell;
  })]);
  return workBook<Blob>({ kind: "write", columns, rows }, work);
}
