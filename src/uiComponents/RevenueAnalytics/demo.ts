import { delay } from "../../utils/delay/delay";
import { RequestError } from "../../utils/network/request";
import { inScope, monthKey } from "./model";
import type { RevenueRecord, RevenueSource } from "./types";

export type RevenueSimulation = "normal" | "loading" | "empty" | "none" | "gap" | "offline" | "timeout" | "server";
export interface RevenueEdit {
  month: string;
  department: string;
  product: string;
  revenue?: number;
  previousYear?: number;
  target?: number;
}

const amounts = [
  [5892,5167,6328,6785,7596,8455,7859,7564,8203,7919,9416,10186],
  [6924,5863,7681,7750,8964,9650,8726,9150,9625,9234,11376,12343],
  [7926,6152,8953,9464,10320,12561,10145,8838,11286,11515,13552,15726],
];
const departments = ["华东销售部", "华南销售部", "华北销售部", "西部销售部"];
const products = ["协作套件", "智能客服", "数据平台", "云存储"];
const deptWeights = [[.40,.25,.18,.17],[.35,.27,.23,.15],[.365,.294,.205,.136]];
const productWeights = [[.40,.22,.15,.23],[.38,.26,.19,.17],[.32,.33,.225,.125]];

// 累计四舍五入，保证按各组合分摊后的金额与输入的总额一致。
function distribute(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  let accumulated = 0, previous = 0;
  return weights.map(w => {
    accumulated += sum ? w : 1;
    const next = Math.round(total * accumulated / (sum || weights.length));
    const value = next - previous;
    previous = next;
    return value;
  });
}

export function revenueDemoRows(edits: readonly RevenueEdit[] = []) {
  const result: RevenueRecord[] = [];
  const pairs = departments.flatMap((department,d) => products.map((product,p) => ({ department, product, d, p })));
  amounts.forEach((months, y) => months.forEach((total, m) => {
    const year = y + 2023;
    const weights = pairs.map(({ d, p }) => {
      const pulse = 1 + .094 * Math.sin(m*1.4 + d*1.9 + p*.87 + year*.34) + .057 * Math.cos(m*.75 + d*1.7 - p*.5);
      return deptWeights[y][d] * productWeights[y][p] * pulse * (d === p ? 1.2 : 1);
    });
    const revenues = distribute(total, weights);
    const target = Math.round((amounts[y-1]?.[m] ?? total) * (y === 2 ? 1.17 : 1.14));
    const targets = distribute(target, weights.map((w,i) => w * (1 + .085 * Math.sin(i + 1))));
    pairs.forEach(({ department, product }, i) => result.push({
      month: monthKey(year*12+m), department, product, revenue: revenues[i]*1000, target: targets[i]*1000,
    }));
  }));
  for (const edit of edits) {
    function adjust(month: string, key: "revenue" | "target", value?: number) {
      if (value === undefined) return;
      const rows = result.filter(r => r.month === month && inScope(r, edit));
      const values = distribute(Math.round(value / 1000), rows.map(r => r[key] ?? 0));
      rows.forEach((r,i) => { r[key] = values[i]*1000; });
    }
    adjust(edit.month, "revenue", edit.revenue);
    adjust(edit.month, "target", edit.target);
    adjust(Number(edit.month.slice(0,4)) - 1 + edit.month.slice(4), "revenue", edit.previousYear);
  }
  return result;
}

export function createRevenueDemo(edits: readonly RevenueEdit[] = [], mode: RevenueSimulation = "normal",
  gapMonth = "2025-08"): RevenueSource {
  let failed = false;
  return async signal => {
    await delay(mode === "loading" ? 3200 : 120, { signal });
    signal.throwIfAborted();
    if (!failed && (mode === "timeout" || mode === "server" || mode === "offline")) {
      failed = true;
      throw new RequestError(mode === "server" ? 500 : mode);
    }
    if (mode === "empty") return [];
    const rows = revenueDemoRows(edits);
    if (mode === "none") return rows.filter(row => row.department !== departments[0] || row.product !== products[0]);
    if (mode === "gap") return rows.map(row => row.month === gapMonth ? { ...row, revenue: null } : row);
    return rows;
  };
}
