import { canManage, isFinancial, isSuper, type FieldCommand, type GovernanceContext } from "./governance";
import { logChange } from "./grantPolicy";
import { validateRecord } from "./model";
import type { BusinessTableProps, FieldValue, TableField, TableRecord } from "./types";

const empty = (value?: FieldValue) => !String(value ?? "").trim();
function normalize(field: TableField, value: FieldValue) {
  if (empty(value)) return "";
  return field.type === "number" || field.type === "money" ? Number(value) : String(value);
}
function check(field: TableField, value: FieldValue, id: string) {
  const problem = validateRecord({ id, values: { [field.key]: value } }, [field]);
  if (problem) throw new Error(id + " · " + problem);
}

export function changeFields(ctx: GovernanceContext, command: FieldCommand, rows: TableRecord[], props: BusinessTableProps) {
  const { fields, features } = ctx;
  const key = typeof command.field === "string" ? command.field : command.field.key;
  const old = fields.find(f => f.key === key);
  const dependent = fields.find(f => f.dependsOn?.includes(key));
  const action = [props.batchAction, ...props.rowActions ?? []].find(a =>
    a?.field === key || Object.hasOwn(a?.values ?? {}, key));
  const protectedKey = dependent || action || props.scopeKey === key || props.statusKey === key;
  const denied = () => new Error("没有此字段的管理权限");
  if (command.type !== "field") {
    const archive = command.type === "archive";
    if (!old || !!old.archived === archive || !canManage(ctx, command.type, old)) throw denied();
    if (archive && protectedKey) throw new Error("字段仍用于筛选、业务操作或计算列，请先解除引用");
    const restored = { ...old, archived: false };
    const fill = !archive && !empty(command.fillMissing);
    if (fill && !features.backfill) throw denied();
    let filled = 0;
    const updated = archive ? rows : rows.map(row => {
      const value = row.values[key] ?? "";
      if (!fill || !empty(value)) {
        check(restored, value, row.id);
        return row;
      }
      check(restored, command.fillMissing!, row.id);
      filled++;
      return updateValue(row, restored, command.fillMissing!, props.validate);
    });
    return {
      rows: filled ? updated : rows, fields: fields.map(f => f.key === key ? { ...f, archived: archive } : f),
      state: logChange(ctx, (archive ? "归档字段 · " : "恢复字段 · ") + old.label + (filled ? " · 补填 " + filled + " 条" : ""), []),
    };
  }

  const input = command.field;
  const label = input.label.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(key) || key in Object.prototype || ["id", "prototype"].includes(key))
    throw new Error("标识请使用字母开头的英文、数字或下划线，最长 64 位");
  if (!label || fields.some(f => f.key !== key && f.label.trim().toLowerCase() === label.toLowerCase()))
    throw new Error("字段名不能为空或重复，已归档字段也保留原名");
  if (!old && rows.some(r => Object.hasOwn(r.values, key))) throw new Error("此标识已被历史数据使用");
  if (old?.archived || (!old && !canManage(ctx, "add"))) throw denied();
  if (old && label !== old.label && !canManage(ctx, "rename", old)) throw denied();
  if (input.type === "money" && !isSuper(ctx.user) && (!old || !isFinancial(old))) throw denied();

  const options = input.type === "select" ? input.options?.map(v => v.trim()).filter(Boolean) : undefined;
  if (input.type === "select" && (!options?.length || options.length !== new Set(options).size))
    throw new Error("请填写不重复的下拉选项");
  const typeChanged = !!old && old.type !== input.type;
  if (typeChanged && (!features.changeType || protectedKey)) throw new Error("此字段类型已锁定或仍有业务引用");
  if (old && action && options && old.options?.some(value => !options.includes(value)))
    throw new Error("业务操作依赖原有选项，只能追加选项");
  const field: TableField = { ...old, key, label, type: input.type, required: !!input.required, options,
    financial: old && isFinancial(old) ? true : undefined,
    defaultValue: empty(input.defaultValue) ? undefined : input.defaultValue };
  if (typeChanged) {
    delete field.integer;
    delete field.min;
    delete field.max;
  }
  if (field.defaultValue !== undefined) {
    check(field, field.defaultValue, "默认值");
    field.defaultValue = normalize(field, field.defaultValue);
  }
  const rulesChanged = old && (typeChanged || !!old.required !== field.required || field.defaultValue !== old.defaultValue
    || JSON.stringify(old.options) !== JSON.stringify(options) || command.backfill);
  if (old && rulesChanged && !canManage(ctx, "configure", old)) throw denied();
  if (command.backfill && (!features.backfill || field.defaultValue === undefined)) throw new Error("请开启历史补填并填写默认值");
  let count = 0;
  const next = !old || rulesChanged ? rows.map(row => {
    const before = row.values[key] ?? "";
    const fill = command.backfill && empty(before);
    const value = fill ? field.defaultValue! : before;
    check(field, value, row.id);
    if (!fill && (!typeChanged || empty(before))) return row;
    count++;
    return updateValue(row, field, value, props.validate);
  }) : rows;
  const message = (old ? "修改字段 · " + old.label + " → " : "新增字段 · ") + label + "（" + key + "） · 更新 " + count + " 条";
  return { fields: old ? fields.map(f => f.key === key ? field : f) : [...fields, field],
    rows: count ? next : rows, state: logChange(ctx, message, []) };
}

function updateValue(row: TableRecord, field: TableField, value: FieldValue, validate: BusinessTableProps["validate"]) {
  const previous = row.version ?? 0;
  const updated = { ...row, values: { ...row.values, [field.key]: normalize(field, value) },
    version: typeof previous === "number" ? previous + 1 : crypto.randomUUID() };
  const problem = validate?.(updated);
  if (problem) throw new Error(row.id + " · " + problem);
  return updated;
}
