import { useRequest } from "../network/context";
import { RequestError } from "../../utils/network/request";
import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { Modal } from "antd";
import { getPageRange } from "../../utils/getPageRange/getPageRange";
import { Filters } from "./Filters";
import { fieldValue, matchingRecords, maxPageSize, normalizePageSize, rangeError } from "./model";
import type { BusinessTableProps, RendererProps, TableAuditEntry, TableBatchResult, TableColumnLayout, TableQuery, TableRecord, TableSort, TableSource, TableSummary } from "./types";
import { isConflict, persist, writeContext, type BatchReport, type WriteRequest } from "./workflow";
import { matchesAction, tableAccess } from "./access";
import { RowOperations, RevealDialog, type RevealRequest } from "./RowOperations";
import { printRecord } from "./printRecord";
import { createCellFormatter } from "./analysis";
import { RowDetails, SortSettings, TableTotals } from "./TableAnalysis";
import { cleanLayout, preferenceStorageKey, readPreferences, useRememberView, usePinSpace, useTableToggle, viewColumns } from "./preferences";
import { ColumnSettings } from "./ColumnSettings";
import { useGovernance, type TableAuthority } from "./useGovernance";
import { GrantNotice } from "./GrantNotice";
import "./table.css";

const ExcelPanel = lazy(() => import("./ExcelPanel"));
const GovernancePanel = lazy(() => import("./GovernancePanel"));
const HistoryPanel = lazy(() => import("./WorkflowPanel").then(m => ({ default: m.HistoryPanel })));
const BatchPanel = lazy(() => import("./WorkflowPanel").then(m => ({ default: m.BatchPanel })));
const ConflictPanel = lazy(() => import("./WorkflowPanel").then(m => ({ default: m.ConflictPanel })));
const RecordDialog = lazy(() => import("./RecordDialog"));
const RecordAttachments = lazy(() => import("./RecordDialog").then(module => ({ default: module.RecordAttachments })));
const emptyRows: TableRecord[] = [];
const errorText = (e: unknown) => e instanceof Error ? e.message : "操作失败，请重试";
type Editor = { mode: "create" | "edit" | "detail"; row: TableRecord; initialError?: string };
type RemotePage = Awaited<ReturnType<TableSource["load"]>>;
type SheetDrafts = ReadonlyMap<string, { row: TableRecord; keys: ReadonlySet<string> }>;
export interface WorksheetEditorProps {
  children: ReactNode;
  fields: BusinessTableProps["fields"];
  records: TableRecord[];
  busy: boolean;
  writable: boolean;
  allowBatch: boolean;
  validate?: BusinessTableProps["validate"];
  onDraftsChange: (drafts: SheetDrafts) => void;
  save: (records: TableRecord[], changes: Record<string, string[]>) => Promise<TableBatchResult>;
}
interface WorkspaceProps extends BusinessTableProps {
  authority?: TableAuthority;
  Renderer: ComponentType<RendererProps>;
  worksheet?: {
    Editor?: ComponentType<WorksheetEditorProps>;
    frozenColumns?: number;
    columnOrder?: string[];
    defaultColumnOrder?: string[];
    onColumnOrderChange?: (next: string[]) => void;
  };
}

function useRemotePage(source: TableSource | undefined, query: TableQuery, revision: string,
  invalid: boolean, summary: TableSummary | undefined, blockSize?: number) {
  const run = useRequest();
  const request = useMemo(() => ({ source, query, revision, invalid, summary, blockSize }),
    [source, query, revision, invalid, summary, blockSize]);
  const [result, setResult] = useState<{ request: typeof request; data?: RemotePage; error?: string;
    more?: () => void; appending?: boolean; appendError?: string }>();
  useEffect(() => {
    if (!request.source || request.invalid) return;
    const controller = new AbortController();
    const { signal } = controller;
    let data: RemotePage | undefined;
    let page = 1;
    let loading = false;
    async function load() {
      if (loading || signal.aborted) return;
      loading = true;
      if (data) setResult({ request, data, appending: true });
      try {
        const params = request.blockSize ? { ...request.query, page, pageSize: request.blockSize } : request.query;
        const next = await run("读取表格", s => request.source!.load(params, s, request.summary), { signal, read:true });
        if (!Array.isArray(next?.rows) || !Number.isSafeInteger(next.total) || next.total < 0) throw new RequestError("invalid");
        if (signal.aborted) return;
        if (request.blockSize) {
          const previous = data?.rows ?? [];
          const seen = new Set(previous.map(row => row.id));
          const added = next.rows.filter(row => {
            if (seen.has(row.id)) return false;
            seen.add(row.id); return true;
          });
          if (previous.length < next.total && !added.length) throw new Error("未返回新记录，请检查分块接口或刷新重试");
          data = { ...data, ...next, rows: previous.concat(added) };
          page++;
        } else data = next;
        setResult({ request, data, more: request.blockSize && data.rows.length < data.total ? load : undefined });
      } catch (e) {
        if (!signal.aborted) setResult(data ? { request, data, more: load, appendError: errorText(e) } : { request, error: errorText(e) });
      } finally { loading = false; }
    }
    void load();
    return () => controller.abort();
  }, [request, run]);
  return result?.request === request ? result : undefined;
}
export function TableWorkspace(props: WorkspaceProps) {
  const [local, setLocal] = useState(props.defaultRows ?? emptyRows);
  const [entries, setEntries] = useState<TableAuditEntry[]>([]);
  const { authority, error, loading, retry, fields, permissions } = useGovernance(props, props.rows ?? local, setLocal);
  if (error) return <p role="alert">{error} <button type="button" onClick={retry}>重试</button></p>;
  if (loading) return <p role="status">正在同步表格权限…</p>;
  // 切换身份清空会话，临时权限到期保留草稿。
  const session = JSON.stringify([props.preferenceUserId, props.permissions, authority?.ctx.tableId,
    authority?.ctx.user.id, authority?.ctx.user.role, props.workflow?.softDelete, props.workflow?.versionCheck]);
  return <Workspace key={session} {...props} fields={fields} permissions={permissions} authority={authority} local={local} setLocal={setLocal}
    auditEntries={props.auditEntries ?? entries} onAuditChange={next => {
      if (!props.auditEntries) setEntries(next);
      props.onAuditChange?.(next);
    }} />;
}

function Workspace({ Renderer, fields: schema, title = "业务表格", noun = "记录", rows, local, setLocal, authority,
  workflow = {}, auditEntries = [], onAuditChange, validateBatchRow, excelOptions, virtualScroll,
  onRowsChange, source, query: externalQuery, defaultQuery, onQueryChange, validate, statusKey: statusFieldKey, scopeKey: scopeFieldKey,
  batchAction: batch, pageSize = 10, appearance = {}, permissions, rowActions = [], onRowAction,
  allowColumnPinning = true, allowColumnVisibility = true, allowColumnResize = true, worksheet,
  rowExpansion: expansionMode, renderExpandedRow, summary: totals, onSummaryEnabledChange, formatRules, allowMultiSort = false,
  columnLayout, defaultColumnLayout, onColumnLayoutChange, preferenceKey, preferenceUserId, rememberFilters = false,
  allowAttachments: files = true, maxAttachmentSizeMB, showAttachmentColumn = true, allowExcel = true
}: WorkspaceProps & { local: TableRecord[]; setLocal: (rows: TableRecord[]) => void }) {
  const run = useRequest();
  const access = useMemo(() => tableAccess(schema, permissions), [schema, permissions]);
  const { fields, maskedKeys } = access;
  const statusKey = statusFieldKey && access.clear(statusFieldKey) ? statusFieldKey : undefined;
  const scopeKey = scopeFieldKey && access.clear(scopeFieldKey) ? scopeFieldKey : undefined;
  const summaryConfig = useMemo(() => access.summary(totals), [access, totals]);
  const [showTotals, toggleTotals] = useTableToggle(summaryConfig?.defaultEnabled !== false, onSummaryEnabledChange);
  const summary = summaryConfig?.allowToggle && !showTotals ? undefined : summaryConfig;
  const allowAttachments = files && access.attachments;
  const canView = permissions?.detail !== false;
  const rowExpansion = canView ? expansionMode : undefined;
  const writable = !!source || rows === undefined || !!onRowsChange;
  const canEdit = writable && permissions?.edit !== false;
  const canDelete = writable && permissions?.delete !== false && (!workflow.softDelete || !source || !!source.softDelete);
  const canRestore = writable && workflow.softDelete && (permissions?.restore ?? (permissions?.delete !== false))
    && (!source || (!!source.trash && !!source.restore));
  const canAudit = workflow.audit && permissions?.audit !== false && (!source || !!source.audit);
  const canCreate = writable && permissions?.create !== false && access.canCreate;
  const canImport = writable && allowExcel && permissions?.importExcel !== false && access.canCreate;
  const canExport = allowExcel && permissions?.exportExcel !== false && (!authority || !source || !!source.exportFile);
  const batchAction = writable && access.batchAllowed(batch) ? batch : undefined;
  const actions = rowActions.filter(a => access.permits(a) && (!authority || !a.print || canExport)
    && (a.print || onRowAction || (source ? source.action : writable && a.to !== undefined)));
  const [pending, setPending] = useState<{ key: string; id: string; version?: TableRecord["version"] }>();
  const [history, setHistory] = useState<"audit" | "trash">();
  const [manage, setManage] = useState<"fields" | "grants">();
  const [report, setReport] = useState<BatchReport>();
  const [conflict, setConflict] = useState(false);
  const [reveal, setReveal] = useState<RevealRequest>();
  const [attachmentRow, setAttachmentRow] = useState<TableRecord>();
  const isWorksheet = !!worksheet;
  const storageKey = preferenceStorageKey(isWorksheet, preferenceKey, preferenceUserId);
  const initialLayout = { ...defaultColumnLayout, order: worksheet?.defaultColumnOrder ?? defaultColumnLayout?.order };
  function initialView() {
    const saved = readPreferences(storageKey, fields, rememberFilters);
    const query: TableQuery = saved.query ?? {
      keyword: "", scope: "", status: "", filters: {}, ...defaultQuery,
      page: Number.isFinite(defaultQuery?.page) ? Math.max(1, Math.floor(defaultQuery?.page ?? 1)) : 1,
      pageSize: normalizePageSize(defaultQuery?.pageSize ?? pageSize),
    };
    return { storageKey, layout: saved.layout ?? initialLayout, query };
  }
  const [view, setView] = useState(initialView);
  if (view.storageKey !== storageKey) setView(initialView());
  const internalQuery = view.query;
  const setInternalQuery = useCallback((next: TableQuery) => setView(prev => ({ ...prev, query: next })), []);
  const requestedQuery = externalQuery ?? internalQuery;
  const query = useMemo(() => access.sanitizeQuery(requestedQuery, allowAttachments, allowMultiSort, statusFieldKey, scopeFieldKey),
    [access, requestedQuery, allowAttachments, allowMultiSort, statusFieldKey, scopeFieldKey]);
  if (externalQuery === undefined && query !== internalQuery) setInternalQuery(query);
  const setQuery = useCallback((update: (prev: TableQuery) => TableQuery) => {
    const next = update(query);
    if (next === query) return;
    if (externalQuery === undefined) setInternalQuery(next);
    onQueryChange?.(next);
  }, [externalQuery, query, onQueryChange, setInternalQuery]);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sorts = useMemo(() => query.sort ? [query.sort, ...(query.thenBy ?? [])] : [], [query.sort, query.thenBy]);
  function changeSort(next: TableSort[]) {
    setQuery(prev => ({ ...prev, page: 1, sort: next[0], thenBy: next.length > 1 ? next.slice(1) : undefined }));
  }
  const cellFormat = useMemo(() => createCellFormatter(fields, formatRules?.filter(rule => access.clear(rule.field))), [access, fields, formatRules]);
  const columnsId = useId();
  const hasSettings = allowColumnPinning || allowColumnVisibility || allowColumnResize;
  const base = columnLayout ?? view.layout;
  const order = isWorksheet ? worksheet?.columnOrder ?? base.order : undefined;
  const layout = useMemo(() => cleanLayout({ ...base, order }, fields), [base, fields, order]);
  const saveFailed = useRememberView(storageKey, layout, rememberFilters ? query : undefined);
  const actionWidth = Math.max(80, (isWorksheet ? 16 : 34) + [canView, canEdit, canDelete].filter(Boolean).length * 44 + (actions.length ? 88 : 0));
  const columns = viewColumns(fields, allowAttachments && showAttachmentColumn, layout, isWorksheet, actionWidth);
  const freeze = worksheet?.frozenColumns ?? 0;
  const frozen = columns.filter(c => !c.hidden && c.id.startsWith("field:")).slice(0, freeze);
  const pinLayout = frozen.length ? { ...layout, pinned: { ...(allowColumnPinning ? layout.pinned : {}),
    ...Object.fromEntries(frozen.map(c => [c.id, "left" as const])) } } : layout;
  const { container, pinned, limited } = usePinSpace(columns, pinLayout, isWorksheet, allowColumnPinning || !!frozen.length, !!rowExpansion);
  const hidden = new Set(layout.hidden);
  const displayFields = fields.map(field => hidden.has("field:" + field.key) ? { ...field, hidden: true } : field);
  const showFiles = allowAttachments && showAttachmentColumn && !hidden.has("__attachments");
  function updateLayout(next: TableColumnLayout) {
    const value = cleanLayout(next, fields);
    if (columnLayout === undefined) setView(prev => ({ ...prev, layout: value }));
    onColumnLayoutChange?.(value);
    if (worksheet && JSON.stringify(value.order ?? []) !== JSON.stringify(layout.order ?? []))
      worksheet.onColumnOrderChange?.(value.order ?? []);
  }
  const columnsView: RendererProps["columnsView"] = {
    pinned, widths: layout.widths ?? {}, resizable: allowColumnResize,
    resize: widths => updateLayout({ ...layout, widths: { ...layout.widths, ...widths } }),
    order: layout.order ?? [], move: order => updateLayout({ ...layout, order }),
  };
  const [revision, refresh] = useState(0);
  const [editor, setEditor] = useState<Editor>();
  const [excel, setExcel] = useState<"import" | "export" | "tasks" | "closed">();
  const excelMode = (excel === "import" ? canImport : canExport) ? excel : undefined;
  const previewId = useId();
  const canPreview = canExport && excelOptions?.allowInlinePreview !== false && (!source || !!source.exportFile);
  const [previewOpen, togglePreview] = useTableToggle(!!excelOptions?.defaultInlinePreview, excelOptions?.onInlinePreviewChange);
  const showPreview = canPreview && previewOpen;
  const previewing = showPreview || excelMode === "export";
  const [previewSelected, setPreviewSelected] = useState(false);
  function changePreview(open: boolean) {
    setPreviewSelected(false);
    togglePreview(open);
  }
  const [deleting, setDeleting] = useState<TableRecord[]>([]);
  const [bulkDelete, setBulkDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [selection, setSelection] = useState<Map<string, TableRecord>>(() => new Map());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sheetDrafts, setSheetDrafts] = useState<SheetDrafts>();
  const [sheetRevision, resetSheet] = useState(0);
  const SheetEditor = worksheet?.Editor;
  const pendingEdits = !!SheetEditor && !!sheetDrafts?.size;
  const saving = useRef(false);
  // 受控调用方也可直接切换筛选，远程模式不能沿用旧条件下跨页勾选的编号。
  const selectionScope = JSON.stringify([query.keyword, query.scope, query.status, query.filters, authority?.signature]);
  const [selectedFor, setSelectedFor] = useState({ source, selectionScope });
  if (selection.size && (selectedFor.source !== source || selectedFor.selectionScope !== selectionScope)) {
    setSelection(new Map());
  }
  const lastSize = useRef(pageSize);
  useEffect(() => {
    if (pageSize === lastSize.current) return;
    lastSize.current = pageSize;
    const size = normalizePageSize(pageSize);
    setQuery(prev => prev.pageSize === size ? prev : { ...prev, pageSize: size, page: 1 });
  }, [pageSize, setQuery]);
  const filterError = fields.map(f => rangeError(f, query.filters[f.key])).find(Boolean);
  // JSX 内联的合计配置可能每次渲染都创建新对象。仅在请求内容变化时重载远端数据。
  const summaryKey = source && summary && summary.scope !== "page"
    ? JSON.stringify({ scope: summary.scope, fields: summary.fields, groupBy: summary.groupBy }) : "";
  const requestedSummary = useMemo<TableSummary | undefined>(() => summaryKey ? JSON.parse(summaryKey) : undefined, [summaryKey]);
  const virtualHeight = virtualScroll ? Math.min(1200, Math.max(180, virtualScroll.height ?? 420)) : undefined;
  const blockSize = virtualScroll ? Math.min(1000, Math.max(1, Math.floor(virtualScroll.blockSize ?? 100))) : undefined;
  const remote = useRemotePage(source, query, revision + (authority?.signature ?? ""), !!filterError, requestedSummary, blockSize);
  const loading = !!source && !remote && !filterError;
  const rawRows = source ? remote?.data?.rows || emptyRows : rows ?? local;
  const allRows = useMemo(() => {
    const active = rawRows.filter(row => !row.deletedAt);
    return permissions || schema.some(f => f.archived) ? active.map(row => access.project(row)) : active;
  }, [rawRows, access, permissions, schema]);
  const {keyword, scope, status, filters, sort, thenBy} = query;
  const candidates = useMemo(() => filterError ? emptyRows : source ? allRows : matchingRecords(allRows, fields, { keyword, scope, filters, sort, thenBy }, scopeKey),
    [source, allRows, fields, keyword, scope, filters, sort, thenBy, scopeKey, filterError]);
  const counts = useMemo(() => {
    if (source) return remote?.data?.statusCounts;
    if (!statusKey) return undefined;
    const result: Record<string, number> = Object.create(null);
    for (const row of candidates) {
      const key = String(row.values[statusKey] ?? "");
      result[key] = (result[key] ?? 0) + 1;
    }
    result[""] = candidates.length;
    return result;
  }, [source, remote, statusKey, candidates]);
  const matched = useMemo(() => source || !statusKey || !status ? candidates : candidates.filter(row => String(row.values[statusKey]) === status),
    [source, candidates, statusKey, status]);
  const { total, page, totalPages: pages, offset, start, hasPrevious, hasNext } = getPageRange({
    total: source ? remote?.data?.total ?? 0 : matched.length,
    page: query.page, pageSize: query.pageSize,
  });
  const adjustPage = !blockSize && !loading && !remote?.error && !filterError && query.page > pages;
  if (adjustPage && externalQuery === undefined) setInternalQuery({ ...query, page });
  useEffect(() => {
    if (adjustPage && externalQuery !== undefined) onQueryChange?.({ ...query, page });
  }, [adjustPage, externalQuery, onQueryChange, query, page]);
  const windowKey = JSON.stringify([selectionScope, sort, thenBy, blockSize]);
  const [windowSize, setWindowSize] = useState({ key: windowKey, size: blockSize ?? 0 });
  if (windowSize.key !== windowKey) setWindowSize({ key: windowKey, size: blockSize ?? 0 });
  const visible = useMemo(() => source ? matched : blockSize ? matched.slice(0, windowSize.size)
    : matched.slice(offset, offset + query.pageSize), [source, matched, offset, query.pageSize, blockSize, windowSize.size]);
  const loadNext = source ? remote?.more : blockSize && visible.length < total
    ? () => setWindowSize({ key: windowKey, size: windowSize.size + blockSize }) : undefined;
  const [expanded, setExpanded] = useState<string[]>([]);
  if (expanded.length) {
    const visibleIds = new Set(visible.map(row => row.id));
    const active = rowExpansion ? expanded.filter(id => visibleIds.has(id)) : [];
    if (rowExpansion === "single" && active.length > 1) setExpanded(active.slice(-1));
    else if (active.length !== expanded.length) setExpanded(active);
  }
  const expansion: RendererProps["expansion"] = rowExpansion ? {
    keys: expanded,
    toggle: id => setExpanded(prev => prev.includes(id) ? prev.filter(key => key !== id)
      : rowExpansion === "single" ? [id] : [...prev, id]),
    render: renderExpandedRow ?? (row => <RowDetails fields={fields} row={row} />),
  } : undefined;
  const selectedRows = useMemo(() => source ? Array.from(selection.values()) : matched.filter(row => selection.has(row.id)),
    [source, selection, matched]);
  // 只覆盖当前仍可编辑的单元格。筛选、排序、版本校验和写入始终以已保存的数据为准。
  const draftView = useMemo(() => {
    if (!pendingEdits || !canEdit || !sheetDrafts) return { page: visible, filtered: matched, selected: selectedRows };
    const overlay = (row: TableRecord) => {
      const draft = sheetDrafts.get(row.id);
      if (!draft) return row;
      const values = { ...row.values };
      for (const key of draft.keys) {
        if (access.writable(key, row.id)) values[key] = draft.row.values[key];
      }
      return { ...row, values };
    };
    return {
      page: visible.map(overlay),
      filtered: previewing || (!source && summary && summary.scope !== "page") ? matched.map(overlay) : matched,
      selected: previewing ? selectedRows.map(overlay) : selectedRows,
    };
  }, [pendingEdits, canEdit, sheetDrafts, visible, matched, selectedRows, access, previewing, source, summary]);
  const selectedIds = selectedRows.map(row => row.id);
  const statusField = fields.find(f => f.key === statusKey), scopeField = fields.find(f => f.key === scopeKey);
  const choices = (key: string | undefined) => key ? [...new Set(allRows.map(row => String(row.values[key] ?? "")).filter(Boolean))] : [];
  const scopes = remote?.data?.scopes ?? scopeField?.options ?? choices(scopeKey);
  const statuses = statusField?.options ?? choices(statusKey);
  const hasFilters = !!(query.keyword || query.scope || query.status || Object.keys(query.filters).length);
  const snapshots = workflow.versionCheck ? selectedRows.map(row => selection.get(row.id) ?? row) : selectedRows;
  const eligible = batchAction ? snapshots.filter(row => row.values[batchAction.field] === batchAction.from) : emptyRows;

  function filter(patch: Partial<TableQuery>) {
    setQuery(prev => ({ ...prev, ...patch, page: 1 })); setSelection(new Map()); setMessage("");
  }
  function reset() { filter({ keyword: "", scope: "", status: "", filters: {} }); }
  function confirmDeletion(targets: TableRecord[], bulk = false) {
    setDeleteError(""); setBulkDelete(bulk); setDeleting(targets);
  }
  function addEntries(entries: TableAuditEntry[]) {
    if (!workflow.audit || !entries.length || source) return;
    const limit = Math.min(5000, Math.max(1, Math.floor(workflow.logLimit || 200)));
    onAuditChange?.([...entries, ...auditEntries].slice(0, limit));
  }
  async function commit(request: WriteRequest, skipped = 0, previous?: BatchReport) {
    authority?.assertFresh();
    if (saving.current) throw new Error("正在保存，请稍候");
    if (pendingEdits && !request.worksheetFields) throw new Error("请先保存或放弃工作表修改");
    const allowed = { create: canCreate, update: canEdit, delete: canDelete, import: canImport, restore: canRestore };
    const permitted = request.actionKey ? writable && actions.some(a => a.key === request.actionKey)
      : request.batch && request.type === "update" ? !!batchAction : allowed[request.type];
    const multiple = request.worksheetFields && Object.values(request.worksheetFields).flat().length > 1;
    if (!permitted || ((request.batch || multiple) && permissions?.batch === false)) throw new Error("无权执行此操作");
    saving.current = true; setBusy(true);
    try {
      const { result, entries, saved } = await run(request.worksheetFields ? "保存工作表" : "保存表格", signal => persist(request, {
        signal,
        source, rawRows, workflow, access, validate, validateBatchRow, onRowsChange,
        setLocal: rows === undefined ? setLocal : undefined,
      }), {timeoutMs:60000});
      addEntries(entries);
      if (source) refresh(n => n + 1);
      // 本地保存时保留预览正在查看的勾选项，同步更新其版本，避免下次操作沿用旧快照。
      if (request.worksheetFields && saved && showPreview && previewSelected) {
        setSelection(previous => {
          const next = new Map(previous);
          for (const [id, record] of saved) if (next.has(id)) next.set(id, access.project(record));
          return next;
        });
      } else setSelection(new Map());
      if (request.batch && (workflow.batchResults || result.failed.length)) {
        const succeeded = [...(previous?.succeeded ?? []), ...result.succeeded];
        const failed = [...(previous?.failed.filter(f => f.retryable === false) ?? []), ...result.failed];
        setReport({ request, skipped, succeeded, failed });
        setMessage(request.label + " · 成功 " + succeeded.length + " 条，失败 " + failed.length + " 条");
      } else setMessage(request.label + " · 已处理 " + result.succeeded.length + " 条");
      return result;
    } catch (e) {
      if (isConflict(e)) setConflict(true);
      if (e instanceof RequestError && ["lost","timeout","network",500,502,503,504].includes(e.code)) {
        if (source) refresh(n => n + 1);
        throw new Error(e.message + " 保存结果待确认，请核对最新记录再操作。", {cause:e});
      }
      throw e;
    } finally { saving.current = false; setBusy(false); }
  }
  async function retryFailures() {
    if (!report) return;
    const ids = new Set(report.failed.filter(item => item.retryable !== false).map(item => item.id));
    const targets = report.request.rows.filter(row => ids.has(row.id));
    if (!targets.length) return;
    try { await commit({ ...report.request, rows: targets }, report.skipped, report); }
    catch (e) {
      setReport({ ...report, failed: report.failed.map(item => ids.has(item.id)
        ? { ...item, message: errorText(e), retryable: false } : item) });
    }
  }
  function reloadAfterConflict() {
    if (pendingEdits) resetSheet(n => n + 1);
    setEditor(undefined); setConflict(false); setHistory(undefined); setReport(undefined);
    setDeleting([]); setPending(undefined); setSelection(new Map());
    refresh(n => n + 1);
    setMessage("已重新加载，请核对最新记录后再操作");
  }
  function create() {
    const values: TableRecord["values"] = {};
    for (const f of fields) {
      if (!access.writable(f.key)) continue;
      if (f.defaultValue !== undefined) { values[f.key] = f.defaultValue; continue; }
      if (f.type === "select" && f.options?.length) values[f.key] = f.options[0];
      if (f.type === "date") {
        const now = new Date(); values[f.key] = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace("T", " ");
      }
    }
    const id = "R-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    setEditor({ mode: "create", row: { id, values } });
  }
  async function saveRow(row: TableRecord) {
    const creating = editor?.mode === "create";
    await commit({ type: creating ? "create" : "update", rows: [row], label: creating ? "新增" : "编辑" });
    setEditor(undefined); if (creating) reset(); setMessage((creating ? "已新增 " : "已保存 ") + row.id);
  }
  async function batchUpdate() {
    if (!batchAction || !eligible.length) return;
    const records = eligible.map(row => ({ ...row, values: { ...row.values, ...batchAction.values, [batchAction.field]: batchAction.to } }));
    try { await commit({ type: "update", rows: records, batch: true, label: batchAction.label }, snapshots.length - records.length); }
    catch (e) { setMessage(errorText(e)); }
  }
  const pendingAction = actions.find(a => a.key === pending?.key);
  async function execute(key: string, id: string) {
    if (saving.current) return;
    const action = actions.find(a => a.key === key);
    const row = visible.find(item => item.id === id);
    if (workflow.versionCheck && pending && pending.version !== row?.version) {
      setPending(undefined); setConflict(true); return;
    }
    if (!action || !row || !matchesAction(action, row)) {
      setPending(undefined);
      setMessage("操作权限或记录状态已变化，请重新选择");
      return;
    }
    try {
      authority?.assertFresh();
      if (action.print) {
        if (authority) {
          const permitted = authority.exportAccess.fields.filter(f => displayFields.some(d => f.key === d.key));
          if (!canExport || !permitted.length) throw new Error("无权打印这些字段");
          printRecord(title, permitted, authority.exportAccess.project(row));
        } else printRecord(title, displayFields, row);
        setMessage("已打开打印窗口 · " + id);
        return;
      } else if (onRowAction || source?.action) {
        saving.current = true; setBusy(true);
        if (onRowAction) await run("表格操作", () => onRowAction(key, row));
        else await run("表格操作", signal => source!.action!(id, key, { ...writeContext({ type: "update", rows: [row], label: action.label, actionKey: key }, workflow.versionCheck), signal }));
        addEntries([{ id, action: action.label, operator: workflow.operator || "当前用户", at: new Date().toISOString(), changes: [] }]);
        if (source) refresh(n => n + 1);
        setSelection(new Map());
      } else if (action.field && action.to !== undefined) {
        const updated = { ...row, values: { ...row.values, ...action.values, [action.field]: action.to } };
        await commit({ type: "update", rows: [updated], label: action.label, actionKey: key });
      }
      setMessage("已执行" + action.label + " · " + id);
    } catch (e) { if (isConflict(e)) setConflict(true); setMessage(errorText(e)); }
    finally { setPending(undefined); saving.current = false; setBusy(false); }
  }
  const tableContent = loading ? <p className="bt-empty" role="status">正在加载记录…</p> : remote?.error ? <div className="bt-empty" role="alert"><strong>记录加载失败</strong>{remote.error}<button type="button" onClick={() => refresh(n => n + 1)}>重试</button></div>
      : !visible.length ? <div className="bt-empty" role="status">
        <strong>{filterError || (hasFilters ? "没有符合条件的" + noun : "暂无" + noun + "记录")}</strong>
        {hasFilters ? <><span>可移除上方条件，或查看全部记录。</span><button type="button" onClick={reset}>清空筛选，查看全部</button></>
          : canCreate && <button type="button" disabled={pendingEdits} onClick={create}>新增第一条{noun}</button>}
      </div> : <Renderer fields={displayFields} columnsView={columnsView} rows={draftView.page} appearance={appearance} selected={selectedIds} busy={busy} readOnly={!canEdit}
        showAttachmentColumn={showFiles} onAttachments={setAttachmentRow}
        actionWidth={actionWidth} maskedKeys={maskedKeys} versionCheck={workflow.versionCheck}
        virtualHeight={virtualHeight} onReachEnd={remote?.appendError ? undefined : loadNext}
        onDetail={canView ? row => setEditor({ mode: "detail", row }) : undefined}
        renderActions={row => <RowOperations disabled={busy || pendingEdits}
          detail={canView ? () => setEditor({ mode: "detail", row }) : undefined}
          edit={canEdit && (!authority || fields.some(f => access.writable(f.key, row.id))) ? () => setEditor({ mode: "edit", row }) : undefined}
          remove={canDelete ? () => confirmDeletion([row]) : undefined}
          actions={actions.filter(item => matchesAction(item, row))}
          run={action => action.confirm ? setPending({ key: action.key, id: row.id, version: row.version }) : void execute(action.key, row.id)} />}
        revealCell={permissions?.reveal && (!source || source.reveal) ? (row, field, value) =>
          <button type="button" className="bt-masked" aria-label={"查看" + field.label + "原文 " + row.id}
            onClick={() => {
              const original = !source && rawRows.find(r => r.id === row.id);
              const def = schema.find(f => f.key === field.key);
              setReveal({ id: row.id, key: field.key, label: field.label, localValue: original && def ? fieldValue(original, def) : undefined });
            }}>{value} · 查看</button> : undefined}
        onSelect={ids => {
          setSelectedFor({ source, selectionScope });
          const wanted = new Set(ids);
          setSelection(prev => {
            const next = new Map(prev);
            for (const row of visible) {
              if (wanted.has(row.id)) next.set(row.id, next.get(row.id) ?? row);
              else next.delete(row.id);
            }
            return next;
          });
        }}
        expansion={expansion} cellFormat={cellFormat} sorts={sorts}
        onSort={key => { if (access.clear(key)) changeSort([{ key, direction: sorts.find(s => s.key === key)?.direction === "asc" ? "desc" : "asc" }]); }}
        onCellEdit={(row, key, value) => {
          if (!canEdit || !access.writable(key, row.id)) return;
          const draft = { ...row, values: { ...row.values, [key]: value } };
          void commit({ type: "update", rows: [draft], label: "单元格编辑" }).then(() => setMessage("已保存 " + row.id)).catch(e => {
            if (isConflict(e)) return;
            setEditor({ mode: "edit", row: draft, initialError: errorText(e) });
          });
        }} />;

  const style = {
    "--bt-accent": appearance.accentColor, "--bt-file-bg": appearance.fileButtonColor,
    "--bt-file-fg": appearance.fileButtonTextColor,
    "--bt-file-radius": appearance.fileButtonRadius === undefined ? undefined : appearance.fileButtonRadius + "px",
    width: appearance.layout && appearance.layout !== "full" ? Math.min(100, Math.max(30, appearance.width ?? 85)) + "%" : undefined,
    marginInline: appearance.layout === "center" ? "auto" : undefined,
  } as CSSProperties;
  return <section ref={container} className="bt-workspace" style={style} aria-label={title} aria-busy={loading || busy}
    data-sheet-drafts={pendingEdits || undefined}>
    <header className="bt-top"><h2>{title}</h2><div className="bt-actions">
      {authority && Object.entries(authority.ctx.features).some(([key, value]) => value && ["add","rename","configure","archive","restore"].includes(key)) &&
        <button type="button" disabled={busy || pendingEdits} onClick={() => setManage("fields")}>字段管理</button>}
      {authority && (authority.ctx.features.direct || authority.ctx.features.requests || authority.ctx.features.approval
        || authority.ctx.features.history || authority.ctx.state.grants.length > 0) &&
        <button type="button" disabled={busy} onClick={() => setManage("grants")}>授权管理</button>}
      {summaryConfig?.allowToggle && <label><input type="checkbox" checked={showTotals}
        onChange={event => toggleTotals(event.target.checked)} /> 显示合计</label>}
      {canAudit && <button type="button" disabled={busy} onClick={() => setHistory("audit")}>操作日志</button>}
      {canRestore && <button type="button" disabled={busy || pendingEdits} onClick={() => setHistory("trash")}>回收站</button>}
      {allowMultiSort && <button type="button" aria-expanded={sortOpen}
        onClick={() => setSortOpen(!sortOpen)}>多字段排序{sorts.length > 0 && " · " + sorts.length}</button>}
      {hasSettings && <button type="button" aria-expanded={columnsOpen} aria-controls={columnsId}
        onClick={() => setColumnsOpen(!columnsOpen)}>列设置</button>}
      {canCreate && <button type="button" className="bt-primary" disabled={busy || pendingEdits} onClick={create}>新增{noun}</button>}
      {canImport && <button type="button" disabled={busy || pendingEdits} onClick={() => setExcel("import")}>导入 Excel</button>}
      {canPreview && <label><input type="checkbox" checked={showPreview} aria-controls={showPreview ? previewId : undefined}
        onChange={event => changePreview(event.target.checked)} /> 预览 Excel</label>}
      {canExport && <button type="button" disabled={!total || loading || !!filterError || (!!source && !source.exportFile && (pendingEdits || !source.exportExcel))} onClick={() => setExcel("export")}>导出 Excel</button>}
      {canExport && excelOptions?.taskCenter !== false && (!source || source.exportFile) &&
        <button type="button" onClick={() => setExcel("tasks")}>下载任务</button>}
    </div></header>
    {authority && <GrantNotice authority={authority} />}
    {manage && authority && <Suspense fallback={<p role="status">正在加载权限面板…</p>}>
      <GovernancePanel authority={authority} mode={manage} close={() => setManage(undefined)} />
    </Suspense>}
    {allowMultiSort && sortOpen && <SortSettings fields={displayFields.filter(f => !maskedKeys.has(f.key))} sorts={sorts} onChange={changeSort} />}
    {hasSettings && columnsOpen && <ColumnSettings id={columnsId} close={() => setColumnsOpen(false)}
      columns={columns} layout={layout} pinning={allowColumnPinning} visibility={allowColumnVisibility}
      resizable={allowColumnResize} limited={limited} onChange={updateLayout} onReset={() => updateLayout(initialLayout)} />}
    {saveFailed && <p className="bt-message" role="status">无法保存到此设备，当前表格仍可使用。</p>}
    <Filters fields={access.queryFields} query={query} statusField={statusField} scopeField={scopeField} scopes={scopes} statuses={statuses} counts={counts}
      attachments={allowAttachments} change={filter} reset={reset} />
    {!!selectedRows.length && <div className="bt-bulk">已选 {selectedRows.length} 条
      {writable && batchAction && <button type="button" disabled={!eligible.length || busy || pendingEdits} onClick={() => void batchUpdate()}>{batchAction.label}</button>}
      {canDelete && permissions?.batch !== false && <button type="button" disabled={busy || pendingEdits} onClick={() => confirmDeletion(snapshots, true)}>删除所选</button>}
      <button type="button" onClick={() => setSelection(new Map())}>取消选择</button></div>}
    {SheetEditor ? <SheetEditor key={sheetRevision} fields={fields} records={allRows} writable={canEdit} busy={busy || loading}
      allowBatch={permissions?.batch !== false} validate={validate} onDraftsChange={setSheetDrafts}
      save={(records, worksheetFields) => commit({ type: "update", rows: records, worksheetFields, label: "工作表保存" })}>
      {tableContent}
    </SheetEditor> : tableContent}
    {summary && visible.length > 0 && !filterError && <TableTotals config={summary} page={draftView.page} matched={draftView.filtered}
      fields={fields} remote={!!source} serverGroups={remote?.data?.summary} virtual={!!virtualHeight} />}
    {virtualHeight ? <footer className="bt-footer">
      <span>已加载 {visible.length} / {total} 条 · 虚拟滚动</span>
      {remote?.appendError && <span role="alert">{remote.appendError}</span>}
      {remote?.appending ? <span role="status">正在加载下一批…</span> : loadNext &&
        <button type="button" onClick={loadNext}>{remote?.appendError ? "重试加载" : "加载下一批"}</button>}
    </footer> : <footer className="bt-footer"><span>{total ? "第 " + start + "–" + Math.min(offset + visible.length, total) + " 条，共 " + total + " 条" : "共 0 条"}</span>
      {total > 0 && <div className="bt-actions"><label>每页 <input type="number" min="1" max={maxPageSize} key={query.pageSize} defaultValue={query.pageSize} aria-label="每页条数"
        onBlur={e => { const size = normalizePageSize(e.target.valueAsNumber); e.target.value = String(size); if (size !== query.pageSize) setQuery(prev => ({ ...prev, page: 1, pageSize: size })); }}
        onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} /> 条</label>
        <button type="button" disabled={!hasPrevious} onClick={() => setQuery(prev => ({ ...prev, page: page - 1 }))}>上一页</button>
        <span>{page} / {pages}</span><button type="button" disabled={!hasNext} onClick={() => setQuery(prev => ({ ...prev, page: page + 1 }))}>下一页</button></div>}</footer>}
    {(showPreview || excelMode) && <Suspense fallback={<p role="status">正在加载 Excel 面板…</p>}>
      <ExcelPanel key={(excelOptions?.taskCenter === false ? "direct" : "center") + (authority?.signature ?? "")} mode={excelMode ?? "closed"} setMode={setExcel}
        inline={showPreview ? {
          id: previewId, selectedOnly: previewSelected, select: setPreviewSelected, close: () => changePreview(false),
          message: filterError || (loading ? "正在加载数据…"
            : remote?.error ? "数据加载失败，暂时无法预览。" : undefined),
        } : undefined}
        options={{ ...excelOptions, includeTotals: excelOptions?.includeTotals ?? !!summary,
          totalFields: excelOptions?.totalFields ?? totals?.fields, totalGroupBy: excelOptions?.totalGroupBy ?? totals?.groupBy }}
        previewFields={access.queryFields} pendingEdits={pendingEdits}
        authority={authority}
        fields={fields}
        rows={rawRows} filtered={draftView.filtered} selected={draftView.selected} filteredCount={total} filteredOffset={source && !blockSize ? offset : 0}
        title={title} validate={validate}
        canEdit={canEdit} query={query} source={source} permissions={permissions}
        onImport={async ({ valid, overwriteIds }, policy) => {
          if (overwriteIds.length && !canEdit) throw new Error("没有覆盖已有记录的权限");
          await commit({ type: "import", rows: valid, label: "导入", overwriteIds, importPolicy: policy });
          setExcel("closed"); reset(); setMessage("已导入 " + valid.length + " 条记录，覆盖 " + overwriteIds.length + " 条");
        }} />
    </Suspense>}
    {message && <p role="status" className="bt-message">{message}</p>}
    {reveal && permissions?.reveal && maskedKeys.has(reveal.key) &&
      <RevealDialog request={reveal} load={source?.reveal} close={() => setReveal(undefined)} />}
    {pending && pendingAction && <Modal open title={pendingAction.label + " · " + pending.id} okText="确认执行" cancelText="取消"
      okButtonProps={{ danger: pendingAction.danger }} confirmLoading={busy} onCancel={() => { if (!busy) setPending(undefined); }}
      onOk={() => execute(pending.key, pending.id)}><p>{pendingAction.confirm}</p></Modal>}
    {allowAttachments && showAttachmentColumn && attachmentRow && <Suspense fallback={<p role="status">正在打开附件…</p>}>
      <RecordAttachments row={attachmentRow} onClose={() => setAttachmentRow(undefined)} />
    </Suspense>}
    {editor && <Suspense fallback={<p>正在打开记录…</p>}><RecordDialog {...editor} fields={fields} noun={noun} allowAttachments={allowAttachments}
      policyKey={authority && JSON.stringify([permissions?.fields, canEdit, canCreate, allowAttachments, fields.map(f => [f.key, f.readonly, f.editableRows])])}
      maxAttachmentSizeMB={maxAttachmentSizeMB} onClose={() => setEditor(undefined)} onSave={saveRow} /></Suspense>}
    <Modal title={"删除" + noun} open={deleting.length > 0} mask={{ closable: !busy }} okText={workflow.softDelete ? "移入回收站" : "确认删除"} cancelText="取消" okButtonProps={{ danger: true }}
      confirmLoading={busy} onCancel={() => { if (!busy) setDeleting([]); }} onOk={async () => {
        try {
          await commit({ type: "delete", rows: deleting, batch: bulkDelete, label: workflow.softDelete ? "移入回收站" : "删除" });
          setDeleting([]);
        }
        catch (e) { setDeleteError(errorText(e)); }
      }}><p>{workflow.softDelete ? "移入回收站后可由有权限的用户恢复。" : "此操作会永久删除记录，无法恢复。"}共 {deleting.length} 条。</p>
      <ul className="bt-delete-ids">{deleting.map(row => <li key={row.id}>{row.id}</li>)}</ul>{deleteError && <p role="alert">{deleteError}</p>}</Modal>
    <Suspense fallback={<p role="status">正在加载操作面板…</p>}>
      {history && (history === "audit" ? canAudit : canRestore) && <HistoryPanel kind={history} source={source}
        entries={auditEntries} deleted={history === "trash" ? rawRows.filter(row => row.deletedAt) : []}
        fields={access.queryFields} attachments={allowAttachments} busy={busy} close={() => setHistory(undefined)}
        restore={async row => { await commit({ type: "restore", rows: [row], label: "恢复" }); }} />}
      {report && <BatchPanel report={report} busy={busy} close={() => setReport(undefined)} retry={() => void retryFailures()} />}
      {conflict && <ConflictPanel close={() => setConflict(false)} refresh={reloadAfterConflict} />}
    </Suspense>
  </section>;
}
