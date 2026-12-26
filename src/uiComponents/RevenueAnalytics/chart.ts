import { init, use } from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { LabelLayout } from "echarts/features";
import type { RevenueAppearance } from "./types";
import type { RevenueReport } from "./model";

use([BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer, LabelLayout]);
export { init };

export function chartOptions(report: RevenueReport, style: RevenueAppearance, text: string, width: number, printing = false) {
  const { periods, compare, reference, view } = report;
  const mix = view.chart === "mix", lines = view.chart === "lines";
  const compact = width < 480;
  const size = printing ? 21 : compact ? 10 : 12;
  const seriesStyle = {
    type: lines ? "line" : "bar", barMaxWidth: printing ? 70 : 42,
    smooth: style.smooth ?? true, symbolSize: printing ? 12 : 7, connectNulls: false,
    itemStyle: { borderRadius: [4, 4, 0, 0] },
  };
  const axisLabel = { color: text, fontSize: size, hideOverlap: true };
  const asWan = (value: number | null) => value == null ? null : Number((value / 10000).toFixed(6));
  const other = mix ? compare + "增长率" : reference + "（万）";
  return {
    animation: false,
    color: [style.accent ?? "#2769ee", style.curve ?? "#f18728"],
    textStyle: { color: text, fontSize: size },
    grid: { left: 4, right: 6, top: printing ? 90 : 56, bottom: 6, outerBoundsMode: "same", outerBoundsContain: "axisLabel" },
    tooltip: { show: !printing, trigger: "axis", renderMode: "richText", confine: true,
      axisPointer: { type: "shadow", shadowStyle: { color: "rgba(110,140,194,.09)" } } },
    legend: { left: 0, top: 3, itemGap: compact ? 8 : 22, itemWidth: printing ? 32 : 16, itemHeight: printing ? 16 : 9,
      selectedMode: false, textStyle: { color: text, fontSize: size + 1 } },
    xAxis: { type: "category", data: periods.map(p => p.name), axisTick: { show: false }, axisLabel,
      axisLine: { lineStyle: { color: text, opacity: .22 } } },
    yAxis: [
      { type: "value", splitNumber: 4, axisLabel, splitLine: { lineStyle: { type: "dashed", color: text, opacity: .16 } } },
      ...(mix ? [{ type: "value", splitNumber: 4, axisLabel: { ...axisLabel, formatter: "{value}%" },
        splitLine: { show: false } }] : []),
    ],
    series: [
      { ...seriesStyle, name: "营收（万）", data: periods.map(p => asWan(p.revenue)),
        label: { show: style.numbers, position: "top", color: text, fontSize: size },
        labelLayout: { hideOverlap: true } },
      { ...seriesStyle, name: other, yAxisIndex: mix ? 1 : 0,
        type: mix ? "line" : seriesStyle.type, lineStyle: { width: printing ? 5 : 2.6, type: lines ? "dashed" : "solid" },
        tooltip: { valueFormatter: (value: number | null) => value == null ? "—" : value + (mix ? "%" : "万") },
        data: periods.map(p => mix ? p.growth == null ? null : Number((p.growth * 100).toFixed(1)) : asWan(p.previous)) },
    ],
  };
}
