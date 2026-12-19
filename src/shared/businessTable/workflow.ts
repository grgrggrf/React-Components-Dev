import type { tableAccess } from "./access";
import { validateRecord } from "./model";
import type { BusinessTableProps, DuplicatePolicy, TableAuditEntry, TableBatchResult, TableChange, TableRecord, TableWorkflow, TableWriteContext } from "./types";

export interface WriteRequest {
  type: TableChange["type"] | "restore";
  rows: TableRecord[];
  label: string;
  batch?: boolean;
  actionKey?: string;
  importPolicy?: DuplicatePolicy;
  overwriteIds?: string[];
  worksheetFields?: Record<string, string[]>;
}
export interface BatchReport extends TableBatchResult {
  request: WriteRequest;
  skipped: number;
}
type Access = ReturnType<typeof tableAccess>;
type Options = Pick<BusinessTableProps, "source" | "validate" | "validateBatchRow" | "onRowsChange"> & {
  signal?: AbortSignal;
  workflow: TableWorkflow;
  access: Access;
  rawRows: TableRecord[];
  setLocal?: (rows: TableRecord[]) => void;
};

export function isConflict(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const cause = error as { code?: string; status?: number; response?: { status?: number } };
  const status = cause.status ?? cause.response?.status;
  return ("code" in error && (error.code === 409 || error.code === 412)) || status === 409 || status === 412 || cause.code === "VERSION_CONFLICT";
}

function conflict(id: string) {
  return Object.assign(new Error(id + " 已被其他人修改或移除，请刷新后重试"), { code: "VERSION_CONFLICT" });
}

export function writeContext(request: WriteRequest, check?: boolean): TableWriteContext {
  const context: TableWriteContext = { batch: request.batch, actionKey: request.actionKey };
  if (request.worksheetFields) context.worksheetFields = request.worksheetFields;
  if (request.type === "import") {
    context.importPolicy = request.importPolicy ?? "skip";
    context.overwriteIds = request.overwriteIds ?? [];
    if (check && context.overwriteIds.length) {
      const versions = new Map(request.rows.map(row => [row.id, row.version]));
      context.versions = Object.fromEntries(context.overwriteIds.map(id => {
        const version = versions.get(id);
        if (version == null) throw new Error(id + " 缺少版本号，已阻止覆盖");
        return [id, version];
      }));
    }
  }
  if (check && request.type !== "create" && request.type !== "import") {
    context.versions = Object.fromEntries(request.rows.map(row => {
      if (row.version == null) throw new Error(row.id + " 缺少版本号，已阻止写入");
      return [row.id, row.version];
    }));
  }
  return context;
}

function auditEntry(action: string, at: string, operator: string, before?: TableRecord, after?: TableRecord): TableAuditEntry {
  const id = (after ?? before)!.id;
  const changes: TableAuditEntry["changes"] = [];
  if (before && after) {
    const keys = new Set([...Object.keys(before.values), ...Object.keys(after.values)]);
    for (const field of keys) {
      if (before.values[field] !== after.values[field])
        changes.push({ field, before: before.values[field], after: after.values[field] });
    }
    const a = before.attachments ?? [], b = after.attachments ?? [];
    if (a.length !== b.length || a.some((file, i) => file !== b[i]))
      changes.push({ field: "__attachments", before: a.length, after: b.length });
  }
  return { id, action, at, operator, changes };
}

// 未明确确认的记录不能推断为成功，也不能盲目重发。
function mergeResponse(result: TableBatchResult, rows: TableRecord[], response: TableBatchResult | void) {
  if (!response) {
    result.succeeded.push(...rows.map(row => row.id));
    return;
  }
  const successes = new Set(response.succeeded);
  const failures = new Map(response.failed.map(item => [item.id, item]));
  for (const { id } of rows) {
    const failure = failures.get(id);
    if (failure) result.failed.push(failure);
    else if (successes.has(id)) result.succeeded.push(id);
    else result.failed.push({ id, message: "服务端未确认结果，请刷新核对", retryable: false });
  }
}

export async function persist(request: WriteRequest, options: Options) {
  const { source, access, workflow, rawRows, validate, validateBatchRow } = options;
  const { type, batch } = request;
  const insert = type === "create" || type === "import";
  const replacing = new Set(type === "import" && request.importPolicy === "overwrite" ? request.overwriteIds : []);
  const existing = new Map(rawRows.map(row => [row.id, row]));
  const prepared = new Map<string, TableRecord>();
  const result: TableBatchResult = { succeeded: [], failed: [] };
  const entries: TableAuditEntry[] = [];
  const partial = batch && workflow.batchResults;
  for (const [index, row] of request.rows.entries()) {
    const old = existing.get(row.id);
    try {
      if (insert && ((old && !replacing.has(row.id)) || prepared.has(row.id))) throw new Error("记录编号已存在：" + row.id);
      if (replacing.has(row.id) && !source && (!old || old.deletedAt || (old.version ?? 0) !== (row.version ?? 0))) throw conflict(row.id);
      if (!insert && !source) {
        if (!old || !!old.deletedAt !== (type === "restore")) throw conflict(row.id);
        if (workflow.versionCheck && (row.version ?? 0) !== (old.version ?? 0)) throw conflict(row.id);
      }
      if (batch && (type === "update" || type === "delete")) {
        const reason = validateBatchRow?.(row, type, index);
        if (reason) throw new Error(reason);
      }
      if (type === "restore" || type === "delete") {
        prepared.set(row.id, source ? row : old!);
      } else {
        const edited = request.worksheetFields?.[row.id];
        if (edited && (!edited.length || edited.some(key => !access.writable(key, row.id)))) throw new Error("工作表包含不可编辑的字段");
        const merged = edited && old && !source
          ? { ...old, values: { ...old.values, ...Object.fromEntries(edited.map(key => [key, row.values[key]])) } }
          : old && replacing.has(row.id) && !source
          ? { ...old, values: { ...old.values, ...row.values } } : row;
        const updated = access.changes(merged, source ? undefined : old);
        const problem = validateRecord(edited ? merged : row, access.fields) || validate?.(source ? row : updated);
        if (problem) throw new Error(problem);
        prepared.set(row.id, updated);
      }
    } catch (error) {
      if (!partial) throw error;
      result.failed.push({ id: row.id, message: error instanceof Error ? error.message : "校验失败", retryable: !isConflict(error) });
    }
  }
  const records = [...prepared.values()];
  if (!records.length) return { result, entries };
  const ids = [...prepared.keys()];
  options.signal?.throwIfAborted();
  if (source) {
    const context = writeContext({ ...request, rows: records }, workflow.versionCheck);
    context.signal = options.signal;
    let response: void | TableBatchResult;
    if (type === "import" && source.importExcel) {
      response = await source.importExcel(records, context);
    } else if (type === "import" && replacing.size) {
      throw new Error("未配置覆盖导入接口");
    } else if (type === "restore") {
      if (!source.restore) throw new Error("未配置恢复接口");
      response = await source.restore(ids[0], context);
    } else if (type === "delete" && workflow.softDelete) {
      if (!source.softDelete) throw new Error("未配置软删除接口");
      response = await source.softDelete(ids, context);
    } else {
      response = await source.save(type === "delete" ? { type, ids } : { type, records }, context);
    }
    mergeResponse(result, records, response);
    if (!batch && !request.worksheetFields && result.failed.length) throw new Error(result.failed[0].message);
    return { result, entries };
  }

  const at = new Date().toISOString();
  const operator = workflow.operator?.trim() || "当前用户";
  for (const row of records) {
    const before = existing.get(row.id);
    let after: TableRecord | undefined = row;
    if (type === "delete") after = workflow.softDelete ? { ...row, deletedAt: at, deletedBy: operator } : undefined;
    if (type === "restore") {
      after = { ...row };
      delete after.deletedAt;
      delete after.deletedBy;
    }
    if (after && (workflow.versionCheck || before?.version !== undefined)) {
      const previous = before?.version ?? 0;
      after = { ...after, version: typeof previous === "number" ? previous + 1 : crypto.randomUUID() };
    }
    if (after) prepared.set(row.id, after);
    if (workflow.audit) entries.push(auditEntry(replacing.has(row.id) ? "覆盖导入" : request.label, at, operator, before, after));
  }
  const next = insert ? [...prepared.values()].filter(row => !replacing.has(row.id))
    .concat(replacing.size ? rawRows.map(row => prepared.get(row.id) ?? row) : rawRows)
    : type === "delete" && !workflow.softDelete ? rawRows.filter(row => !prepared.has(row.id))
    : rawRows.map(row => prepared.get(row.id) ?? row);
  await options.onRowsChange?.(next);
  options.signal?.throwIfAborted();
  options.setLocal?.(next);
  result.succeeded = ids;
  return { result, entries, saved: prepared };
}
