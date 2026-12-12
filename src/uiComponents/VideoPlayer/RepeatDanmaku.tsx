import { useLayoutEffect, useRef } from "react";
import { normalizeDanmakuText } from "./blockedWords";
import type { VideoComment } from "./types";
import styles from "./VideoDanmaku.module.css";

function firstAfter(rows: readonly VideoComment[], time: number) {
  let low = 0, high = rows.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (rows[middle].time <= time) low = middle + 1;
    else high = middle;
  }
  return low;
}

export function RepeatDanmaku({ video, entries, windowSeconds, threshold, opacity, fontSize }: {
  video: HTMLVideoElement;
  entries: readonly VideoComment[];
  windowSeconds: number;
  threshold: number;
  opacity: number;
  fontSize: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const amount = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = container.current, text = label.current, badge = amount.current;
    if (!box || !text || !badge) return;
    const groups = new Map<string, { count: number; latest: number }>();
    let start = -1, end = -1;
    const sync = () => {
      const now = video.currentTime;
      const nextStart = firstAfter(entries, now - windowSeconds);
      const nextEnd = firstAfter(entries, now);
      if (nextStart === start && nextEnd === end) return;
      // 回看或跳过整个窗口时，直接从目标位置开始统计。
      if (nextStart < start || nextEnd < end || nextStart >= end) {
        groups.clear();
        end = nextStart;
      } else {
        for (let i = start; i < nextStart; i++) {
          const key = normalizeDanmakuText(entries[i].text);
          const group = groups.get(key)!;
          if (--group.count === 0) groups.delete(key);
        }
      }
      for (let i = end; i < nextEnd; i++) {
        const key = normalizeDanmakuText(entries[i].text);
        const group = groups.get(key);
        if (group) { group.count++; group.latest = i; }
        else groups.set(key, { count: 1, latest: i });
      }
      start = nextStart;
      end = nextEnd;
      let latest = -1, count = 0;
      for (const group of groups.values()) {
        if (group.count >= threshold && group.latest > latest) {
          latest = group.latest;
          count = group.count;
        }
      }
      const title = latest < 0 ? "" : entries[latest].text.trim();
      const number = count ? "×" + count : "";
      if (text.textContent !== title) text.textContent = title;
      if (badge.textContent !== number) badge.textContent = number;
      if (box.hidden !== !count) box.hidden = !count;
    };
    sync();
    const events = ["timeupdate", "seeking", "seeked", "loadedmetadata", "emptied", "ended"];
    for (const name of events) video.addEventListener(name, sync);
    return () => { for (const name of events) video.removeEventListener(name, sync); };
  }, [video, entries, threshold, windowSeconds]);
  return <div ref={container} hidden className={styles.repeat} style={{ opacity: opacity / 100, fontSize }}>
    <span ref={label} /><strong ref={amount} />
  </div>;
}
