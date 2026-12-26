import type { VideoFeedbackKind, VideoPlaybackFailure } from "./types";

export interface VideoStatus {
  kind: VideoFeedbackKind;
  from?: number;
  target?: number;
  message?: string;
  timeoutMs?: number;
}

export interface PlaybackPoint {
  time: number;
  playing: boolean;
  from?: number;
}

export function failureKind(code?: number | string): VideoPlaybackFailure {
  if (code === "offline" || (globalThis.navigator?.onLine === false && code === "network")) return "offline";
  if (code === "timeout" || code === 408 || code === 504) return "timeout";
  if (typeof code === "number" && code >= 500) return "server";
  if (code === "network" || code === "lost") return "network";
  // 单个请求的 404、解码或格式错误均不能证明整集已下架或文件已损坏。
  return "unknown";
}

export function watchPlayback(
  media: HTMLVideoElement,
  timing: () => { delayMs: number; timeoutMs: number; metadataTimeoutMs: number },
  publish: (status?: VideoStatus) => void,
  initial?: PlaybackPoint,
) {
  let lastGood = 0;
  let pending: PlaybackPoint | undefined;
  let failed = false;
  let expired = false;
  let disposed = false;
  let hasMetadata = false;
  let visible = false;
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let expiry: ReturnType<typeof setTimeout> | undefined;
  let deadline = 0;
  let wasPlaying = false;
  let playAttempt = 0;
  let initialPlaying = initial?.playing ?? false;

  function clearTimers() {
    clearTimeout(showTimer);
    clearTimeout(expiry);
  }
  function hide() {
    clearTimers();
    if (visible) publish();
    visible = false;
  }
  function position(): PlaybackPoint {
    if (!hasMetadata && initial) return { ...initial, playing: initialPlaying };
    return pending ?? {
      time: media.seeking || !Number.isFinite(media.currentTime) ? lastGood : media.currentTime,
      playing: wasPlaying || (!media.paused && !media.ended),
    };
  }
  function status(kind: VideoFeedbackKind, message?: string): VideoStatus {
    const point = pending ?? (!hasMetadata ? initial : undefined);
    return { kind, message, from: point?.from, target: point?.time, timeoutMs: deadline };
  }
  function fail(kind: VideoPlaybackFailure, message?: string, bufferExpired = false) {
    if (disposed) return;
    // 计时到期后若媒体又发出致命错误，仍保留原提示，但不能再复用失效的解码器。
    expired = bufferExpired;
    if (failed) return;
    clearTimers();
    playAttempt++;
    pending = position();
    failed = true;
    visible = true;
    media.pause();
    publish(status(kind, message));
  }
  function schedule(metadata: boolean) {
    clearTimers();
    const options = timing();
    deadline = metadata ? options.metadataTimeoutMs : options.timeoutMs;
    const show = () => {
      if (disposed || failed) return;
      visible = true;
      publish(status("loading"));
    };
    if (visible || options.delayMs === 0) show();
    else if (options.delayMs < deadline) showTimer = setTimeout(show, options.delayMs);
    // 元数据由 useRequest 负责计时，避免双重超时。
    if (!metadata) {
      expiry = setTimeout(() => fail(globalThis.navigator?.onLine === false ? "offline" : "timeout", undefined, true), deadline);
    }
  }
  function begin(target: number, from?: number, play?: boolean) {
    if (disposed) return;
    failed = false;
    expired = false;
    pending = { time: target, from, playing: play ?? !media.paused };
    schedule(false);
  }
  function requestPlay(automatic = false) {
    if (disposed || failed) return;
    const attempt = ++playAttempt;
    void media.play().catch((error: unknown) => {
      if (disposed || failed || attempt !== playAttempt || media.error) return;
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (automatic && error instanceof DOMException && error.name === "NotAllowedError") {
        // 自动播放受限时仍显示目标帧，保留手动播放入口。
        pause();
        return;
      }
      fail("unknown", "未能开始播放，请检查片源后重试。");
    });
  }
  function seek(target: number, resume?: PlaybackPoint) {
    if (!Number.isFinite(target) || !hasMetadata || disposed) return;
    const previous = position();
    const from = resume ? resume.from : previous.from ?? previous.time;
    const play = resume?.playing ?? previous.playing;
    begin(target, from === target ? undefined : from, play);
    try {
      media.currentTime = target;
      if (play && media.paused && !resume) requestPlay();
      if (!media.seeking) ready();
    } catch {
      fail("unknown", "无法跳转至该位置，请重新加载。");
    }
  }
  function seeking() {
    if (!hasMetadata || failed || !media.seeking) return;
    const target = media.currentTime;
    // 同一次跳转还会依次发出 seeking、waiting、stalled，不能重复启动计时。
    if (pending && Math.abs(target - pending.time) < 0.05) return;
    begin(target, pending?.from ?? lastGood, pending?.playing);
  }
  function waiting() {
    if (!hasMetadata || failed || pending || media.paused || media.ended || media.readyState >= 3) return;
    if (media.seeking) { seeking(); return; }
    begin(media.currentTime);
  }
  function ready() {
    if (failed || !hasMetadata || media.seeking) return;
    // 暂停时能显示目标帧即可。播放中需要有后续帧，防止 seeked 过早结束缓冲。
    if (!media.ended && media.readyState < (media.paused ? 2 : 3)) return;
    if (Number.isFinite(media.currentTime)) lastGood = media.currentTime;
    if (pending) {
      pending = undefined;
      hide();
    }
  }
  function play() {
    if (failed) { media.pause(); return; }
    wasPlaying = true;
    if (!hasMetadata) initialPlaying = true;
    if (pending) pending.playing = true;
    else waiting();
  }
  function pause() {
    if (failed || media.error || !media.paused) return;
    wasPlaying = false;
    if (!hasMetadata) initialPlaying = false;
    if (pending) {
      pending.playing = false;
      if (pending.from === undefined && !media.seeking) { pending = undefined; hide(); }
      else ready();
    }
  }
  function ended() {
    if (failed) return;
    wasPlaying = false;
    pending = undefined;
    hide();
  }
  const events = { seeking, waiting, stalled: waiting, play, pause, ended, playing: ready,
    loadeddata: ready, seeked: ready, canplay: ready, timeupdate: ready };
  for (const [name, handler] of Object.entries(events)) media.addEventListener(name, handler);
  schedule(true);
  return {
    seek, fail, position, requestPlay,
    get failed() { return failed; },
    get canSeek() { return hasMetadata && !disposed && !media.error && (!failed || expired); },
    metadata() {
      if (failed || disposed) return;
      hasMetadata = true;
      hide();
      waiting();
    },
    dispose() {
      disposed = true;
      clearTimers();
      for (const [name, handler] of Object.entries(events)) media.removeEventListener(name, handler);
    },
  };
}
