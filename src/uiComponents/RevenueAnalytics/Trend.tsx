import { useEffect, useEffectEvent, useRef } from "react";
import { chartOptions, init } from "./chart";
import type { RevenueAppearance } from "./types";
import type { RevenueReport } from "./model";
import styles from "./revenue.module.css";

export function Trend({ report, appearance, point, select }: {
  report: RevenueReport; appearance: RevenueAppearance; point: string; select: (key: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<ReturnType<typeof init> | null>(null);
  const choose = useEffectEvent(select);
  const highlight = useEffectEvent(() => {
    const chart = instance.current;
    if (!chart) return;
    chart.dispatchAction({ type: "downplay" });
    chart.dispatchAction({ type: "highlight", dataIndex: report.periods.findIndex(p => p.key === point) });
  });
  useEffect(() => { highlight(); }, [point]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const chart = init(element, undefined, { renderer: "canvas" });
    instance.current = chart;
    const draw = () => {
      if (!element.clientWidth) return;
      chart.resize();
      chart.setOption(chartOptions(report, appearance, getComputedStyle(element).color, element.clientWidth), true);
      highlight();
    };
    chart.getZr().on("click", event => {
      const x = event.offsetX, y = event.offsetY;
      if (!chart.containPixel({ gridIndex: 0 }, [x, y])) return;
      const index = chart.convertFromPixel({ xAxisIndex: 0 }, x);
      if (typeof index === "number" && report.periods[index]) choose(report.periods[index].key);
    });
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributes: true });
    const media = matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", draw);
    return () => {
      observer.disconnect();
      theme.disconnect();
      media.removeEventListener("change", draw);
      instance.current = null;
      chart.dispose();
    };
  }, [report, appearance]);
  return <div ref={host} className={styles.plot} style={{ height: appearance.height }} role="img"
    aria-label={"营收趋势，" + report.label + "，" + report.scope + "，" + report.compare} />;
}
