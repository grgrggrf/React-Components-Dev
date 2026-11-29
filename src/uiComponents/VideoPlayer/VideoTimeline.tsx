import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import styles from "./VideoPlayer.module.css";

function timestamp(value: number) {
  const total = Math.max(0, Math.floor(value));
  const seconds = String(total % 60).padStart(2, "0");
  const minutes = Math.floor(total / 60);
  return minutes < 60 ? minutes + ":" + seconds
    : Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0") + ":" + seconds;
}

export function VideoTimeline({ video }: { video: HTMLVideoElement | null }) {
  const [range, setRange] = useState({ start: 0, end: 0, time: 0, buffer: 0, live: false });
  useEffect(() => {
    if (!video) return;
    function update() {
      if (!video) return;
      const live = video.duration === Infinity;
      const last = video.seekable.length - 1;
      const start = live && last >= 0 ? video.seekable.start(last) : 0;
      const end = live && last >= 0 ? video.seekable.end(last) : Number.isFinite(video.duration) ? video.duration : 0;
      const time = Math.min(end, Math.max(start, video.currentTime));
      let buffer = time;
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.buffered.start(i) <= time && video.buffered.end(i) >= time) buffer = video.buffered.end(i);
      }
      setRange({ start, end, time, buffer, live });
    }
    const events = ["timeupdate", "durationchange", "progress", "loadedmetadata", "emptied", "seeking"];
    update();
    events.forEach(event => video.addEventListener(event, update));
    return () => events.forEach(event => video.removeEventListener(event, update));
  }, [video]);
  const { time, start, end, buffer, live } = range;
  const percent = (n: number) => 100 * (n - start) / (end - start || 1) + "%";
  return <>
    <input className={styles.seek} aria-label="播放进度" aria-valuetext={timestamp(time)} type="range"
      min={start} max={end || 1} step="any" value={time} disabled={end <= start}
      style={{ "--played": percent(time), "--buffered": percent(Math.min(end, buffer)) } as CSSProperties}
      onChange={e => {
        const target = e.currentTarget.valueAsNumber;
        if (video && Number.isFinite(target)) {
          video.currentTime = target;
          setRange(previous => ({ ...previous, time: target }));
        }
      }} />
    <span className={styles.time}>{live ? "直播" : timestamp(time) + " / " + timestamp(end)}</span>
  </>;
}
