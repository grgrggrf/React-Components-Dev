import { defaultRevenueView } from "../../uiComponents/RevenueAnalytics/model.ts";
import type { RevenueAppearance, RevenueEdit, RevenueFormat, RevenueView } from "../../uiComponents/RevenueAnalytics";

export interface Options extends Required<RevenueAppearance> {
  title: string;
  watermark: string;
  fileName: string;
  emptyText: string;
  formats: RevenueFormat[];
  timeoutMs: number;
}
export const initial: Options = {
  title: "营收分析", watermark: "", fileName: "", emptyText: "暂无营收数据",
  accent: "#2769ee", curve: "#f18728", theme: "auto", height: 260, radius: 18, smooth: true,
  numbers: false, metrics: true, composition: true, formats: ["xlsx", "pdf", "png", "csv"], timeoutMs: 10000,
};
export const initialView: RevenueView = { ...defaultRevenueView, range: "2025" };

export function generateCode(config: Options, view: RevenueView, edits: RevenueEdit[]) {
  return 'import { RevenueAnalytics, createRevenueDemo } from "./uiComponents/RevenueAnalytics";\n\n' +
    'const config = ' + JSON.stringify({ ...config, defaultView: view }, null, 2) + ' as const;\n\n' +
    '// 正式接入时把 source 改为接收 AbortSignal 的数据源，同时移除模拟数据徽记。\n' +
    'const source = createRevenueDemo(' + JSON.stringify(edits, null, 2) + ');\n\n' +
    'export default function Example() {\n  return <RevenueAnalytics {...config} badge="模拟数据" source={source} />;\n}';
}
