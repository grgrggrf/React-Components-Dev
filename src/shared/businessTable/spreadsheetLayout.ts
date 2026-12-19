import type { TableField, TableSummaryGroup } from "./types";

export type ExcelColumn = Pick<TableField, "label" | "key" | "type" | "financial" | "totalLabel">;

export function excelColumnWidth(field: ExcelColumn) {
  return Math.min(48, Math.max(field.type === "date" ? 24 : 18, field.label.length * 2 + 4));
}

// 预览和写入工作簿共用合计位置。所有列都要求求和时，用数字格式承载条数，保留首个数值。
export function totalLayout(columns: ExcelColumn[], keys: string[], styled: boolean) {
  const metrics = columns.map((field, index) => ({ ...field, index })).filter(field =>
    field.key !== "id" && (field.type === "number" || field.type === "money") && keys.includes(field.key));
  const indexes = new Set(metrics.map(field => field.index));
  const labelIndex = columns.findIndex((_, index) => !indexes.has(index));

  function cells(summary?: TableSummaryGroup) {
    const label = summary
      ? (summary.group ? summary.group + " · " : "") + "合计（" + summary.count + " 条）"
      : "合计（示意）";
    const inlineLabel = !styled && summary && !summary.group ? summary.count + " 条 ·" : label;
    return columns.map((field, index) => {
      const isMetric = indexes.has(index);
      const value = isMetric ? summary?.sums[field.key] : index === labelIndex ? label : "";
      const title = styled && isMetric ? field.totalLabel : undefined;
      const prefix = labelIndex < 0 && index === 0 ? [inlineLabel, title].filter(Boolean).join(" · ") : title;
      const text = prefix?.replace(/["\r\n]/g, "").slice(0, 40);
      const width = !styled ? 0 : text ? 18 + text.length * 2 : index === labelIndex ? Math.min(50, label.length * 2 + 2) : 0;
      return { value, text, width };
    });
  }
  return { metrics, cells };
}
