import type { RevenueRecord, RevenueView } from "./types";

export const defaultRevenueView: RevenueView = {
  range: "", department: "", product: "", grain: "month", comparison: "yoy",
  chart: "mix", split: "department", point: "",
};

export function monthKey(index: number) {
  return Math.floor(index / 12) + "-" + String(index % 12 + 1).padStart(2, "0");
}

export function rangeInfo(range: string) {
  const year = Number(range.slice(0, 4));
  const part = range.slice(4);
  const quarter = part.startsWith("Q");
  const start = year * 12 + (quarter ? 3 * (Number(part[1]) - 1) : part === "H2" ? 6 : 0);
  const count = quarter ? 3 : part ? 6 : 12;
  const label = year + " 年" + (quarter ? "第" + part[1] + "季度" : part === "H1" ? "上半年" : part ? "下半年" : "全年");
  return { start, count, label };
}

export function revenueMonths(range: string) {
  const { start, count } = rangeInfo(range);
  return Array.from({ length: count }, (_, i) => monthKey(start + i));
}

function validMoney(n: unknown) {
  return n === null || (typeof n === "number" && n >= 0 && Number.isSafeInteger(Math.round(n * 100))
    && Math.abs(n * 100 - Math.round(n * 100)) < 0.001);
}

export function validRecords(records: readonly RevenueRecord[]) {
  const seen = new Set<string>();
  let cents = 0;
  return Array.isArray(records) && records.every((r: RevenueRecord) => {
    if (!r || typeof r.month !== "string" || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(r.month)
      || typeof r.department !== "string" || !r.department.trim() || typeof r.product !== "string" || !r.product.trim()
      || !validMoney(r.revenue) || !validMoney(r.target ?? null)) return false;
    const key = JSON.stringify([r.month, r.department, r.product]);
    if (seen.has(key)) return false;
    seen.add(key);
    cents += Math.round(Math.max(r.revenue ?? 0, r.target ?? 0) * 100);
    return Number.isSafeInteger(cents);
  });
}

export function optionsFor(records: readonly RevenueRecord[]) {
  const years = [...new Set(records.map(r => r.month.slice(0, 4)))].sort().reverse();
  return {
    years,
    ranges: years.flatMap(y => ["", "H1", "H2", "Q1", "Q2", "Q3", "Q4"].map(p => y + p)),
    departments: [...new Set(records.map(r => r.department))],
    products: [...new Set(records.map(r => r.product))],
  };
}

export function inScope(r: RevenueRecord, view: Pick<RevenueView, "department" | "product">) {
  return (!view.department || r.department === view.department) && (!view.product || r.product === view.product);
}

type Value = number | null;
interface Totals {
  revenue: Value;
  target: Value;
  previous: Value;
  growth: Value;
  achievement: Value;
}
export interface RevenueLine extends Totals {
  name: string;
  key: string;
  share: Value;
}

function ratio(value: Value, base: Value) {
  return value === null || !base ? null : value / base;
}

// 先按部门和产品分组。只汇总在本区间有记录的组合，缺少任一应报月就不展示不完整的合计。
function groupSeries(rows: readonly RevenueRecord[], start: number, count: number) {
  const groups = new Map<string, Map<string, RevenueRecord>>();
  for (const row of rows) {
    const key = JSON.stringify([row.department, row.product]);
    const group = groups.get(key) ?? new Map<string, RevenueRecord>();
    group.set(row.month, row);
    groups.set(key, group);
  }
  const from = monthKey(start), to = monthKey(start + count - 1);
  return Array.from(groups.values()).filter(g => Array.from(g.keys()).some(k => k >= from && k <= to));
}

type Series = ReturnType<typeof groupSeries>;
function sum(groups: Series, start: number, count: number, field: "revenue" | "target") {
  if (!groups.length) return null;
  let cents = 0;
  for (let m = start; m < start + count; m++) {
    const key = monthKey(m);
    for (const group of groups) {
      const value = group.get(key)?.[field];
      if (value == null) return null;
      cents += Math.round(value * 100);
    }
  }
  return cents / 100;
}

function totals(groups: Series, start: number, count: number, yoy: boolean): Totals {
  const revenue = sum(groups, start, count, "revenue");
  const target = sum(groups, start, count, "target");
  const previous = sum(groups, start - (yoy ? 12 : count), count, "revenue");
  return {
    revenue, target, previous, achievement: ratio(revenue, target),
    growth: revenue === null || !previous ? null : (revenue - previous) / previous,
  };
}

export function analyze(records: readonly RevenueRecord[], view: RevenueView) {
  const { start, count, label } = rangeInfo(view.range);
  const size = view.grain === "month" ? 1 : 3;
  const yoy = view.comparison === "yoy";
  const scoped = records.filter(row => inScope(row, view));
  const groups = groupSeries(scoped, start, count);
  const summary = totals(groups, start, count, yoy);
  const periods: RevenueLine[] = Array.from({ length: count / size }, (_, i) => {
    const index = start + i * size;
    const values = totals(groups, index, size, yoy);
    return {
      ...values, key: monthKey(index), share: ratio(values.revenue, summary.revenue),
      name: size === 1 ? index % 12 + 1 + "月" : "Q" + (index % 12 / 3 + 1),
    };
  });
  const split = view.department && view.product ? "time" :
    view.split === "department" && view.department ? "product" :
    view.split === "product" && view.product ? "department" : view.split;
  const byDimension = new Map<string, Series>();
  if (split !== "time") {
    for (const group of groups) {
      const name = group.values().next().value?.[split];
      if (name === undefined) continue;
      const subset = byDimension.get(name) ?? [];
      subset.push(group);
      byDimension.set(name, subset);
    }
  }
  const breakdown = split === "time" ? periods : Array.from(byDimension, ([name, subset]) => {
    const values = totals(subset, start, count, yoy);
    return { ...values, name, key: name, share: ratio(values.revenue, summary.revenue) };
  }).sort((a, b) => (b.revenue ?? -1) - (a.revenue ?? -1));
  const scope = [view.department, view.product].filter(Boolean).join(" · ") || "全公司";
  const compare = yoy ? "同比" : "环比";
  const reference = yoy ? "去年同期" : size === 1 ? "上月" : "上季度";
  const intervalReference = yoy ? "去年同期" : "前 " + count + " 个月";
  return { view, label, scope, compare, reference, intervalReference, summary, periods, breakdown, split,
    hasData: groups.length > 0, gap: periods.some(p => p.revenue === null) };
}

export type RevenueReport = ReturnType<typeof analyze>;
const money = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 1, maximumFractionDigits: 6 });
export const amount = (n: Value) => n == null ? "—" : money.format(n / 10000);
export const percent = (n: Value, signed = false) => n == null ? "—" : (signed && n > 0 ? "+" : "") + (n * 100).toFixed(1) + "%";
