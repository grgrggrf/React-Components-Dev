import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { formatDuration } from "../../utils/formatDuration/formatDuration";
import styles from "./VideoPlayer.module.css";

export function VideoTimeline({ video, icon, iconSize, splitTime }: { video: HTMLVideoElement | null; icon?: ReactNode; iconSize: number; splitTime?: boolean }) {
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
  const currentTime = formatDuration(time);
  const endTime = live ? "" : formatDuration(end);
  const hasIcon = icon != null && typeof icon !== "boolean" && icon !== "";
  const fraction = (value: number) => (value - start) / (end - start || 1);
  // 原生滑块中心的可移动范围比轨道短一个滑块宽度。
  function trackStop(value: number) {
    const ratio = fraction(value);
    return hasIcon ? `calc(${ratio * 100}% + ${(0.5 - ratio) * iconSize}px)` : ratio * 100 + "%";
  }
  const style = {
    "--played": trackStop(time), "--buffered": trackStop(Math.min(end, buffer)),
    "--vp-thumb-size": iconSize + "px",
  } as CSSProperties;
  return <>
    <div className={styles.seekBar} data-custom-thumb={hasIcon || undefined} style={style} dir="ltr">
      <input className={styles.seek} aria-label="播放进度" aria-valuetext={currentTime} type="range"
        min={start} max={end || 1} step="any" value={time} disabled={end <= start}
        onChange={e => {
          const target = e.currentTarget.valueAsNumber;
          if (video && Number.isFinite(target)) {
            video.currentTime = target;
            setRange(previous => ({ ...previous, time: target }));
          }
        }} />
      {hasIcon && <span className={styles.thumbIcon} aria-hidden="true" inert>{icon}</span>}
    </div>
    <span className={styles.time}>{live ? "直播" : splitTime ? currentTime : currentTime + " / " + endTime}</span>
    {splitTime && <span className={styles.endTime}>{endTime}</span>}
  </>;
}
