import { useEffect, useRef } from "react";
import type { DanmakuArea, DanmakuZone } from "./types";
import styles from "./VideoDanmaku.module.css";

const zones: readonly DanmakuZone[] = ["top", "middle", "bottom"];
const labels = { top: "上部", middle: "中部", bottom: "下部" };

export function normalizeArea(area?: DanmakuArea): DanmakuArea {
  if (!area || area === "full") return "full";
  if ("zones" in area) {
    const selected = zones.filter(zone => area.zones.includes(zone));
    return selected.length === 0 || selected.length === 3 ? "full" : { zones: selected };
  }
  const start = Number.isFinite(area.start) ? Math.min(80, Math.max(0, area.start)) : 0;
  const end = Number.isFinite(area.end) ? Math.min(100, Math.max(start + 20, area.end)) : 100;
  return { start, end };
}

/** 依次分配到不同分区，再填充同一分区的其他行。 */
export function getDanmakuTracks(area: DanmakuArea, height: number, lineHeight: number) {
  const custom = area !== "full" && "start" in area;
  const bands = custom ? [[area.start / 100, area.end / 100]]
    : zones.flatMap((zone, i) => area === "full" || ("zones" in area && area.zones.includes(zone))
      ? [[i / 3, (i + 1) / 3]] : []);
  const rows = bands.map(([start, end]) => {
    const size = height * (end - start);
    const n = Math.max(1, Math.floor(size / (lineHeight + 3)));
    return Array.from({ length: n }, (_, i) =>
      Math.max(0, Math.min(height - lineHeight, height * start + (i + 0.5) * size / n - lineHeight / 2)));
  });
  const tracks: number[] = [];
  for (let i = 0; i < Math.max(...rows.map(band => band.length)); i++)
    for (const band of rows) if (band[i] !== undefined) tracks.push(band[i]);
  return tracks;
}

export function DanmakuAreaPicker({ area, onChange }: { area: DanmakuArea; onChange: (area: DanmakuArea) => void }) {
  const lastRange = useRef({ start: 15, end: 80 });
  const range = area !== "full" && "start" in area ? area : null;
  useEffect(() => { if (range) lastRange.current = range; }, [range]);
  const selected = area !== "full" && "zones" in area ? area.zones : [];
  function choose(zone: DanmakuZone) {
    const next = selected.includes(zone) ? selected.filter(value => value !== zone) : [...selected, zone];
    if (next.length) onChange(normalizeArea({ zones: next }));
  }
  return <fieldset className={styles.areaPicker}><legend>弹幕显示区域</legend>
    <div className={styles.areaButtons}>
      <button type="button" aria-pressed={area === "full"} onClick={() => onChange("full")}>全屏</button>
      {zones.map(zone => <button type="button" key={zone} aria-pressed={selected.includes(zone)} onClick={() => choose(zone)}>{labels[zone]}</button>)}
      <button type="button" aria-pressed={!!range} onClick={() => onChange(lastRange.current)}>自定义范围</button>
    </div>
    {range && <div className={styles.areaRanges}>
      {(["start", "end"] as const).map(key => <label key={key}>{key === "start" ? "起始位置" : "结束位置"} {range[key]}%
        <input type="range" min={key === "start" ? 0 : range.start + 20} max={key === "end" ? 100 : range.end - 20}
          value={range[key]} onChange={e => { const next = { ...range, [key]: e.currentTarget.valueAsNumber }; lastRange.current = next; onChange(next); }} />
      </label>)}
    </div>}
  </fieldset>;
}
