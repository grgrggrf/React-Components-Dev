import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { dateOrderValue, fieldValue } from "./model";
import type { TableField, TableFormatRule, TableRecord, TableSummary, TableSummaryGroup } from "./types";

const numberFormat = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 8 });

export function displayValue(field: TableField, raw: number | string) {
  if (raw === "") return "—";
  if (field.type === "money") return formatCurrency(raw);
  return field.type === "number" ? numberFormat.format(Number(raw)) : String(raw);
}

function matches(row: TableRecord, field: TableField, rule: TableFormatRule) {
  const value = fieldValue(row, field);
  if (value === "" || String(rule.value).trim() === "") return false;
  if (rule.operator === "contains") return String(value).toLowerCase().includes(String(rule.value).toLowerCase());
  const numeric = field.type === "number" || field.type === "money";
  const normalize = (raw: string | number) => numeric ? Number(raw)
    : field.type === "date" ? dateOrderValue(raw) : String(raw);
  const left = normalize(value);
  const right = normalize(rule.value);
  if (numeric && (!Number.isFinite(left) || !Number.isFinite(right))) return false;
  switch (rule.operator) {
    case "eq": return left === right;
    case "neq": return left !== right;
    case "gt": return left > right;
    case "gte": return left >= right;
    case "lt": return left < right;
    case "lte": return left <= right;
  }
}

// 每条记录只匹配一次规则，单元格规则优先于整行规则，同级按配置顺序取首个。
export function createCellFormatter(fields: TableField[], rules?: TableFormatRule[]) {
  if (!rules?.length) return undefined;
  const compiled = rules.flatMap(rule => {
    const field = fields.find(f => f.key === rule.field);
    return field ? [{ field, rule, style: { color: rule.color, backgroundColor: rule.backgroundColor } }] : [];
  });
  type Style = { color?: string; backgroundColor?: string };
  const cache = new WeakMap<TableRecord, { row?: Style; cells: Map<string, Style> }>();
  return (record: TableRecord, key: string) => {
    let styles = cache.get(record);
    if (!styles) {
      styles = { cells: new Map() };
      for (const { rule, field, style } of compiled) {
        if (!matches(record, field, rule)) continue;
        if (rule.target === "row") styles.row ??= style;
        else if (!styles.cells.has(field.key)) styles.cells.set(field.key, style);
      }
      cache.set(record, styles);
    }
    return styles.cells.get(key) ?? styles.row;
  };
}

export function summaryFields(fields: TableField[], summary: TableSummary) {
  return fields.filter(f => (f.type === "money" || f.type === "number") && summary.fields.includes(f.key));
}

export function summarize(rows: TableRecord[], fields: TableField[], summary: TableSummary) {
  const groupField = fields.find(f => f.key === summary.groupBy);
  if (summary.groupBy && !groupField) return [];
  return sumRows(rows, summaryFields(fields, summary), fieldValue,
    groupField ? row => fieldValue(row, groupField) : undefined);
}

// 工作表按字段键取值，Excel Worker 按列下标取值，共用同一套分组和金额精度规则。
export function sumRows<Row, Field extends Pick<TableField, "key" | "type">>(
  rows: Row[], metrics: Field[], valueOf: (row: Row, field: Field) => unknown, groupOf?: (row: Row) => unknown,
) {
  const groups = new Map<string | undefined, TableSummaryGroup>();
  for (const row of rows) {
    const group = groupOf ? String(groupOf(row) ?? "") || "未分类" : undefined;
    let bucket = groups.get(group);
    if (!bucket) {
      bucket = { group, count: 0, sums: Object.fromEntries(metrics.map(f => [f.key, 0])) };
      groups.set(group, bucket);
    }
    bucket.count++;
    for (const field of metrics) {
      const n = Number(valueOf(row, field));
      if (!Number.isFinite(n)) continue;
      // 货币以分累加，避免大量小数相加后产生分位误差。
      bucket.sums[field.key] += field.type === "money" ? Math.round(n * 100) : n;
    }
  }
  for (const group of groups.values()) {
    for (const field of metrics) if (field.type === "money") group.sums[field.key] /= 100;
  }
  return [...groups.values()];
}
