import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { MobileOutlined, ReloadOutlined, ArrowLeftOutlined } from "@ant-design/icons";
import { PortraitActions } from "./PortraitActions";
import { ControlMenu } from "./ControlMenu";
import type { PlayerMenu } from "./ControlMenu";
import { VideoTimeline } from "./VideoTimeline";
import { VideoDanmaku } from "./VideoDanmaku";
import { VideoCaptions } from "./VideoCaptions";
import { defaultCaptionTargets } from "./types";
import { useVideoSource } from "./useVideoSource";
import { DanmakuAreaPicker, normalizeArea } from "./DanmakuAreaPicker";
import type { DanmakuArea, VideoPlayerProps } from "./types";
import styles from "./VideoPlayer.module.css";

const defaultRates = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5];
const emptyComments: NonNullable<VideoPlayerProps["comments"]> = [];

export function VideoPlayer(p: VideoPlayerProps) {
  let source = p.source;
  // 后端可能尚未生成某些清晰度。排除空地址，并让默认档位仍指向原来的片源。
  if (source.kind === "file" && source.variants.some(variant => !variant.src.trim())) {
    const preferred = source.variants[source.defaultIndex ?? 0];
    const variants = source.variants.filter(variant => variant.src.trim());
    source = { ...source, variants, defaultIndex: Math.max(0, variants.indexOf(preferred)) };
  }
  if (source.kind === "file" ? !source.variants.length : !source.src.trim()) {
    return <div role="status" className={styles.empty} style={{ borderRadius: clampFinite(p.borderRadius, 0, 60, 12) }}>
      {p.emptyText?.trim() || "暂无可播放的视频"}
    </div>;
  }
  return <ActiveVideoPlayer {...p} source={source} />;
}

function ActiveVideoPlayer(p: VideoPlayerProps) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<PlayerMenu>(null);
  const [playing, setPlaying] = useState(false);
  const [localArea, setLocalArea] = useState<DanmakuArea>(() => normalizeArea(p.defaultDanmakuArea));
  const area = useMemo(() => normalizeArea(p.danmakuArea ?? localArea), [p.danmakuArea, localArea]);
  function chooseArea(next: DanmakuArea) {
    if (p.danmakuArea === undefined) setLocalArea(next);
    p.onDanmakuAreaChange?.(next);
  }
  const [notice, setNotice] = useState("");
  const [wide, setWide] = useState(false);
  const [nativeFull, setNativeFull] = useState(false);
  const [captions, setCaptions] = useState("");
  const captionSource = p.captionTranslationMode === "browser"
    ? p.captions?.find(track => track.origin !== "machine-translated") ?? p.captions?.[0] : undefined;
  const captionTargets = p.captionTranslationTargets ?? defaultCaptionTargets;
  const speechMode = p.captionTranslationMode === "speech";
  const showCaptions = speechMode || !!p.captions?.length;
  const mediaUrl = p.source.kind === "hls" ? p.source.src : p.source.variants[0]?.src;
  const endpoint = p.transcriptionEndpoint?.trim();
  const mockSpeech = speechMode && (p.transcriptionMode ?? (endpoint ? "http" : "mock")) === "mock";
  const speechEndpoint = speechMode && !mockSpeech ? endpoint || "/api/video/transcribe" : undefined;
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
  const playButtonSize = clampFinite(p.playButtonSize, 32, 128, 46 * scale);
  const mediaId = p.videoId ?? (p.source.kind === "hls" ? p.source.src : JSON.stringify(p.source.variants.map(v => v.src)));
  const [continueFrom, setContinueFrom] = useState<string | null>(null);
  const source = useVideoSource(video, p.source, { autoPlay: !!p.autoPlay || (continueFrom !== null && continueFrom !== mediaId), speed, videoId: p.videoId });
  const full = wide || nativeFull;
  type Direction = "portrait" | "landscape";
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const verticalFile = dimensions.height > dimensions.width;
  const [mobileSession, setMobileSession] = useState(false);
  const [directionChoice, setDirectionChoice] = useState<{ key: string; value: Direction } | null>(null);
  const [chooser, setChooser] = useState(false);
  const [remembered, setRemembered] = useState(new Map<string, Direction>());
  const directionKey = JSON.stringify([mediaId, mediaUrl]);
  const defaultDirection = p.fullscreenDirection ?? "auto";
  const savedDirection = p.rememberDirection !== false ? remembered.get(directionKey) : undefined;
  const selectedDirection = p.allowDirectionChange === false ? undefined :
    directionChoice?.key === directionKey ? directionChoice.value : savedDirection;
  const direction = selectedDirection ?? (defaultDirection === "auto" ? (verticalFile ? "portrait" : "landscape") : defaultDirection);
  const portrait = full && direction === "portrait" && (mobileSession || defaultDirection === "portrait");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const blockClickUntil = useRef(0);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  function hint(text: string) {
    setToast(text); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1600);
  }
  function chooseDirection(value: Direction) {
    setDirectionChoice({ key: directionKey, value });
    setChooser(false);
    if (p.rememberDirection !== false) setRemembered(previous => new Map(previous).set(directionKey, value));
  }

  useEffect(() => {
    const frame = stage.current;
    if (!video || !frame) return;
    function updatePictureRatio() {
      const { videoWidth, videoHeight } = video!;
      if (videoWidth && videoHeight) setDimensions(previous => previous.width === videoWidth && previous.height === videoHeight
        ? previous : { width: videoWidth, height: videoHeight });
      if (videoWidth && videoHeight) frame!.style.setProperty("--vp-picture-ratio", String(videoWidth / videoHeight));
      else frame!.style.removeProperty("--vp-picture-ratio");
    }
    updatePictureRatio();
    const events = ["loadedmetadata", "resize", "emptied"];
    events.forEach(event => video.addEventListener(event, updatePictureRatio));
    return () => events.forEach(event => video.removeEventListener(event, updatePictureRatio));
  }, [video]);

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
    const listener = () => setNativeFull(!!stage.current && document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", listener);
    return () => document.removeEventListener("fullscreenchange", listener);
  }, []);
  useEffect(() => {
    if (!nativeFull || !matchMedia("(pointer: coarse)").matches) return;
    const orientation = screen.orientation as (ScreenOrientation & {
      lock?: (direction: Direction) => Promise<void>;
    }) | undefined;
    if (!orientation?.lock) return;
    // 若系统拒绝锁定，竖屏视口仍由 CSS 提供横向播放界面。
    let requested = true;
    void orientation.lock(direction).catch(() => { requested = false; });
    return () => {
      if (requested) orientation.unlock();
    };
  }, [nativeFull, direction]);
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
    const touch = matchMedia("(pointer: coarse)").matches;
    setMobileSession(touch);
    setDirectionChoice(null);
    setChooser(!savedDirection && touch && !!video && video.videoHeight > video.videoWidth && p.allowDirectionChange !== false && defaultDirection === "auto");
    try { await stage.current!.requestFullscreen({ navigationUI: "hide" }); }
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
    setContinueFrom(mediaId); p.onNext?.(true);
  }
  function closeSelection() {
    setActive(null);
    stage.current?.focus({ preventScroll: true });
  }
  const variables = {
    "--vp-button-bg": p.buttonBackground ?? "#29444e", "--vp-button-color": p.buttonColor ?? "#fff2db",
    "--vp-accent": p.accentColor ?? "#72d6f2", "--vp-radius": clampFinite(p.borderRadius, 0, 60, 12) + "px",
    "--vp-tool-size": 34 * scale + "px", "--vp-play-size": playButtonSize + "px",
    "--vp-text-size": 14 * scale + "px", "--vp-x": clampFinite(p.playButtonX, 0, 100, 50) + "%",
    "--vp-y": clampFinite(p.playButtonY, 0, 100, 50) + "%",
  } as CSSProperties;
  const iconSize = Math.round(17 * scale);
  const menus = { active, setActive };
  const qualityLabel = source.qualities.find(item => item.id === source.quality)?.label ?? "画质";
  const failure = source.error || notice;
  return <section className={styles.player} style={variables} aria-label={p.title || "视频播放器"}>
    <div className={styles.stage} ref={stage} data-wide={wide || undefined} data-portrait={portrait || undefined} data-direction={p.menuDirection ?? "up"}
      tabIndex={0} aria-keyshortcuts="Space" role="group" aria-label="视频画面，空格播放或暂停"
      onKeyDown={e => {
        if (chooser && e.key === "Escape") { e.stopPropagation(); setChooser(false); return; }
        if (e.target !== e.currentTarget || e.code !== "Space" || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault(); if (!e.repeat) togglePlayback();
      }}>
      <div className={styles.surface}
        onPointerDown={e => {
          if (!portrait || p.swipeEpisodes === false || !e.isPrimary || e.button !== 0 ||
              !(e.target instanceof Element) || !e.target.closest("video,[data-swipe-play]")) return;
          gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          (e.target.closest("video,[data-swipe-play]") as Element).setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => { gesture.current = null; }}
        onPointerUp={e => {
          const start = gesture.current; gesture.current = null;
          if (!start || start.id !== e.pointerId || !portrait) return;
          const dy = e.clientY - start.y;
          if (Math.abs(dy) < 48 || Math.abs(dy) < Math.abs(e.clientX - start.x) * 1.4) return;
          blockClickUntil.current = performance.now() + 400;
          const move = dy > 0 ? p.onNext : p.onPrevious;
          if (move) { setContinueFrom(playing ? mediaId : null); move(playing); }
          else hint(dy > 0 ? p.nextUnavailableMessage ?? "当前为最后一集" : p.previousUnavailableMessage ?? "当前为第一集");
        }}
        onClickCapture={e => { if (e.detail && performance.now() < blockClickUntil.current && e.target instanceof Element && e.target.closest("video,[data-swipe-play]")) e.stopPropagation(); }}>
      <video ref={setVideo} className={styles.video} playsInline preload="metadata" poster={p.poster} crossOrigin={p.crossOrigin}
        aria-label={p.title || "视频"} onClick={togglePlayback}
        onPlay={() => { setPlaying(true); setNotice(""); setContinueFrom(null); }}
        onPause={() => setPlaying(false)} onEmptied={() => setPlaying(false)}
        onRateChange={e => setActualRate(e.currentTarget.playbackRate)}
        onEnded={() => { setPlaying(false); p.onEnded?.(); if (allowNext && p.onNext) next(); }}
        onVolumeChange={e => setVolume(e.currentTarget.muted ? 0 : Math.round(e.currentTarget.volume * 100))}>
      </video>
      <div className={styles.overlay} ref={setOverlay} />
      {(!playing || portrait) && !failure && <>
        {!portrait && p.showTitleWhenPaused !== false && p.title && <div className={styles.title}>{p.title}</div>}
        <button type="button" className={styles.playButton} data-swipe-play="" data-position={portrait ? "center" : p.playButtonPosition ?? "default"}
          aria-label={playing ? "暂停视频" : "播放视频"} onClick={togglePlayback}><MediaIcon name={playing ? "pause" : "play"} size={Math.round(playButtonSize * 24 / 46)} /></button>
      </>}
      {failure && <div className={styles.failure} role="alert"><span>{failure}</span>
        <button type="button" onClick={() => { setNotice(""); source.retry(); }}>重新加载</button></div>}
      {full && (mobileSession || defaultDirection === "portrait") && <div className={styles.portraitHead}>
        {portrait && <><button type="button" aria-label="退出全屏" onClick={() => void toggleFullscreen()}><ArrowLeftOutlined/></button><strong>{p.title}</strong>
          <label><span className={styles.speedText}>{actualRate}×</span><select aria-label="播放倍速" value={speed} onChange={e => setChoice({initialRate, value:Number(e.target.value)})}>{rates.map(r => <option key={r} value={r}>{r}×</option>)}</select></label></>}
        {p.allowDirectionChange !== false && <button type="button" aria-label="选择全屏方向" aria-expanded={chooser} onClick={() => setChooser(v => !v)}><MobileOutlined rotate={portrait ? 0 : 90}/></button>}
      </div>}
      <PortraitActions visible={portrait && p.showPortraitActions !== false} mediaId={mediaId} title={p.title ?? "视频"} data={p.portraitSocial} onError={hint}/>
      {full && chooser && p.allowDirectionChange !== false && <div className={styles.sheetMask} onClick={() => setChooser(false)}>
        <section role="dialog" aria-label="全屏方向" className={styles.sheet} onClick={e => e.stopPropagation()}><strong>全屏方向</strong>
          {dimensions.width > 0 && <small>{dimensions.width} × {dimensions.height} · {verticalFile ? "竖屏视频" : "横屏视频"}</small>}
          {(["portrait","landscape"] as const).map(d => <button key={d} type="button" autoFocus={d === direction} aria-pressed={direction === d} onClick={() => chooseDirection(d)}><MobileOutlined rotate={d === "portrait" ? 0 : 90}/> {d === "portrait" ? "竖屏全屏" : "横屏全屏"}</button>)}</section></div>}
      {portrait && toast && <div className={styles.portraitToast} role="status">{toast}</div>}
      <div className={styles.controls} ref={controls}>
        <VideoTimeline video={video} splitTime={portrait} icon={p.progressThumbIcon} iconSize={clampFinite(p.progressThumbSize, 12, 48, 24)} />
        <div className={styles.transport}>
          <button type="button" aria-label={playing ? "暂停" : "播放"} onClick={togglePlayback}><MediaIcon name={playing ? "pause" : "play"} size={iconSize} /></button>
          {p.onNext && <button type="button" aria-label="下一集" onClick={next}><MediaIcon name="skip-forward" size={iconSize} /></button>}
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
            trigger={<MediaIcon name={volume ? "speaker" : "mute"} size={iconSize} />} hover onExpandedClick={() => changeVolume(volume ? 0 : lastVolume.current)}>
            <output>{volume}%</output><small>100%</small>
            <input type="range" className={styles.volume} aria-label="音量" min={0} max={100} value={volume} onChange={e => changeVolume(e.currentTarget.valueAsNumber)} /><small>0%</small>
          </ControlMenu>
          <ControlMenu {...menus} name="settings" keepMounted={showCaptions} label={portrait && showCaptions ? "字幕与播放设置" : "播放设置"} trigger={portrait ? (showCaptions ? "字幕" : "设置") : <MediaIcon name="settings" size={iconSize} />}>
            <label><input type="checkbox" checked={allowNext} disabled={!p.onNext} onChange={e => { setAllowNext(e.target.checked); p.onAutoNextChange?.(e.target.checked); }} /> 自动连播</label>
            <div className={styles.compactVolume}>
              <label>音量 {volume}%<input aria-label="音量" type="range" min={0} max={100} value={volume} onChange={e => changeVolume(e.currentTarget.valueAsNumber)} /></label>
              <button type="button" onClick={() => changeVolume(volume ? 0 : lastVolume.current)}>{volume ? "静音" : "恢复音量"}</button>
            </div>
            <label className={styles.compactQuality}>清晰度
              <select aria-label="清晰度" value={source.quality} disabled={source.qualities.length < 2}
                onChange={e => source.selectQuality(e.target.value)}>
                {source.qualities.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            {showCaptions && <VideoCaptions key={JSON.stringify([mediaId, captionSource?.src, captionSource?.lang, captionTargets, speechEndpoint, speechMode && mediaUrl])}
              expanded={portrait} video={video} tracks={p.captions ?? []} source={captionSource} targets={captionTargets}
              mockSpeech={mockSpeech} timeoutMs={p.captionTimeoutMs} speechEndpoint={speechEndpoint} mediaId={mediaId} mediaUrl={mediaUrl}
              badge={p.captionTranslationBadge?.trim() || "AI"} preferred={captions} onSelect={setCaptions} />}
            {p.showDanmaku !== false && <label>弹幕透明度 {visibleOpacity}%<input aria-label="弹幕透明度" type="range" min={0} max={100} value={visibleOpacity} onChange={e => setOpacity({ initial: initialOpacity, value: e.target.valueAsNumber })} /></label>}
            {full && p.showDanmaku !== false && <DanmakuAreaPicker area={area} onChange={chooseArea}/>}
          </ControlMenu>
          <button type="button" aria-label={full ? "退出全屏" : "全屏观看"} aria-pressed={full} onClick={() => void toggleFullscreen()}><MediaIcon name="fullscreen" size={iconSize} /></button>
        </div>
        {portrait && <button type="button" className={styles.portraitRetry} aria-label="重试加载当前视频" title="重试"
          onClick={() => { setNotice(""); source.retry(); hint("正在重新加载…"); }}><ReloadOutlined/></button>}
      </div>
      </div>
    </div>
    {p.showDanmaku !== false && <VideoDanmaku key={JSON.stringify([mediaId, !!p.onDanmakuAction])} video={video} portalTarget={overlay} fullscreen={full} comments={p.comments ?? emptyComments}
      videoId={mediaId} area={area} onAreaChange={chooseArea} allowLikes={p.allowDanmakuLikes !== false}
      allowBlocking={p.allowDanmakuBlocking !== false} onAction={p.onDanmakuAction}
      showRepeatDanmaku={p.showRepeatDanmaku !== false}
      repeatWindow={clampFinite(p.repeatDanmakuWindowSeconds, 1, 120, 10)}
      repeatThreshold={Math.round(clampFinite(p.repeatDanmakuThreshold, 2, 100, 5))}
      onSend={p.onSend} onPictureClick={togglePlayback} rulesApi={p.blockedWordsApi} opacity={visibleOpacity} fontSize={clampFinite(p.danmakuFontSize, 12, 32, 14)} />}
  </section>;
}
