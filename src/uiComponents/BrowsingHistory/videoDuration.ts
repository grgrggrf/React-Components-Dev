import type { VideoDurationRange } from "./types";

export const videoDurations = {
  under5: { label: "不足 5 分钟", min: 0, max: 300 },
  "5to30": { label: "5 至不足 30 分钟", min: 300, max: 1800 },
  "30to60": { label: "30 至不足 60 分钟", min: 1800, max: 3600 },
  "60plus": { label: "60 分钟及以上", min: 3600, max: Infinity },
} satisfies Record<VideoDurationRange, { label: string; min: number; max: number }>;

export function knownVideoDuration(seconds: unknown): seconds is number {
  return typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0;
}
