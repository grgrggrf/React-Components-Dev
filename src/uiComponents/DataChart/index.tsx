import { useEffect, useRef } from "react";
import { init, use as registerCharts } from "echarts/core";
import { BarChart, LineChart, PieChart, RadarChart } from "echarts/charts";
import { TooltipComponent, GridComponent, LegendComponent, RadarComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
registerCharts([
  BarChart,
  LineChart,
  PieChart,
  RadarChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  RadarComponent,
  SVGRenderer,
]);
function Plot({ items = [], kind, height, legend, series, accent }: DataChartProps) {
  const host = useRef<HTMLDivElement>(null);
  const radial = kind === "饼图" || kind === "雷达图";
  const invalid = radial && items.some((v) => v.value === null || v.value < 0);
  useEffect(() => {
    const el = host.current;
    if (!el || invalid) return;
    const chart = init(el, undefined, { renderer: "svg" });
    const values = items.map((r) => r.value);
    const max = items.reduce((m, r) => Math.max(m, r.value ?? 0), 1);
    const names = items.map((r) => r.name);
    const draw = () => {
      const color = getComputedStyle(el).color;
      chart.setOption({
        animationDuration: 260,
        textStyle: { color },
        color: [accent ?? "#0e928b", "#5082dc", "#de9047", "#bd63a6", "#54bcac", "#897edf"],
        tooltip: { trigger: radial ? "item" : "axis", renderMode: "richText", confine: true },
        legend: { show: legend, type: "scroll", textStyle: { color } },
        ...(radial
          ? kind === "雷达图"
            ? {
                radar: {
                  radius: "56%",
                  indicator: names.map((name) => ({ name, max })),
                  axisName: { color },
                },
              }
            : {}
          : {
              grid: { left: 48, right: 19, bottom: 40, top: 45 },
              xAxis: { type: "category", data: names, axisLabel: { color, hideOverlap: true } },
              yAxis: { type: "value", axisLabel: { color } },
            }),
        series: [
          kind === "饼图"
            ? {
                type: "pie",
                radius: ["34%", "58%"],
                label: { show: false },
                stillShowZeroSum: false,
                data: items,
              }
            : kind === "雷达图"
              ? { name: series, type: "radar", data: [{ name: series, value: values }] }
              : {
                  name: series,
                  type: kind === "柱状图" ? "bar" : "line",
                  data: values,
                  smooth: true,
                  areaStyle: kind === "面积图" ? {} : undefined,
                },
        ],
      });
    };
    draw();
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(el);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributes: true });
    return () => {
      observer.disconnect();
      theme.disconnect();
      chart.dispose();
    };
  }, [items, kind, legend, series, accent, invalid, radial]);
  if (invalid) return <p role="alert">饼图和雷达图需要非负且完整的数据，请切换为柱状图。</p>;
  return (
    <>
      <div
        ref={host}
        style={{ height: Math.max(200, height ?? 330), width: "100%", overflow: "hidden" }}
        role="img"
        aria-label={series}
      />
      <details>
        <summary>查看明细</summary>
        {items.map((r, i) => (
          <p key={i}>
            {r.name} · {r.value ?? "—"}
          </p>
        ))}
      </details>
    </>
  );
}
export interface DataChartItem {
  name: string;
  value: number | null;
}
export interface DataChartProps extends RecordsProps<DataChartItem> {
  kind?: "折线图" | "柱状图" | "饼图" | "面积图" | "雷达图";
  height?: number;
  legend?: boolean;
  series?: string;
}
export function DataChart(props: DataChartProps) {
  const {
    kind = "折线图",
    height = 330,
    legend = true,
    series = "新增客户",
    emptyText = "暂无图表数据",
  } = props;
  return (
    <Panel<DataChartItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.name === "string" && (item.value === null || Number.isFinite(item.value))
      }
    >
      {({ rows }) => (
        <Plot
          items={rows}
          kind={kind}
          height={height}
          legend={legend}
          series={series}
          accent={props.accent}
        />
      )}
    </Panel>
  );
}

