import { activeGrants, enabled, endTime, grantRights, grantStatus, isAdmin, isFinancial, isSuper, recipients } from "./governance";
import type { GovernanceCommand, GovernanceContext, GovernanceState, GrantInput, TableGrant } from "./governance";
import type { TableFieldAccess, TablePermissions } from "./types";

export function logChange(ctx: GovernanceContext, message: string, targets: string[], grants = ctx.state.grants): GovernanceState {
  const entry = { time: ctx.now, actor: ctx.user.name, message, recipients: [...new Set([ctx.user.id, ...targets])] };
  return { ...ctx.state, grants, notice: ctx.features.notices ? entry : undefined,
    log: ctx.features.history ? [entry, ...ctx.state.log].slice(0, 1000) : ctx.state.log };
}

function requirePermission(allowed: unknown) {
  if (!allowed) throw new Error("当前身份、权限范围或功能开关不允许此操作");
}

function prepare(ctx: GovernanceContext, input: GrantInput, request: boolean): TableGrant {
  const { features: f, users, user, now, fields } = ctx;
  const { mode, right, field, backup } = input;
  const definition = fields.find(item => item.key === field);
  requirePermission(enabled(ctx, input) && (request ? f.requests && !isSuper(user) : f.direct && isSuper(user)));
  requirePermission(request ? input.users.length === 1 && input.users[0] === user.id && mode !== "emergency"
    : input.users.length === 1 || f.bulk);
  if (!input.users.length || !recipients(input).every(id => users.some(u => u.id === id && !isSuper(u)))
    || new Set(recipients(input)).size !== recipients(input).length) throw new Error("请选择有效且不重复的授权对象");
  if (f.reason && !input.reason.trim()) throw new Error("请填写原因");
  if (right === "add") requirePermission(!field);
  else requirePermission(definition && field !== "id" && (!definition.derive && !definition.readonly || right === "export" || right === "view"));
  if (backup) requirePermission(mode === "emergency" && f.backup);
  if (mode === "emergency") requirePermission(input.users.length === 1);
  if (input.rows?.length) requirePermission(right === "edit" && input.rows.every(id => id.trim()));
  const grant: TableGrant = {
    id: Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
    origin: request ? "request" : "direct",
    mode, right, field, users: input.users, reason: input.reason.trim(), backup,
    rows: input.rows?.length ? [...new Set(input.rows)] : undefined,
    issuer: request ? undefined : user.id,
    status: request ? "申请中" : mode === "emergency" ? "待激活" : "已授权",
  };
  if (mode === "timed" || mode === "emergency") {
    const end = endTime(now, input.duration);
    grant.duration = input.duration;
    if (mode === "emergency") {
      grant.verification = !!f.verification;
      grant.dual = !!f.dual;
      if (f.dual && users.filter(u => isAdmin(u) && !recipients(input).includes(u.id)).length < 2)
        throw new Error("双人复核至少需要两位不在授权名单内的管理员");
    } else if (!request) grant.end = end;
  }
  if (mode === "scheduled") {
    const { start, end } = input;
    if (!start || !end || !Number.isFinite(start) || !Number.isFinite(end) || start >= end || end <= now)
      throw new Error("请填写有效的起止时间，结束时间必须在未来");
    grant.start = start;
    grant.end = end;
  } else if (grant.status === "已授权") grant.start = now;
  return grant;
}

export function changeGrants(ctx: GovernanceContext, command: GovernanceCommand): GovernanceState {
  const { user, features: f, now, state } = ctx;
  let grant: TableGrant;
  let label: string;
  if ("input" in command) {
    grant = prepare(ctx, command.input, command.type === "request");
    // 批量授予也按用户独立存档，后续可只撤销或调整其中一人的期限。
    if (grant.users.length > 1) {
      return grant.users.reduce<GovernanceState>((state, id) => changeGrants({ ...ctx, state },
        { type: "grant", input: { ...command.input, users: [id] } }), state);
    }
    label = command.type === "request" ? "提交申请" : grant.status === "待激活" ? "应急预授权" : "授权";
  } else {
    if (!("id" in command)) throw new Error("不支持的授权操作");
    const existing = state.grants.find(g => g.id === command.id);
    if (!existing) throw new Error("授权记录不存在");
    grant = { ...existing };
    const status = grantStatus(ctx, grant);
    requirePermission(!["已过期", "已撤销", "已驳回"].includes(status));
    switch (command.type) {
      case "approve":
      case "reject":
        requirePermission(f.approval && isSuper(user) && grant.status === "申请中");
        if (command.type === "reject") {
          grant.status = "已驳回";
          label = "驳回申请";
        } else {
          requirePermission(status === "申请中" && grant.mode !== "emergency");
          if (f.reason && !grant.reason.trim()) throw new Error("缺少申请原因，请驳回后重新申请");
          grant.status = "已授权";
          grant.issuer = user.id;
          grant.start = Math.max(grant.start ?? now, now);
          if (grant.mode === "timed") grant.end = endTime(now, grant.duration);
          label = "批准申请";
        }
        break;
      case "revoke":
        requirePermission(f.revoke && isSuper(user) && !!grant.issuer);
        grant.status = "已撤销";
        label = "撤销授权";
        break;
      case "adjust":
        requirePermission(f.adjust && isSuper(user) && !!grant.end && (status === "生效中" || status === "未生效"));
        if (!Number.isFinite(command.end) || command.end <= Math.max(now, grant.start ?? 0)) throw new Error("新的结束时间无效");
        label = "调整到期时间（原 " + new Date(grant.end!).toLocaleString() + "）";
        grant.end = command.end;
        break;
      case "activate":
        requirePermission(status === "待激活" && grant.mode === "emergency" && (grant.users.includes(user.id) || f.backup && grant.backup === user.id));
        if ((grant.verification || f.verification) && !command.confirmed) throw new Error("请先确认本次应急激活");
        grant.activatedBy = user.id;
        grant.dual = !!(grant.dual || f.dual);
        grant.status = grant.dual ? "待复核" : "已授权";
        label = "应急激活";
        break;
      case "review":
        requirePermission(f.dual && status === "待复核" && isAdmin(user) && !recipients(grant).includes(user.id)
          && !grant.reviewers?.includes(user.id));
        grant.reviewers = [...grant.reviewers ?? [], user.id];
        if (grant.reviewers.length >= 2) grant.status = "已授权";
        label = "应急复核";
        break;
    }
    if ((command.type === "activate" || command.type === "review") && grant.status === "已授权") {
      grant.start = now;
      grant.end = endTime(now, grant.duration);
    }
  }
  const targets = recipients(grant);
  const names = targets.map(id => ctx.users.find(u => u.id === id)?.name ?? id).join("、");
  const field = ctx.fields.find(item => item.key === grant.field);
  const message = [label, names, grantRights[grant.right], field?.label, grant.rows?.join("、"),
    grant.end && "至 " + new Date(grant.end).toLocaleString(), grant.reason].filter(Boolean).join(" · ");
  return logChange(ctx, message, targets, [grant, ...state.grants.filter(g => g.id !== grant.id)]);
}

// 临时授权仅覆盖选定的能力。行范围不放开批量操作、附件或其他字段。
export function resolvePolicy(ctx: GovernanceContext) {
  const grants = activeGrants(ctx);
  const base = ctx.permissions ?? {};
  const modes: Record<string, TableFieldAccess> = { ...base.fields };
  const exportModes: Record<string, TableFieldAccess> = { ...base.fields };
  const role = ctx.features.roles && ctx.user.role;
  const staff = role === "普通员工";
  const edit = base.edit !== false && !staff;
  const exportAll = base.exportExcel !== false && !staff;
  let extraEdit = false;
  const fields = ctx.fields.map(field => {
    const key = field.key;
    if (field.archived || key === "id") return field;
    const restricted = !!role && role !== "超级管理员" && isFinancial(field);
    const original = modes[key];
    const hidden = original === "hidden" || (staff && isFinancial(field));
    const masked = typeof original === "object";
    const rights = grants.filter(g => g.field === key);
    const edits = rights.filter(g => g.right === "edit");
    const fullEdit = edits.some(g => !g.rows?.length);
    const view = rights.some(g => g.right === "view");
    if (rights.some(g => g.right === "export")) exportModes[key] = "edit";
    else if (!exportAll || hidden) exportModes[key] = "hidden";
    if (hidden) modes[key] = "hidden";
    else if (restricted && !masked) modes[key] = "readonly";
    if (view && (hidden || masked)) modes[key] = "readonly";
    if (fullEdit) {
      modes[key] = "edit";
      extraEdit = true;
    } else if (edits.length) {
      if (edit && !restricted && !hidden && !masked && (!original || original === "edit")) return field;
      extraEdit = true;
      modes[key] = "edit";
      return { ...field, editableRows: [...new Set(edits.flatMap(g => g.rows ?? []))], redactOtherRows: !view && (hidden || masked) };
    } else if (!edit && (!modes[key] || modes[key] === "edit")) modes[key] = "readonly";
    return field;
  });
  const permissions: TablePermissions = { ...base, fields: modes, edit: edit || extraEdit,
    exportExcel: exportAll || grants.some(g => g.right === "export"),
    ...(!edit && extraEdit ? { attachments: false, actions: [], batch: false, create: false, importExcel: false } : {}),
    ...(fields.some(field => field.editableRows) ? { importExcel: false } : {}),
    ...(staff ? { delete: false, restore: false, importExcel: false, batch: false, actions: [], create: false, attachments: false,
      audit: false, reveal: false } : {}) };
  return { fields, permissions, exportModes };
}
