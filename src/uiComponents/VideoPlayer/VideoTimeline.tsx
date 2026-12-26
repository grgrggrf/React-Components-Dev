import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { videoTime } from "./feedback";
import styles from "./VideoPlayer.module.css";

interface TimelineProps {
  icon?: ReactNode;
  iconSize: number;
  splitTime?: boolean;
  seek: (time: number) => void;
}

export function VideoTimeline({ video, ...props }: TimelineProps & { video: HTMLVideoElement | null }) {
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
  return <VideoProgress {...props} {...range} />;
}

export function VideoProgress({ icon, iconSize, splitTime, seek, start, end, time: current, buffer, live }: TimelineProps & {
  start: number; end: number; time: number; buffer: number; live: boolean;
}) {
  // 拖动期间仅更新滑块与读数。松手后提交一次，避免连续重启解码与缓冲计时。
  const pointer = useRef<number | null>(null);
  const draft = useRef<number | undefined>(undefined);
  const [preview, setPreview] = useState<number>();
  const time = preview ?? current;
  function finish(commit: boolean) {
    if (pointer.current === null) return;
    pointer.current = null;
    const value = draft.current;
    draft.current = undefined;
    setPreview(undefined);
    if (commit && value !== undefined && end > start) seek(Math.min(end, Math.max(start, value)));
  }
  const currentTime = videoTime(time);
  const endTime = live ? "" : videoTime(end);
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
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={event => { if (event.pointerId === pointer.current) finish(true); }}
        onLostPointerCapture={event => { if (event.pointerId === pointer.current) finish(true); }}
        onPointerCancel={() => finish(false)}
        onBlur={() => finish(true)}
        onChange={e => {
          const target = e.currentTarget.valueAsNumber;
          if (!Number.isFinite(target)) return;
          if (pointer.current !== null) {
            draft.current = target;
            setPreview(target);
          } else seek(target);
        }} />
      {hasIcon && <span className={styles.thumbIcon} aria-hidden="true" inert>{icon}</span>}
    </div>
    <span className={styles.time}>{live ? "直播" : splitTime ? currentTime : currentTime + " / " + endTime}</span>
    {splitTime && <span className={styles.endTime}>{endTime}</span>}
  </>;
}
