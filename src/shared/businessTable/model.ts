import type { FieldFilter, FieldValue, TableField, TableQuery, TableRecord, TableSort } from "./types";

export const attachmentFilterKey = "$attachmentName";
export const maxPageSize = 100;

export function normalizePageSize(size: number) {
  return Number.isFinite(size) ? Math.min(maxPageSize, Math.max(1, Math.floor(size))) : 10;
}

export function normalizeTableQuery(query: TableQuery, allowAttachments: boolean, sortFields?: TableField[], multi = true): TableQuery {
  if (sortFields && (query.sort || query.thenBy)) {
    const keys = new Set(sortFields.map(f => f.key));
    const extra = Array.isArray(query.thenBy) ? query.thenBy : [];
    const raw = [query.sort, ...extra];
    const valid = raw.filter((s): s is TableSort =>
      !!s && (s.direction === "asc" || s.direction === "desc") && keys.delete(s.key));
    const rest = multi ? valid.slice(1) : [];
    const changed = query.thenBy !== undefined && (!rest.length || rest.length !== extra.length);
    if (valid[0] !== query.sort || changed) {
      query = { ...query, sort: valid[0], thenBy: rest.length ? rest : undefined };
    }
  }
  const pageSize = normalizePageSize(query.pageSize);
  if (!allowAttachments && attachmentFilterKey in query.filters) {
    const filters = { ...query.filters };
    delete filters[attachmentFilterKey];
    return { ...query, filters, page: 1, pageSize };
  }
  return pageSize === query.pageSize ? query : { ...query, pageSize };
}

export function fieldValue(record: TableRecord, field: TableField): FieldValue {
  if (field.derive) return field.derive(record);
  return field.key === "id" ? record.id : record.values[field.key] ?? "";
}

export function validateRecord(record: TableRecord, fields: TableField[]): string {
  if (!record.id.trim()) return "请填写记录编号";
  for (const field of fields) {
    if (field.derive || field.archived || (field.redactOtherRows && !field.editableRows?.includes(record.id))) continue;
    const value = fieldValue(record, field);
    if (String(value).trim() === "") {
      if (field.required) return "请填写" + field.label;
      continue;
    }
    if (field.type === "number" || field.type === "money") {
      const n = Number(value);
      if (!Number.isFinite(n)) return field.label + "必须为有效数字";
      if (field.integer && !Number.isSafeInteger(n)) return field.label + "必须为整数";
      if (field.min !== undefined && n < field.min) return field.label + "不能小于 " + field.min;
      if (field.max !== undefined && n > field.max) return field.label + "不能大于 " + field.max;
    }
    if (field.type === "select" && field.options && !field.options.includes(String(value))) return field.label + "的选项无效";
    if (field.type === "date") {
      const iso = String(value).replace(" ", "T");
      const dt = new Date(iso.slice(0, 10) + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(iso)
        || !Number.isFinite(dt.getTime()) || dt.toISOString().slice(0, 10) !== iso.slice(0, 10)) return field.label + "的日期无效";
    }
  }
  return "";
}

export function rangeError(field: TableField, rule?: FieldFilter) {
  if (!rule?.min || !rule.max) return "";
  const reversed = field.type === "date" ? rule.min > rule.max : Number(rule.min) > Number(rule.max);
  return reversed ? field.label + "的起始值不能大于结束值" : "";
}

function matches(value: FieldValue, field: TableField, rule: FieldFilter) {
  if (rule.text) {
    const text = String(value).toLocaleLowerCase();
    return field.type === "select" ? text === rule.text.toLocaleLowerCase() : text.includes(rule.text.trim().toLocaleLowerCase());
  }
  if (value === "") return !(rule.min || rule.max);
  if (field.type === "date") {
    const raw = String(value).replace("T", " ");
    const date = raw.length === 10 ? raw + " 00:00" : raw;
    return (!rule.min || date >= rule.min.replace("T", " ")) && (!rule.max || date <= rule.max.replace("T", " ") + (rule.max.length === 10 ? " 23:59" : ""));
  }
  return (!rule.min || Number(value) >= Number(rule.min)) && (!rule.max || Number(value) <= Number(rule.max));
}

const textOrder = new Intl.Collator("zh-CN", { numeric: true });

export function dateOrderValue(value: FieldValue) {
  return String(value).replace("T", " ").padEnd(16, " 00:00");
}

export function matchingRecords(rows: TableRecord[], fields: TableField[], query: Pick<TableQuery, "keyword" | "scope" | "filters" | "sort" | "thenBy">, scopeKey?: string) {
  const term = query.keyword.trim().toLocaleLowerCase();
  const filters = fields.filter(field => query.filters[field.key]);
  const fileName = query.filters[attachmentFilterKey]?.text?.trim().toLocaleLowerCase();
  const result = rows.filter(row => {
    if (query.scope && scopeKey && String(row.values[scopeKey] ?? "") !== query.scope) return false;
    if (fileName && !row.attachments?.some(file => file.name.toLocaleLowerCase().includes(fileName))) return false;
    if (term && !row.id.toLocaleLowerCase().includes(term)
      && !fields.some(field => String(fieldValue(row, field)).toLocaleLowerCase().includes(term))) return false;
    return filters.every(field => matches(fieldValue(row, field), field, query.filters[field.key]));
  });
  const sorts = query.sort ? [query.sort, ...(query.thenBy ?? [])] : [];
  const order = sorts.flatMap(sort => {
    const field = fields.find(item => item.key === sort.key);
    return field ? [{ field, sign: sort.direction === "asc" ? 1 : -1 }] : [];
  });
  if (order.length) result.sort((a, b) => {
    for (const { field, sign } of order) {
      const x = fieldValue(a, field), y = fieldValue(b, field);
      if (x === y) continue;
      if (x === "" || y === "") return x === "" ? 1 : -1;
      const diff = field.type === "money" || field.type === "number" ? Number(x) - Number(y)
        : field.type === "date" ? dateOrderValue(x).localeCompare(dateOrderValue(y))
        : textOrder.compare(String(x), String(y));
      if (diff) return sign * diff;
    }
    return 0;
  });
  return result;
}
