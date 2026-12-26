import type { BusinessTableProps, TableField, TableRecord } from "../../uiComponents/BusinessTable/types";
import { tableAccess } from "../../shared/businessTable/access";
import { isFinancial, isSuper } from "../../shared/businessTable/governance";
import { cleanLayout } from "../../shared/businessTable/preferences";
import * as rowRules from "./rowRules";
import ruleSource from "./rowRules.ts?raw";

export type TableEngine = "BusinessTable" | "WorksheetTable";

function portableRow(row: TableRecord): TableRecord {
  // 浏览器中的 File 和临时对象网址只在当前会话有效。持久化附件保留原网址。
  const attachments = row.attachments?.map(({ name, size, file, url }) => ({
    name, size: size ?? file?.size, url: url?.startsWith("blob:") ? undefined : url,
  }));
  return { id: row.id, version: row.version, deletedAt: row.deletedAt, deletedBy: row.deletedBy,
    values: row.values, details: row.details, attachments: attachments?.length ? attachments : undefined };
}

// 使用模块导出名对应源码，避免打包后函数名缩短或带入调试页的 import。
const rules = Object.entries(rowRules);
const definitions = ruleSource.split(/^export function /m).slice(1);

function projectExample(props: BusinessTableProps & { rows: TableRecord[] }) {
  const { fields: schema, rows: data, query: input, validate, columnLayout, preferenceKey, ...config } = props;
  const governance = props.governance;
  const modes = { ...props.permissions?.fields };
  if (governance?.features.roles && governance.user.role === "普通员工") {
    for (const f of schema) if (isFinancial(f)) modes[f.key] = "hidden";
  }
  const access = tableAccess(schema, { ...props.permissions, fields: modes });
  const fields = access.fields;
  // 仅有恢复权限的最高角色可携带未受保护的归档定义和原值。
  const archived = governance?.features.restore && isSuper(governance.user)
    ? schema.filter(f => f.archived && (!modes[f.key] || modes[f.key] === "edit")) : [];
  // 示例使用自己的日志，避免把上一角色的修改前原值复制到源码。
  delete config.auditEntries;
  // 可复制开关、模拟身份与表结构，不能将临时授权、待审批请求或日志固化到示例里。
  delete config.governanceState;
  if (config.governance) config.governance = { ...config.governance, adapter: undefined };
  if (config.excelOptions) {
    const keys = new Set(fields.map(field => field.key));
    config.excelOptions = { ...config.excelOptions,
      exportFields: config.excelOptions.exportFields?.filter(key => keys.has(key)),
      totalFields: config.excelOptions.totalFields?.filter(key => keys.has(key) && access.clear(key)),
    };
  }
  const includeTrash = props.workflow?.softDelete && (props.permissions?.restore ?? (props.permissions?.delete !== false));
  const rows = data.filter(row => !row.deletedAt || includeTrash).map(row => {
    const projected = access.project(row, true);
    for (const field of archived) {
      if (Object.hasOwn(row.values, field.key)) projected.values[field.key] = row.values[field.key];
    }
    return projected;
  });
  const query = input && access.sanitizeQuery(input, props.allowAttachments !== false, !!props.allowMultiSort, props.statusKey, props.scopeKey);
  if (!access.canCreate) config.permissions = { ...props.permissions, create: false, importExcel: false };
  if (!access.batchAllowed(props.batchAction)) delete config.batchAction;
  config.rowActions = props.rowActions?.filter(action => access.permits(action));
  config.summary = access.summary(props.summary);
  config.formatRules = props.formatRules?.filter(rule => access.clear(rule.field));
  if (config.scopeKey && !access.clear(config.scopeKey)) delete config.scopeKey;
  if (config.statusKey && !access.clear(config.statusKey)) delete config.statusKey;
  return { fields, archived, rows, query, validate, columnLayout, preferenceKey, config };
}

/** 收藏和复制共用角色裁剪，派生列函数仅在当前项目中按字段恢复。 */
export function tablePresetData(props: BusinessTableProps & { rows: TableRecord[] }) {
  const { fields, archived, rows, query } = projectExample(props);
  return {
    rows: rows.map(portableRow),
    fields: [...fields, ...archived].map(field => ({ ...field, derive: undefined })),
    query,
  };
}

export function buildSnippet(engine: TableEngine, props: BusinessTableProps & { rows: TableRecord[] }) {
  const { fields, archived, rows, query, validate, columnLayout, preferenceKey, config } = projectExample(props);
  const used = new Set<string>();
  function ruleName(fn: NonNullable<TableField["derive"]>) {
    const name = rules.find(([, rule]) => rule === fn)?.[0];
    if (!name) throw new Error("未找到表格字段规则");
    used.add(name);
    return name;
  }
  const serializedFields = [...fields, ...archived].map(field => {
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
    ...rows.map(row => "  " + JSON.stringify(portableRow(row)) + ","), "];", "",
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
