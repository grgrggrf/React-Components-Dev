import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { ControlMenu } from "./ControlMenu";
import type { PlayerMenu } from "./ControlMenu";
import { VideoTimeline } from "./VideoTimeline";
import { VideoDanmaku } from "./VideoDanmaku";
import { useVideoSource } from "./useVideoSource";
import type { VideoPlayerProps } from "./types";
import styles from "./VideoPlayer.module.css";

const defaultRates = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5];
const emptyComments: NonNullable<VideoPlayerProps["comments"]> = [];

export function VideoPlayer(p: VideoPlayerProps) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<PlayerMenu>(null);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState("");
  const [wide, setWide] = useState(false);
  const [nativeFull, setNativeFull] = useState(false);
  const [captions, setCaptions] = useState("");
  const [allowNext, setAllowNext] = useState(p.autoNext ?? true);
  const [volume, setVolume] = useState(70);
  const lastVolume = useRef(70);
  const rates = [...new Set((p.rates ?? defaultRates).filter(n => Number.isFinite(n) && n > 0 && n <= 5))].sort((a, b) => a - b);
  if (!rates.length) rates.push(1);
  const initialRate = rates.includes(p.defaultRate ?? 1) ? p.defaultRate ?? 1 : rates[0];
  const [choice, setChoice] = useState({ initialRate, value: initialRate });
  const speed = choice.initialRate === initialRate && rates.includes(choice.value) ? choice.value : initialRate;
  const [actualRate, setActualRate] = useState(initialRate);
  const initialOpacity = clampFinite(p.defaultDanmakuOpacity, 0, 100, 88);
  const [opacity, setOpacity] = useState({ initial: initialOpacity, value: initialOpacity });
  const visibleOpacity = opacity.initial === initialOpacity ? opacity.value : initialOpacity;
  const scale = clampFinite(p.buttonScale, 75, 200, 125) / 100;
  const mediaId = p.videoId ?? (p.source.kind === "hls" ? p.source.src : JSON.stringify(p.source.variants.map(v => v.src)));
  const [continueFrom, setContinueFrom] = useState<string | null>(null);
  const source = useVideoSource(video, p.source, { autoPlay: !!p.autoPlay || (continueFrom !== null && continueFrom !== mediaId), speed, videoId: p.videoId });
  const full = wide || nativeFull;

  useEffect(() => {
    setNotice(""); setActive(null); setPlaying(false);
  }, [mediaId]);
  useEffect(() => setAllowNext(p.autoNext ?? true), [p.autoNext]);
  useEffect(() => { setActualRate(video?.playbackRate ?? speed); }, [video, speed]);
  useEffect(() => {
    if (!video) return;
    const initial = clampFinite(p.defaultVolume, 0, 100, 70);
    video.volume = initial / 100; video.muted = initial === 0;
    lastVolume.current = initial || 70;
    setVolume(initial);
  }, [video, p.defaultVolume]);
  useEffect(() => {
    if (!video) return;
    function syncTracks() {
      for (const track of Array.from(video!.textTracks))
        track.mode = track.language === captions && captions ? "showing" : "disabled";
    }
    syncTracks(); video.textTracks.addEventListener("addtrack", syncTracks);
    return () => video.textTracks.removeEventListener("addtrack", syncTracks);
  }, [video, captions, mediaId, p.captions]);
  useEffect(() => {
    const listener = () => setNativeFull(!!stage.current && document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", listener);
    return () => document.removeEventListener("fullscreenchange", listener);
  }, []);
  useEffect(() => {
    if (!wide) return;
    const node = stage.current;
    // 页内全屏提升到顶层，以免宿主的 transform 或容器查询限制 fixed 的范围。
    if (node?.showPopover && node.isConnected) {
      node.setAttribute("popover", "manual");
      try { node.showPopover(); }
      catch { node.removeAttribute("popover"); }
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setWide(false); };
    document.addEventListener("keydown", escape);
    return () => {
      if (node?.hasAttribute("popover")) {
        if (node.isConnected && node.matches(":popover-open")) node.hidePopover();
        node.removeAttribute("popover");
      }
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", escape);
    };
  }, [wide]);
  useEffect(() => {
    const node = controls.current;
    if (!node || !stage.current) return;
    const update = () => stage.current?.style.setProperty("--vp-controls-height", node.offsetHeight + "px");
    const observer = new ResizeObserver(update);
    update(); observer.observe(node); return () => observer.disconnect();
  }, []);

  async function toggleFullscreen() {
    setActive(null);
    if (wide) { setWide(false); return; }
    if (document.fullscreenElement === stage.current && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => setNotice("请使用系统全屏按钮或 Esc 退出全屏。"));
      return;
    }
    try { await stage.current!.requestFullscreen(); }
    catch { setWide(true); }
  }
  function togglePlayback() {
    if (!video) return;
    setActive(null);
    if (!video.paused) video.pause();
    else {
      setNotice("");
      void video.play().catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("未能开始播放，请检查片源后重试。");
      });
    }
    stage.current?.focus({ preventScroll: true });
  }
  function changeVolume(n: number) {
    if (!video) return;
    if (volume > 0) lastVolume.current = volume;
    video.volume = n / 100; video.muted = n === 0;
    setVolume(n);
  }
  function next() {
    setContinueFrom(mediaId); p.onNext?.();
  }
  function closeSelection() {
    setActive(null);
    stage.current?.focus({ preventScroll: true });
  }
  const variables = {
    "--vp-button-bg": p.buttonBackground ?? "#29444e", "--vp-button-color": p.buttonColor ?? "#fff2db",
    "--vp-accent": p.accentColor ?? "#72d6f2", "--vp-radius": clampFinite(p.borderRadius, 0, 60, 12) + "px",
    "--vp-tool-size": 34 * scale + "px", "--vp-play-size": 46 * scale + "px",
    "--vp-text-size": 14 * scale + "px", "--vp-x": clampFinite(p.playButtonX, 0, 100, 50) + "%",
    "--vp-y": clampFinite(p.playButtonY, 0, 100, 50) + "%",
  } as CSSProperties;
  const iconSize = Math.round(17 * scale);
  const menus = { active, setActive };
  const qualityLabel = source.qualities.find(item => item.id === source.quality)?.label ?? "画质";
  const failure = source.error || notice;
  return <section className={styles.player} style={variables} aria-label={p.title || "视频播放器"}>
    <div className={styles.stage} ref={stage} data-wide={wide || undefined} data-direction={p.menuDirection ?? "up"}
      tabIndex={0} aria-keyshortcuts="Space" role="group" aria-label="视频画面，空格播放或暂停"
      onKeyDown={e => {
        if (e.target !== e.currentTarget || e.code !== "Space" || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault(); if (!e.repeat) togglePlayback();
      }}>
      <video ref={setVideo} className={styles.video} playsInline preload="metadata" poster={p.poster} crossOrigin={p.crossOrigin}
        aria-label={p.title || "视频"} onClick={togglePlayback}
        onPlay={() => { setPlaying(true); setNotice(""); setContinueFrom(null); }}
        onPause={() => setPlaying(false)} onEmptied={() => setPlaying(false)}
        onRateChange={e => setActualRate(e.currentTarget.playbackRate)}
        onEnded={() => { setPlaying(false); p.onEnded?.(); if (allowNext && p.onNext) next(); }}
        onVolumeChange={e => setVolume(e.currentTarget.muted ? 0 : Math.round(e.currentTarget.volume * 100))}>
        {p.captions?.map(track => <track key={track.src} kind="subtitles" src={track.src} label={track.label} srcLang={track.lang} />)}
      </video>
      <div className={styles.overlay} ref={setOverlay} />
      {!playing && !failure && <>
        {p.title && <div className={styles.title}>{p.title}</div>}
        <button type="button" className={styles.playButton} data-position={p.playButtonPosition ?? "default"}
          aria-label="播放视频" onClick={togglePlayback}><IconGlyph name="play" size={Math.round(24 * scale)} /></button>
      </>}
      {failure && <div className={styles.failure} role="alert"><span>{failure}</span>
        <button type="button" onClick={() => { setNotice(""); source.retry(); }}>重新加载</button></div>}
      <div className={styles.controls} ref={controls}>
        <VideoTimeline video={video} />
        <div className={styles.transport}>
          <button type="button" aria-label={playing ? "暂停" : "播放"} onClick={togglePlayback}><IconGlyph name={playing ? "pause" : "play"} size={iconSize} /></button>
          {p.onNext && <button type="button" aria-label="下一集" onClick={next}><IconGlyph name="skip-forward" size={iconSize} /></button>}
        </div>
        <div className={styles.options}>
          <ControlMenu {...menus} name="quality" label={"清晰度 · " + qualityLabel} trigger={qualityLabel} hover disabled={source.qualities.length < 2}>
            <small>清晰度</small>{source.qualities.map(item => <button type="button" key={item.id} aria-pressed={source.quality === item.id}
              onClick={() => { source.selectQuality(item.id); closeSelection(); }}>{item.label}</button>)}
          </ControlMenu>
          <ControlMenu {...menus} name="rate" label={"播放倍速 · " + actualRate} trigger={actualRate + "×"} hover>
            {actualRate !== speed && <small>设备当前使用 {actualRate}×</small>}
            {rates.map(value => <button type="button" key={value} aria-pressed={actualRate === value}
              onClick={() => { setChoice({ initialRate, value }); closeSelection(); }}>{value}×</button>)}
          </ControlMenu>
          <ControlMenu {...menus} name="volume" label={volume ? "音量 " + volume + "%，点击静音" : "已静音，点击恢复音量"}
            trigger={<IconGlyph name={volume ? "speaker" : "mute"} size={iconSize} />} hover onExpandedClick={() => changeVolume(volume ? 0 : lastVolume.current)}>
            <output>{volume}%</output><small>100%</small>
            <input type="range" className={styles.volume} aria-label="音量" min={0} max={100} value={volume} onChange={e => changeVolume(e.currentTarget.valueAsNumber)} /><small>0%</small>
          </ControlMenu>
          <ControlMenu {...menus} name="settings" label="播放设置" trigger={<IconGlyph name="settings" size={iconSize} />}>
            <label><input type="checkbox" checked={allowNext} disabled={!p.onNext} onChange={e => { setAllowNext(e.target.checked); p.onAutoNextChange?.(e.target.checked); }} /> 自动连播</label>
            {!!p.captions?.length && <label>字幕 <select value={captions} onChange={e => setCaptions(e.target.value)}>
              <option value="">关闭</option>{p.captions.map(track => <option key={track.src} value={track.lang}>{track.label}</option>)}</select></label>}
            {p.showDanmaku !== false && <label>弹幕透明度 {visibleOpacity}%<input aria-label="弹幕透明度" type="range" min={0} max={100} value={visibleOpacity} onChange={e => setOpacity({ initial: initialOpacity, value: e.target.valueAsNumber })} /></label>}
          </ControlMenu>
          <button type="button" aria-label={full ? "退出全屏" : "全屏观看"} aria-pressed={full} onClick={() => void toggleFullscreen()}><IconGlyph name="fullscreen" size={iconSize} /></button>
        </div>
      </div>
    </div>
    {p.showDanmaku !== false && <VideoDanmaku key={mediaId} video={video} portalTarget={overlay} comments={p.comments ?? emptyComments}
      onSend={p.onSend} onPictureClick={togglePlayback} rulesApi={p.blockedWordsApi} opacity={visibleOpacity} fontSize={clampFinite(p.danmakuFontSize, 12, 32, 14)} />}
  </section>;
}
