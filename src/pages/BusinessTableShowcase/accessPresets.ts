import type { TableFieldAccess, TablePermissions, TableRowAction } from "../../uiComponents/BusinessTable/types";
import { scenes, type SceneKey } from "./scenes";

export const roles = ["普通员工", "主管", "管理员", "超级管理员"] as const;
type Role = typeof roles[number];

export interface AccessOptions {
  role: Role;
  permissions: TablePermissions;
  actions: TableRowAction[];
}

export function presetPermissions(scene: SceneKey, role: Role, actions: TableRowAction[]): TablePermissions {
  const staff = role === "普通员工";
  const admin = role === "管理员" || role === "超级管理员";
  const fields: Record<string, TableFieldAccess> = {};
  for (const field of scenes[scene].fields) {
    if (!admin && field.key === "phone") fields.phone = { mask: "phone" };
    if (staff && field.key === "name") fields.name = { mask: "name" };
    if (staff && (field.type === "money" || field.financial)) fields[field.key] = "hidden";
  }
  return {
    detail: true, create: !staff, edit: !staff, delete: admin, batch: !staff,
    attachments: !staff, importExcel: admin, exportExcel: !staff, reveal: !staff,
    audit: !staff, restore: admin,
    fields, actions: staff ? [] : actions.map(action => action.key),
  };
}

export function initialAccess(scene: SceneKey): AccessOptions {
  const batch = scenes[scene].batchAction;
  const actions: TableRowAction[] = [scene === "shop"
    ? { key: "ship", label: "发货", field: "state", from: "待发货", to: "已发货", confirm: "确认将该订单标记为已发货？" }
    : { key: "advance", ...batch, confirm: "确认执行此操作？" }];
  return { role: "超级管理员", permissions: presetPermissions(scene, "超级管理员", actions), actions };
}
