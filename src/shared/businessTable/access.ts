import { attachmentFilterKey, fieldValue, normalizeTableQuery } from "./model";
import type { BusinessTableProps, FieldValue, TableField, TableMask, TablePermissions, TableQuery, TableRecord, TableRowAction, TableSummary } from "./types";

export function maskValue(value: FieldValue, mask: TableMask) {
  if (value === "" || value == null) return "";
  const text = String(value);
  const chars = Array.from(text);
  if (mask === "phone" && /^\d{3}\*{4}\d{4}$/.test(text)) return text;
  if (mask === "phone" && /^\d{11}$/.test(text)) return text.slice(0, 3) + "****" + text.slice(-4);
  if (mask === "email" && /^[^@]+@[^@]+$/.test(text)) return chars[0] + "***" + text.slice(text.indexOf("@"));
  if (mask === "name" && chars.length > 1) return chars[0] + "**";
  if (mask === "partial" && chars.length >= 5) return chars.slice(0, 2).join("") + "****" + chars.slice(-2).join("");
  return "******";
}

export function tableAccess(schema: TableField[], permissions?: TablePermissions) {
  const modes = permissions?.fields;
  const masks = new Map<string, TableMask>();
  const denied = new Set<string>();
  const locked = new Set<string>();
  const definitions = new Map(schema.map(field => [field.key, field]));
  for (const [key, mode] of Object.entries(modes ?? {})) {
    if (key === "id" || mode === "edit") continue;
    locked.add(key);
    if (mode === "hidden") denied.add(key);
    else if (typeof mode === "object") masks.set(key, mode.mask);
  }
  const scoped = schema.filter(field => field.editableRows);
  for (const field of schema) {
    if (!field.archived) continue;
    denied.add(field.key);
    locked.add(field.key);
    masks.delete(field.key);
  }
  const restricted = denied.size > 0 || masks.size > 0 || scoped.some(field => field.redactOtherRows);
  const clear = (key: string) => !denied.has(key) && !masks.has(key) && !definitions.get(key)?.redactOtherRows;
  // 计算列没有声明来源时，不能确定其结果是否能反推隐藏值。
  if (restricted) {
    let previous: number;
    do {
      previous = denied.size;
      for (const field of schema) {
        if (!field.derive || field.dependsOn?.every(clear)) continue;
        denied.add(field.key);
        locked.add(field.key);
        masks.delete(field.key);
      }
    } while (previous !== denied.size);
  }
  const fields = schema.filter(f => !denied.has(f.key)).map((f): TableField => {
    if (masks.has(f.key)) return { key: f.key, label: f.label, type: "text", readonly: true, hidden: f.hidden };
    return locked.has(f.key) ? { ...f, readonly: true } : f;
  });
  const queryFields = fields.filter(f => clear(f.key));
  const writable = (key: string, id?: string) => {
    const field = definitions.get(key);
    if (field?.editableRows && (!id || !field.editableRows.includes(id))) return false;
    return !!field && key !== "id" && !locked.has(key) && !field.readonly && !field.derive;
  };
  const attachments = permissions?.attachments !== false;
  const canCreate = !schema.some(f => !f.archived && (locked.has(f.key) || f.editableRows) && f.required && !f.derive);
  const maskedKeys = new Set(masks.keys());
  function batchAllowed(batch?: BusinessTableProps["batchAction"]) {
    return !!batch && permissions?.batch !== false && [batch.field, ...Object.keys(batch.values ?? {})].every(key => writable(key));
  }
  function project(row: TableRecord, copy = false): TableRecord {
    if (!restricted && attachments && permissions?.detail !== false) return row;
    const values = restricted ? { ...row.values } : row.values;
    if (restricted) {
      for (const field of scoped) {
        if (field.redactOtherRows && !writable(field.key, row.id)) delete values[field.key];
      }
      for (const key of Object.keys(values)) {
        if (denied.has(key) || !definitions.has(key)) delete values[key];
      }
      for (const [key, mask] of masks) {
        const f = definitions.get(key);
        if (!f) continue;
        const value = fieldValue(row, f);
        values[f.key] = copy && permissions?.reveal ? value : maskValue(value, mask);
      }
    }
    return { id: row.id, version: row.version, deletedAt: row.deletedAt, deletedBy: row.deletedBy,
      values, details: !restricted && permissions?.detail !== false ? row.details : undefined,
      attachments: attachments ? row.attachments : undefined };
  }

  function sanitizeQuery(input: TableQuery, allowFiles: boolean, multi: boolean, statusKey?: string, scopeKey?: string) {
    const query = normalizeTableQuery(input, allowFiles && attachments, queryFields, multi);
    if (!restricted) return query;
    const status = statusKey && !clear(statusKey) ? "" : query.status;
    const scope = scopeKey && !clear(scopeKey) ? "" : query.scope;
    const filters = Object.entries(query.filters).filter(([key]) => key === attachmentFilterKey || clear(key));
    if (status === query.status && scope === query.scope && filters.length === Object.keys(query.filters).length) return query;
    return { ...query, status, scope, filters: Object.fromEntries(filters), page: 1 };
  }

  function summary(config?: TableSummary) {
    if (!config || !restricted) return config;
    if (config.groupBy && !clear(config.groupBy)) return undefined;
    return { ...config, fields: config.fields.filter(clear) };
  }

  function permits(action: TableRowAction) {
    if (!action.label.trim() || !action.key.trim()) return false;
    if (permissions?.actions && !permissions.actions.includes(action.key)) return false;
    if (action.print && permissions?.detail === false) return false;
    if (action.field && !clear(action.field)) return false;
    if (!Object.keys(action.values ?? {}).every(key => writable(key))) return false;
    return action.to === undefined || (!!action.field && writable(action.field));
  }

  // 保护字段不会作为更新值发送。受控本地数据则用原记录补齐，避免将星号写回业务数据。
  function changes(row: TableRecord, original?: TableRecord): TableRecord {
    if (!locked.size && !scoped.length && attachments && permissions?.detail !== false) return row;
    const values = { ...row.values };
    for (const field of scoped) if (!writable(field.key, row.id)) delete values[field.key];
    for (const key of locked) delete values[key];
    return {
      id: row.id, version: row.version, values: { ...original?.values, ...values },
      attachments: attachments ? row.attachments : original?.attachments,
      details: original?.details ?? row.details,
    };
  }
  return { fields, maskedKeys, queryFields, locked, clear, writable, canCreate, attachments, project, sanitizeQuery, summary, permits, changes, batchAllowed };
}

export function matchesAction(action: TableRowAction, row: TableRecord) {
  return action.from === undefined || (!!action.field && row.values[action.field] === action.from);
}
