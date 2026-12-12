import type { TableRecord } from "../../uiComponents/BusinessTable/types";

// 每个导出的规则只依赖当前行，复制示例时只带上当前分类用到的函数。
export function productionProgress(row: TableRecord) {
  const plan = Number(row.values.plan);
  return plan > 0 ? Math.round(Number(row.values.done) / plan * 10000) / 100 : 0;
}

export function validateProduction(row: TableRecord) {
  const plan = Number(row.values.plan);
  const done = Number(row.values.done);
  // 不可见或脱敏字段无法用于前端跨字段比较。可见字段仍由字段规则逐项校验。
  if (!Number.isFinite(plan) || !Number.isFinite(done)) return "";
  if (!Number.isSafeInteger(plan) || plan < 1) return "计划数量必须是正整数";
  if (!Number.isSafeInteger(done) || done < 0) return "报工数量必须是非负整数";
  if (done > plan) return "报工数量不能超过计划数量";
  return "";
}

export function purchaseTotal(row: TableRecord) {
  const unitCents = Math.round(Number(row.values.price) * 100);
  return unitCents * Number(row.values.qty) / 100;
}

export function validatePurchase(row: TableRecord) {
  const price = Number(row.values.price);
  if (!Number.isFinite(price)) return "";
  const cents = Math.round(price * 100);
  if (price !== cents / 100) return "含税单价最多保留两位小数";
  if (!Number.isFinite(Number(row.values.qty))) return "";
  return Number.isSafeInteger(cents * Number(row.values.qty)) ? "" : "采购总额超出可精确计算的范围";
}

export function validateAttendance(row: TableRecord) {
  return Number(row.values.present) > Number(row.values.scheduled) ? "出勤天数不能超过应出勤天数，加班请单独登记" : "";
}

export function validateLeave(row: TableRecord) {
  if (![row.values.time, row.values.end].every(v => /^\d{4}-\d{2}-\d{2}/.test(String(v)))) return "";
  const start = String(row.values.time).replace("T", " ").padEnd(16, " 00:00");
  const end = String(row.values.end).replace("T", " ").padEnd(16, " 00:00");
  return end > start ? "" : "请假结束时间必须晚于开始时间";
}

export function defectRate(row: TableRecord) {
  const sample = Number(row.values.sample);
  return sample > 0 ? Math.round(Number(row.values.defects) / sample * 10000) / 100 : 0;
}

export function validateInspection(row: TableRecord) {
  if (Number(row.values.sample) > Number(row.values.lotSize)) return "抽检数不能超过批次数量";
  if (Number(row.values.defects) > Number(row.values.sample)) return "不良数不能超过抽检数";
  return "";
}
