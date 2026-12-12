import type { BusinessTableProps, TableField, TableRecord } from "../../uiComponents/BusinessTable/types";
import { tableAccess } from "../../shared/businessTable/access";
import { cleanLayout } from "../../shared/businessTable/preferences";
import * as rowRules from "./rowRules";
import ruleSource from "./rowRules.ts?raw";

export type TableEngine = "BusinessTable" | "WorksheetTable";

function serializeRow(row: TableRecord) {
  // 浏览器中的 File 和临时对象网址只在当前会话有效。持久化附件保留原网址。
  const attachments = row.attachments?.map(({ name, size, file, url }) => ({
    name, size: size ?? file?.size, url: url?.startsWith("blob:") ? undefined : url,
  }));
  return JSON.stringify({ id: row.id, version: row.version, deletedAt: row.deletedAt, deletedBy: row.deletedBy,
    values: row.values, details: row.details, attachments: attachments?.length ? attachments : undefined });
}

// 使用模块导出名对应源码，避免打包后函数名缩短或带入调试页的 import。
const rules = Object.entries(rowRules);
const definitions = ruleSource.split(/^export function /m).slice(1);

export function buildSnippet(engine: TableEngine, props: BusinessTableProps & { rows: TableRecord[] }) {
  const { fields: schema, rows: data, query: input, validate, columnLayout, preferenceKey, ...config } = props;
  const access = tableAccess(schema, props.permissions);
  const { fields } = access;
  // 示例使用自己的日志，避免把上一角色的修改前原值复制到源码。
  delete config.auditEntries;
  if (config.excelOptions?.exportFields) {
    const keys = new Set(fields.map(field => field.key));
    config.excelOptions = { ...config.excelOptions, exportFields: config.excelOptions.exportFields.filter(key => keys.has(key)) };
  }
  const includeTrash = props.workflow?.softDelete && (props.permissions?.restore ?? (props.permissions?.delete !== false));
  const rows = data.filter(row => !row.deletedAt || includeTrash).map(row => access.project(row, true));
  const query = input && access.sanitizeQuery(input, props.allowAttachments !== false, !!props.allowMultiSort, props.statusKey, props.scopeKey);
  if (!access.canCreate) config.permissions = { ...props.permissions, create: false, importExcel: false };
  if (!access.batchAllowed(props.batchAction)) delete config.batchAction;
  config.rowActions = props.rowActions?.filter(action => access.permits(action));
  config.summary = access.summary(props.summary);
  config.formatRules = props.formatRules?.filter(rule => access.clear(rule.field));
  if (config.scopeKey && !access.clear(config.scopeKey)) delete config.scopeKey;
  if (config.statusKey && !access.clear(config.statusKey)) delete config.statusKey;
  const used = new Set<string>();
  function ruleName(fn: NonNullable<TableField["derive"]>) {
    const name = rules.find(([, rule]) => rule === fn)?.[0];
    if (!name) throw new Error("未找到表格字段规则");
    used.add(name);
    return name;
  }
  const serializedFields = fields.map(field => {
    const base = JSON.stringify(field);
    return field.derive ? base.slice(0, -1) + ', "derive": ' + ruleName(field.derive) + '}' : base;
  });
  const validator = validate && ruleName(validate);
  const functions = definitions.filter(part => used.has(part.split("(", 1)[0].trim()))
    .map(part => "function " + part.trimEnd()).join("\n\n");
  return [
    'import { useState } from "react";',
    `import { ${engine}, type TableField, type TableRecord } from "./uiComponents/${engine}";`,
    "",
    ...(functions ? [functions, ""] : []),
    "const fields: TableField[] = [",
    ...serializedFields.map(field => "  " + field + ","),
    "];", "",
    ...(rows.some(row => row.attachments?.some(file => !file.url || file.url.startsWith("blob:")))
      ? ["// 本地附件名称可用于筛选；预览和下载原件需要提供持久化 URL。"] : []),
    "const initialRows: TableRecord[] = [",
    ...rows.map(row => "  " + serializeRow(row) + ","), "];", "",
    preferenceKey
      ? "export default function TableExample({ userId }: { userId?: string }) {"
      : "export default function TableExample() {",
    "  const [rows, setRows] = useState(initialRows);",
    `  return <${engine}`, "    fields={fields}", "    rows={rows}", "    onRowsChange={setRows}",
    ...Object.entries(config).filter(([, value]) => value !== undefined && typeof value !== "function")
      .map(([key, value]) => `    ${key}={${JSON.stringify(value)}}`),
    ...(columnLayout ? [`    defaultColumnLayout={${JSON.stringify(cleanLayout(columnLayout, fields))}}`] : []),
    ...(preferenceKey ? [
      `    preferenceKey={${JSON.stringify(preferenceKey.replace(/^workbench:/, "app:"))}}`,
      "    preferenceUserId={userId}",
    ] : []),
    ...(query ? [`    defaultQuery={${JSON.stringify(query)}}`] : []),
    ...(validator ? [`    validate={${validator}}`] : []),
    "  />;", "}",
  ].join("\n");
}
