import type { ReactNode } from "react";

export type FieldValue = string | number;

export interface TableAttachment {
  name: string;
  size?: number;
  file?: File;
  url?: string;
}

export interface TableRecord {
  id: string;
  version?: string | number;
  deletedAt?: string;
  deletedBy?: string;
  values: Record<string, FieldValue>;
  /** 只在默认展开区展示的键值信息，不参与编辑、合计或 Excel。 */
  details?: Record<string, FieldValue>;
  attachments?: TableAttachment[];
}

export interface TableField {
  key: string;
  label: string;
  type: "text" | "number" | "money" | "date" | "select";
  options?: string[];
  required?: boolean;
  defaultValue?: FieldValue;
  archived?: boolean;
  /** 例如按原币记录的数字列。 */
  financial?: boolean;
  /** Excel 合计值的简短标题，例如“总金额”。 */
  totalLabel?: string;
  /** 当前授权允许编辑的记录编号，未设置时不限制行。 */
  editableRows?: string[];
  redactOtherRows?: boolean;
  integer?: boolean;
  min?: number;
  max?: number;
  readonly?: boolean;
  hidden?: boolean;
  derive?: (row: TableRecord) => FieldValue;
  /** 开启字段保护时，用于判断计算列是否会暴露受限数据。 */
  dependsOn?: string[];
}

export interface TableAppearance {
  density?: "compact" | "standard" | "loose";
  striped?: boolean;
  grid?: boolean;
  headerAlign?: "left" | "center" | "right";
  bodyAlign?: "left" | "center" | "right";
  headerColor?: string;
  headerTextColor?: string;
  layout?: "full" | "left" | "center";
  width?: number;
  fileButtonColor?: string;
  fileButtonTextColor?: string;
  fileButtonRadius?: number;
  accentColor?: string;
}

/** 业务列沿用 field:字段名，附件和操作列分别为 __attachments、__row_actions。 */
export interface TableColumnLayout {
  widths?: Record<string, number>;
  hidden?: string[];
  pinned?: Record<string, "left" | "right">;
  /** 仅 C 工作表使用，包含暂时隐藏的列。 */
  order?: string[];
}

export interface FieldFilter {
  text?: string;
  min?: string;
  max?: string;
}
export interface TableSort { key: string; direction: "asc" | "desc" }
export interface TableSummary {
  scope: "page" | "filtered" | "both";
  /** 在表格中显示合计开关，默认不改变已有表格的界面。 */
  allowToggle?: boolean;
  defaultEnabled?: boolean;
  /** 只合计明确指定的数值字段。空数组只统计条数。 */
  fields: string[];
  /** 多币种、不同单位等场景必须分组计算。 */
  groupBy?: string;
}

export interface TableSummaryGroup {
  group?: string;
  count: number;
  sums: Record<string, number>;
}

export interface TableFormatRule {
  field: string;
  operator: "eq" | "neq" | "contains" | "gt" | "gte" | "lt" | "lte";
  value: FieldValue;
  target?: "cell" | "row";
  color?: string;
  backgroundColor?: string;
}

export interface TableQuery {
  keyword: string;
  status: string;
  scope: string;
  filters: Record<string, FieldFilter>;
  sort?: TableSort;
  /** 主排序相同时，依次使用这些字段。 */
  thenBy?: TableSort[];
  page: number;
  pageSize: number;
}
export type TableChange =
  | { type: "create" | "update" | "import"; records: TableRecord[] }
  | { type: "delete"; ids: string[] };

export interface TableWorkflow {
  audit?: boolean;
  softDelete?: boolean;
  versionCheck?: boolean;
  batchResults?: boolean;
  operator?: string;
  logLimit?: number;
}
export interface TableAuditEntry {
  id: string;
  at: string;
  operator: string;
  action: string;
  changes: { field: string; before?: FieldValue; after?: FieldValue }[];
}
export interface TableBatchFailure {
  id: string;
  message: string;
  retryable?: boolean;
}
export interface TableBatchResult {
  succeeded: string[];
  failed: TableBatchFailure[];
}
export interface TableWriteContext {
  signal?: AbortSignal;
  /** 工作表一次保存中每条记录实际修改的字段。服务端应在同一事务中校验并更新这些字段。 */
  worksheetFields?: Record<string, string[]>;
  versions?: Record<string, string | number>;
  batch?: boolean;
  actionKey?: string;
  importPolicy?: DuplicatePolicy;
  overwriteIds?: string[];
}

export type DuplicatePolicy = "skip" | "overwrite" | "abort";
export interface TableExcelOptions {
  /** 在表格工具栏提供预览开关，默认开启。 */
  allowInlinePreview?: boolean;
  /** 默认在分页或加载栏下方展开 Excel 预览，默认关闭。 */
  defaultInlinePreview?: boolean;
  onInlinePreviewChange?: (open: boolean) => void;
  manualMapping?: boolean;
  duplicatePolicy?: DuplicatePolicy;
  failureReport?: boolean;
  maxImportMB?: number;
  maxImportRows?: number;
  fileName?: string;
  exportFields?: string[];
  /** 是否默认勾选 Excel 合计行。省略时跟随表格的合计显示状态。 */
  includeTotals?: boolean;
  /** 默认关闭。开启后突出显示合计行，不影响合计范围。 */
  styleTotals?: boolean;
  /** 默认求和的字段键。空数组只统计记录数。 */
  totalFields?: string[];
  /** 用于区分币种或单位，省略时沿用 summary.groupBy。 */
  totalGroupBy?: string;
  /** 达到此条数后默认转入下载任务中心。 */
  backgroundThreshold?: number;
  taskCenter?: boolean;
  pdf?: boolean;
}
export interface TableVirtualScroll {
  height?: number;
  blockSize?: number;
}
export interface TableExportRequest {
  format: "xlsx" | "pdf";
  fields: string[];
  /** 仅在本次 Excel 导出需要合计时传入，统计范围与本次导出一致。 */
  totals?: Pick<TableSummary, "fields" | "groupBy"> & { styled?: boolean };
  fileName: string;
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}
export type ImportIdentity = Pick<TableRecord, "id" | "version" | "deletedAt">;

export type TableMask = "phone" | "email" | "name" | "partial" | "full";
export type TableFieldAccess = "edit" | "readonly" | "hidden" | { mask: TableMask };
export interface TablePermissions {
  detail?: boolean;
  create?: boolean;
  edit?: boolean;
  delete?: boolean;
  batch?: boolean;
  importExcel?: boolean;
  exportExcel?: boolean;
  attachments?: boolean;
  reveal?: boolean;
  audit?: boolean;
  restore?: boolean;
  /** 不传沿用全部已配置操作，空数组禁止所有自定义操作。 */
  actions?: string[];
  fields?: Record<string, TableFieldAccess>;
}

export interface TableRowAction {
  key: string;
  label: string;
  /** 打印当前记录中可见的字段，不打印原文或附件。 */
  print?: boolean;
  danger?: boolean;
  confirm?: string;
  /** 指定 from 时仅在当前字段等于该值的记录上显示。 */
  field?: string;
  from?: FieldValue;
  /** 本地模式执行的字段变更。远端模式以服务端操作为准。 */
  to?: FieldValue;
  /** 状态流转时一并更新的业务字段。 */
  values?: Record<string, FieldValue>;
}

export interface TableSource {
  load(query: TableQuery, signal: AbortSignal, summary?: TableSummary): Promise<{
    rows: TableRecord[];
    total: number;
    /** 整个筛选结果的合计，不能只统计服务端返回的当前页。 */
    summary?: TableSummaryGroup[];
    scopes?: string[];
    /** 各状态数量，按其他当前筛选条件统计，空字符串键代表全部。 */
    statusCounts?: Record<string, number>;
  }>;
  save(change: TableChange, context?: TableWriteContext): Promise<void | TableBatchResult>;
  inspectImport?(ids: string[], signal: AbortSignal): Promise<ImportIdentity[]>;
  /** 在服务端按重复策略及版本原子写入，失败时拒绝整个请求。 */
  importExcel?(records: TableRecord[], context: TableWriteContext): Promise<void>;
  /** 返回生成好的文件。异步任务可在适配器内轮询，取消信号可转交后端。 */
  exportFile?(query: Omit<TableQuery, "page" | "pageSize">, selectedIds: string[] | undefined, request: TableExportRequest): Promise<Blob>;
  audit?(signal: AbortSignal): Promise<TableAuditEntry[]>;
  trash?(signal: AbortSignal): Promise<TableRecord[]>;
  softDelete?(ids: string[], context: TableWriteContext): Promise<void | TableBatchResult>;
  restore?(id: string, context: TableWriteContext): Promise<void>;
  /** Omit page and pageSize when requesting a file containing every matching row. */
  exportExcel?(query: Omit<TableQuery, "page" | "pageSize">, selectedIds?: string[], permissions?: TablePermissions): Promise<void>;
  reveal?(id: string, field: string, signal: AbortSignal): Promise<FieldValue>;
  action?(id: string, actionKey: string, context?: TableWriteContext): Promise<void>;
}

export interface BusinessTableProps {
  governance?: import("./governance").TableGovernance;
  governanceState?: import("./governance").GovernanceState;
  onGovernanceChange?: (state: import("./governance").GovernanceState) => void;
  onFieldsChange?: (fields: TableField[]) => void;
  fields: TableField[];
  excelOptions?: TableExcelOptions;
  virtualScroll?: TableVirtualScroll;
  workflow?: TableWorkflow;
  auditEntries?: TableAuditEntry[];
  onAuditChange?: (entries: TableAuditEntry[]) => void;
  validateBatchRow?: (row: TableRecord, type: "update" | "delete", index: number) => string | undefined;
  permissions?: TablePermissions;
  rowActions?: TableRowAction[];
  onRowAction?: (actionKey: string, row: TableRecord) => void | Promise<void>;
  rowExpansion?: "single" | "multiple";
  renderExpandedRow?: (row: TableRecord) => ReactNode;
  summary?: TableSummary;
  onSummaryEnabledChange?: (enabled: boolean) => void;
  formatRules?: TableFormatRule[];
  allowMultiSort?: boolean;
  allowColumnPinning?: boolean;
  allowColumnResize?: boolean;
  allowColumnVisibility?: boolean;
  columnLayout?: TableColumnLayout;
  defaultColumnLayout?: TableColumnLayout;
  onColumnLayoutChange?: (layout: TableColumnLayout) => void;
  /** 非空才在本机记忆布局。不同业务表使用不同的键。 */
  preferenceKey?: string;
  preferenceUserId?: string;
  rememberFilters?: boolean;
  title?: string;
  noun?: string;
  rows?: TableRecord[];
  defaultRows?: TableRecord[];
  onRowsChange?: (rows: TableRecord[]) => void | Promise<void>;
  source?: TableSource;
  query?: TableQuery;
  defaultQuery?: Partial<TableQuery>;
  onQueryChange?: (query: TableQuery) => void;
  validate?: (row: TableRecord) => string;
  statusKey?: string;
  scopeKey?: string;
  batchAction?: { label: string; field: string; from: string; to: string; values?: Record<string, FieldValue> };
  pageSize?: number;
  appearance?: TableAppearance;
  allowAttachments?: boolean;
  /** 新添加的单个附件上限，单位 MB（1024² 字节）。省略或非正数表示不限。 */
  maxAttachmentSizeMB?: number;
  showAttachmentColumn?: boolean;
  allowExcel?: boolean;
}

export interface RendererProps {
  virtualHeight?: number;
  onReachEnd?: () => void;
  columnsView: {
    pinned: Record<string, "left" | "right">;
    widths: Record<string, number>;
    resizable: boolean;
    resize: (widths: Record<string, number>) => void;
    order: string[];
    move: (order: string[]) => void;
  };
  showAttachmentColumn: boolean;
  onAttachments: (row: TableRecord) => void;
  fields: TableField[];
  rows: TableRecord[];
  selected: string[];
  onSelect: (ids: string[]) => void;
  onDetail?: (row: TableRecord) => void;
  renderActions: (row: TableRecord) => ReactNode;
  actionWidth: number;
  revealCell?: (row: TableRecord, field: TableField, value: FieldValue) => ReactNode;
  maskedKeys: ReadonlySet<string>;
  versionCheck?: boolean;
  onCellEdit: (row: TableRecord, key: string, value: FieldValue) => void;
  onSort: (key: string) => void;
  sorts: TableSort[];
  expansion?: {
    keys: string[];
    toggle: (id: string) => void;
    render: (row: TableRecord) => ReactNode;
  };
  cellFormat?: (row: TableRecord, key: string) => { color?: string; backgroundColor?: string } | undefined;
  appearance: TableAppearance;
  busy: boolean;
  readOnly: boolean;
}
