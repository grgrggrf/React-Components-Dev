import { formatDuration } from "../../utils/formatDuration/formatDuration.ts";
import type { VideoFeedbackAction, VideoFeedbackKind } from "./types";
import type { VideoStatus } from "./playback";

export const videoStatusDefaults = {
  loading: { title: "视频加载中…", description: "" },
  timeout: { title: "视频加载失败", description: "等待已超过 {seconds} 秒，请重试。" },
  offline: { title: "网络连接已中断", description: "请检查网络连接，恢复后可继续播放。" },
  network: { title: "视频加载失败", description: "无法连接视频源，请检查网络后重试。" },
  server: { title: "视频服务暂时不可用", description: "服务器暂时没有响应，请稍后重试。" },
  damaged: { title: "视频文件已损坏", description: "本集暂时无法播放，请联系作者或客服修复。" },
  missing: { title: "找不到视频文件", description: "本集的视频源已缺失，请联系作者或客服补充片源。" },
  removed: { title: "视频已下架", description: "本集已停止提供播放。" },
  empty: { title: "暂无可播放的视频", description: "本集暂未提供片源，请稍后再来。" },
  unknown: { title: "视频暂时无法播放", description: "请重试或切换清晰度，若问题持续请联系客服。" },
} satisfies Record<VideoFeedbackKind, { title: string; description: string }>;

export const videoActionDefaults = {
  retry: "重新加载", back: "返回 {from}", author: "联系作者", support: "联系客服", next: "观看下一集",
} satisfies Record<VideoFeedbackAction, string>;

export const videoFeedbackDefaults = {
  delayMs: 250, timeoutMs: 10000, metadataTimeoutMs: 30000, showTime: true, maskOpacity: 38, iconSize: 48,
};

export function videoActionColor(accent = "#72d6f2") {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16));
  return .299 * r + .587 * g + .114 * b < 145 ? "#fff" : "#0b2531";
}

export function videoTime(value: number) {
  return formatDuration(value, { format: value >= 3600 ? "HH:mm:ss" : "mm:ss" });
}

export function fillVideoText(text: string, status: VideoStatus) {
  return text.replaceAll("{from}", status.from === undefined ? "—" : videoTime(status.from))
    .replaceAll("{target}", status.target === undefined ? "—" : videoTime(status.target))
    .replaceAll("{seconds}", String((status.timeoutMs ?? videoFeedbackDefaults.timeoutMs) / 1000));
}
