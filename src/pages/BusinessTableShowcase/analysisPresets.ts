import type { TableFormatRule, TableSummary } from "../../uiComponents/BusinessTable/types";
import type { SceneKey } from "./scenes";

export interface AnalysisOptions {
  expand: boolean;
  expansionMode: "single" | "multiple";
  allowMultiSort: boolean;
  showSummary: boolean;
  summary: TableSummary;
  highlight: boolean;
  rules: TableFormatRule[];
}

export function highlight(field: string, value: string | number, operator: TableFormatRule["operator"] = "eq"): TableFormatRule {
  return { field, operator, value, target: "cell", color: "#9a3412", backgroundColor: "#ffedd5" };
}

function preset(fields: string[], rule: TableFormatRule, groupBy?: string): AnalysisOptions {
  return {
    expand: true, expansionMode: "multiple", allowMultiSort: true,
    showSummary: true, summary: { scope: "both", fields, groupBy, allowToggle: true },
    highlight: true, rules: [rule],
  };
}

// 按场景指定可加总的指标，避免误加单价、优先级、百分比或跨币种金额。
export const analysisPresets: Record<SceneKey, AnalysisOptions> = {
  shop: preset(["qty", "paid"], highlight("state", "待发货")),
  mes: preset(["plan", "done"], highlight("progress", 50, "lt")),
  wms: preset(["amount"], highlight("state", "待复核"), "channel"),
  it: preset([], highlight("amount", 1)),
  erp: preset(["total"], highlight("state", "待审核")),
  crm: preset(["amount"], highlight("amount", 100000, "gte")),
  hr: preset(["scheduled", "present", "overtime"], highlight("state", "待补正")),
  finance: preset(["amount"], highlight("state", "已退回"), "currency"),
  oa: preset([], highlight("state", "待受理")),
  qms: preset(["sample", "defects"], highlight("rate", 3, "gte")),
  equipment: preset([], highlight("state", "待检修")),
  video: preset([], highlight("state", "待复核")),
  system: preset([], highlight("state", "复核中")),
};
