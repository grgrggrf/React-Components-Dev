import type { TableField, TablePermissions } from "./types";

export const grantRights = {
  edit: "编辑字段值", view: "查看原文", export: "导出字段",
  add: "新增字段", rename: "修改字段名", configure: "修改字段规则",
  archive: "归档字段", restore: "恢复字段",
};
export const featureGroups = {
  字段管理: { add: "新增字段", rename: "字段改名", configure: "字段规则", changeType: "更改类型",
    backfill: "补填历史空值", archive: "归档字段", restore: "恢复字段" },
  权限范围: { roles: "角色限制", direct: "指定用户授权", bulk: "批量授权", financial: "金额例外授权",
    edit: "字段值授权", view: "原文授权", export: "导出授权", record: "指定记录", reason: "必填原因" },
  字段放权: { grantAdd: "允许授予新增", grantRename: "允许授予改名", grantConfigure: "允许授予规则修改",
    grantArchive: "允许授予归档", grantRestore: "允许授予恢复" },
  有效期: { permanent: "长期授权", timed: "限时授权", scheduled: "指定起止时间",
    adjust: "调整有效期", revoke: "提前撤销", countdown: "剩余时间", reminder: "到期提醒" },
  应急与审批: { emergency: "应急预授权", backup: "备用人员", verification: "激活确认", dual: "双人复核",
    requests: "申请权限", approval: "处理申请", notices: "变更通知", history: "授权日志", sync: "远端定时同步" },
};
const { 字段管理, 权限范围, 字段放权, 有效期, 应急与审批 } = featureGroups;
export const featureNames = { ...字段管理, ...权限范围, ...字段放权, ...有效期, ...应急与审批 };
export type GovernanceFeatures = Partial<Record<keyof typeof featureNames, boolean>>;
export type TablePrincipal = { id: string; name: string; role: "超级管理员" | "管理员" | "主管" | "普通员工" };
export const units = { years: "年", months: "月", days: "天", hours: "小时", minutes: "分钟", seconds: "秒" };
export type GrantDuration = Partial<Record<keyof typeof units, number>>;
export const grantModes = { timed: "限时", scheduled: "指定起止时间", permanent: "长期", emergency: "应急预授权" };
export interface GrantInput {
  right: keyof typeof grantRights;
  field: string;
  rows?: string[];
  users: string[];
  backup?: string;
  reason: string;
  mode: keyof typeof grantModes;
  duration?: GrantDuration;
  start?: number;
  end?: number;
}
export interface TableGrant extends GrantInput {
  id: string;
  origin: "direct" | "request";
  issuer?: string;
  status: "申请中" | "待激活" | "待复核" | "已授权" | "已驳回" | "已撤销";
  activatedBy?: string;
  reviewers?: string[];
  verification?: boolean;
  dual?: boolean;
}
export interface GovernanceState {
  tableId: string;
  grants: TableGrant[];
  log: { time: number; actor: string; message: string; recipients: string[] }[];
  notice?: GovernanceState["log"][number];
}
export type FieldDefinition = Pick<TableField, "key" | "label" | "type" | "required" | "options" | "defaultValue">;
export type FieldCommand = { type: "field"; field: FieldDefinition; backfill?: boolean }
  | { type: "archive" | "restore"; field: string; fillMissing?: string };
export type GovernanceCommand = FieldCommand
  | { type: "grant" | "request"; input: GrantInput }
  | { type: "approve" | "reject" | "activate" | "review" | "revoke"; id: string; confirmed?: boolean }
  | { type: "adjust"; id: string; end: number };
export interface GovernanceSnapshot {
  state: GovernanceState;
  serverTime: number;
  user: TablePrincipal;
  users: TablePrincipal[];
  permissions: TablePermissions;
  fields: Omit<TableField, "derive">[];
}
export interface GovernanceAdapter {
  load(tableId: string, signal: AbortSignal): Promise<GovernanceSnapshot>;
  execute(tableId: string, command: GovernanceCommand, signal: AbortSignal): Promise<GovernanceSnapshot>;
}
export interface TableGovernance {
  tableId: string;
  user: TablePrincipal;
  users: TablePrincipal[];
  features: GovernanceFeatures;
  reminderSeconds?: number;
  adapter?: GovernanceAdapter;
  syncSeconds?: number;
}
export interface GovernanceContext extends TableGovernance {
  fields: TableField[];
  state: GovernanceState;
  now: number;
  permissions?: TablePermissions;
}
export const isFinancial = (field: TableField) => field.type === "money" || !!field.financial;
export const isSuper = (user: TablePrincipal) => user.role === "超级管理员";
export const isAdmin = (user: TablePrincipal) => isSuper(user) || user.role === "管理员";
export const recipients = (grant: GrantInput) => grant.backup ? [...grant.users, grant.backup] : grant.users;

export function endTime(start: number, duration: GrantDuration = {}) {
  const date = new Date(start);
  const { years = 0, months = 0, days = 0, hours = 0, minutes = 0, seconds = 0 } = duration;
  if (![years, months, days, hours, minutes, seconds].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new Error("时长只能填写非负整数");
  // 按日历加年月，1 月 31 日加一个月落在 2 月最后一天。
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + years * 12 + months);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last) + days);
  const end = date.getTime() + ((hours * 60 + minutes) * 60 + seconds) * 1000;
  if (!Number.isFinite(new Date(end).getTime()) || end <= start) throw new Error("请输入有效时长，至少 1 秒");
  return end;
}

const extraFlag = {
  add: "grantAdd", rename: "grantRename", configure: "grantConfigure", archive: "grantArchive", restore: "grantRestore",
} as const;
export function rightEnabled(features: GovernanceFeatures, right: GrantInput["right"]) {
  const extra = extraFlag[right as keyof typeof extraFlag];
  return features[right] && (!extra || features[extra]);
}
export function enabled(ctx: GovernanceContext, grant: GrantInput) {
  const f = ctx.features;
  const field = ctx.fields.find(item => item.key === grant.field);
  return !!(f[grant.mode] && rightEnabled(f, grant.right) && (!grant.rows?.length || f.record)
    && (grant.right === "add" || (field && (!isFinancial(field) || f.financial)
      && (!!field.archived === (grant.right === "restore")))));
}
export function grantStatus(ctx: GovernanceContext, grant: TableGrant) {
  if (grant.status === "已撤销" || grant.status === "已驳回") return grant.status;
  if (grant.end !== undefined && ctx.now >= grant.end) return "已过期";
  if (grant.origin === "direct" && !ctx.features.direct) return "已停用";
  if (!enabled(ctx, grant) || (grant.activatedBy === grant.backup && grant.backup && !ctx.features.backup)) return "已停用";
  if (grant.status !== "已授权") return grant.status;
  return grant.start !== undefined && ctx.now < grant.start ? "未生效" : "生效中";
}
export function activeGrants(ctx: GovernanceContext) {
  return ctx.state.grants.filter(g => !!g.issuer && (g.mode === "permanent" || Number.isFinite(g.end))
    && (g.activatedBy ? g.activatedBy === ctx.user.id : g.users.includes(ctx.user.id))
    && grantStatus(ctx, g) === "生效中");
}
export function canManage(ctx: GovernanceContext, right: "add" | "rename" | "configure" | "archive" | "restore", field?: TableField) {
  if (!ctx.features[right] || field?.key === "id" || field?.derive || field?.readonly) return false;
  if (isSuper(ctx.user)) return true;
  if (ctx.features.roles && ctx.user.role === "管理员" && (!field || !isFinancial(field))) return true;
  return activeGrants(ctx).some(g => g.right === right && g.field === (field?.key ?? ""));
}
