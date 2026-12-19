import { useRequest } from "../../shared/network/context";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type Hls from "hls.js";
import type { VideoSource } from "./types";

type Quality = { id: string; label: string };
const automatic: Quality = { id: "auto", label: "自动" };

type ResumePoint = {
  video: HTMLVideoElement;
  sourceKey: string;
  time: number;
  playing: boolean;
  rate: number;
  hlsVariant?: string;
};

function applySpeed(media: HTMLVideoElement, speed: number) {
  if (!Number.isFinite(speed) || speed <= 0) return;
  try {
    media.playbackRate = speed;
    media.defaultPlaybackRate = speed;
  } catch (cause) {
    // 不同浏览器支持的倍率范围不同，保留媒体元素实际接受的速度。
    if (!(cause instanceof DOMException)) throw cause;
  }
}

function mediaErrorMessage(error: MediaError) {
  switch (error.code) {
    case 1:
      return "视频加载已中断。";
    case 2:
      return "视频加载失败，请检查网络后重试。";
    case 3:
      return "视频解码失败，请重试或切换清晰度。";
    default:
      return "无法播放该视频，请检查视频地址和格式。";
  }
}

export function useVideoSource(
  video: HTMLVideoElement | null,
  source: VideoSource,
  options: { autoPlay: boolean; speed: number; videoId?: string },
) {
  const [fileChoice, setFileChoice] = useState({ sourceKey: "", index: 0 });
  const [hlsChoices, setHlsChoices] = useState<Quality[]>([automatic]);
  const [hlsQuality, setHlsQuality] = useState(automatic.id);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const hls = useRef<Hls | null>(null);
  const run = useRequest();
  const pending = useRef<ResumePoint | null>(null);

  const kind = source.kind;
  // 调用方可以在每次渲染时重建 variants；相同地址和默认档位沿用原播放状态。
  const sourceKey = source.kind === "file"
    ? JSON.stringify(["file", options.videoId, source.defaultIndex ?? 0, ...source.variants.map((variant) => variant.src)])
    : JSON.stringify(["hls", options.videoId, source.src]);
  const defaultIndex = source.kind === "file" && source.variants[source.defaultIndex ?? 0]
    ? source.defaultIndex ?? 0
    : 0;
  const fileIndex = fileChoice.sourceKey === sourceKey ? fileChoice.index : defaultIndex;
  const url = source.kind === "file" ? source.variants[fileIndex]?.src : source.src;
  const [previous, setPrevious] = useState({ sourceKey, url, attempt });
  if (previous.sourceKey !== sourceKey || previous.url !== url || previous.attempt !== attempt) {
    setPrevious({ sourceKey, url, attempt });
    setError("");
    setHlsQuality(automatic.id);
    setHlsChoices([automatic]);
  }
  const qualities = source.kind === "file"
    ? source.variants.map((variant, index) => ({ id: String(index), label: variant.label }))
    : hlsChoices;
  const quality = source.kind === "file" ? String(fileIndex) : hlsQuality;
  const getOptions = useEffectEvent(() => options);

  useEffect(() => {
    if (!video) return;
    applySpeed(video, options.speed);
    if (pending.current?.video === video) pending.current.rate = video.playbackRate;
  }, [video, options.speed]);

  useEffect(() => {
    if (!video) return;
    let disposed = false;
    let engine: Hls | null = null;

    if (pending.current?.video !== video || pending.current.sourceKey !== sourceKey) {
      pending.current = null;
    }
    if (!url?.trim()) return;
    const media = video;
    const address = url;

    function onMetadata() {
      const resume = pending.current;
      const { speed, autoPlay } = getOptions();
      applySpeed(media, resume?.rate ?? speed);
      if (resume && resume.time > 0) {
        if (Number.isFinite(media.duration)) {
          media.currentTime = Math.min(resume.time, media.duration);
        } else if (media.seekable.length > 0) {
          const first = media.seekable.start(0);
          const last = media.seekable.end(media.seekable.length - 1);
          media.currentTime = Math.min(last, Math.max(first, resume.time));
        }
      }
      pending.current = null;
      if (resume ? resume.playing : autoPlay) {
        // 浏览器阻止自动播放时保持暂停，用户仍可点击播放。
        void media.play().catch(() => {});
      }
    }
    function onError() {
      if (media.error) setError(mediaErrorMessage(media.error));
    }
    function loadNative() {
      media.src = address;
      media.load();
    }
    function nativeHlsOrError(message: string) {
      if (media.canPlayType("application/vnd.apple.mpegurl")) loadNative();
      else setError(message);
    }
    async function loadHls() {
      try {
        const { default: HlsPlayer } = await import("hls.js");
        if (disposed) return;
        if (!HlsPlayer.isSupported()) {
          nativeHlsOrError("当前浏览器不支持 HLS 播放。");
          return;
        }
        const player = new HlsPlayer();
        engine = player;
        hls.current = player;
        function syncQuality() {
          setHlsQuality(player.autoLevelEnabled ? automatic.id : String(player.manualLevel));
        }
        function syncLevels() {
          const levels = player.levels.map((level, index, available) => {
            const bitrate = `${Math.round(level.bitrate / 1000)} kbps`;
            let label = level.height ? `${level.height}p` : level.name || bitrate;
            if (level.height && available.some((other) => other !== level && other.height === level.height)) {
              label += ` · ${bitrate}`;
            }
            return { id: String(index), label };
          });
          setHlsChoices([automatic, ...levels]);
          syncQuality();
        }
        player.on(HlsPlayer.Events.MANIFEST_PARSED, () => {
          const previousVariant = pending.current?.hlsVariant;
          if (previousVariant) {
            const index = player.levels.findIndex((level) => level.uri === previousVariant);
            if (index >= 0) player.loadLevel = index;
          }
          syncLevels();
        });
        player.on(HlsPlayer.Events.LEVELS_UPDATED, syncLevels);
        player.on(HlsPlayer.Events.LEVEL_SWITCHED, syncQuality);
        engine.on(HlsPlayer.Events.ERROR, (_, data) => {
          if (!data.fatal) return;
          setError(data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR
            ? "HLS 视频加载失败，请检查网络和视频源后重试。"
            : "HLS 视频无法播放，请重试。");
        });
        engine.loadSource(address);
        engine.attachMedia(media);
      } catch {
        if (disposed) return;
        engine?.destroy();
        engine = null;
        hls.current = null;
        nativeHlsOrError("HLS 播放模块加载失败，请重试。");
      }
    }

    media.addEventListener("loadedmetadata", onMetadata, { once: true });
    media.addEventListener("error", onError);
    const controller = new AbortController();
    void run("加载视频", signal => new Promise<void>((resolve, reject) => {
      const ready = () => { clear(); resolve(); };
      const fail = () => { clear(); reject(new Error(media.error ? mediaErrorMessage(media.error) : "视频加载失败")); };
      function clear() {
        media.removeEventListener("loadedmetadata", ready);
        media.removeEventListener("error", fail);
      }
      signal.addEventListener("abort", clear, {once:true});
      media.addEventListener("loadedmetadata", ready);
      media.addEventListener("error", fail);
      if (kind === "hls") void loadHls();
      else loadNative();
    }), {signal:controller.signal, timeoutMs:30000}).catch(error => {
      if (disposed) return;
      disposed = true;
      media.removeEventListener("loadedmetadata", onMetadata);
      media.pause();
      engine?.destroy();
      engine = null;
      hls.current = null;
      setError(previous => previous || (error instanceof Error ? error.message : "视频加载失败"));
    });
    return () => {
      disposed = true;
      controller.abort();
      media.removeEventListener("loadedmetadata", onMetadata);
      media.removeEventListener("error", onError);
      engine?.destroy();
      hls.current = null;
      media.removeAttribute("src");
      media.load();
    };
  }, [video, sourceKey, url, kind, attempt, run]);

  function rememberPosition() {
    if (!video) return;
    // 连续切换时，新文件可能还没有元数据，此时继续使用第一次切换前的位置。
    if (pending.current?.video === video && pending.current.sourceKey === sourceKey) return;
    const player = hls.current;
    pending.current = {
      video,
      sourceKey,
      time: Number.isFinite(video.currentTime) ? video.currentTime : 0,
      playing: !video.paused && !video.ended,
      rate: video.playbackRate,
      hlsVariant: player?.levels[player.manualLevel]?.uri,
    };
  }
  function selectQuality(id: string) {
    if (id === quality || !qualities.some((item) => item.id === id)) return;
    if (source.kind === "file") {
      const index = Number(id);
      if (source.variants[index].src !== url) rememberPosition();
      setFileChoice({ sourceKey, index });
    } else if (hls.current) {
      hls.current.nextLevel = id === automatic.id ? -1 : Number(id);
      setHlsQuality(id);
    }
  }
  function retry() {
    rememberPosition();
    setAttempt((previous) => previous + 1);
  }

  return { qualities, quality, selectQuality, error: url?.trim() ? error : "缺少视频播放地址。", retry };
}
