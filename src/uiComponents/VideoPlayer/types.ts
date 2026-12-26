import type { ReactNode } from "react";

export interface VideoVariant {
  src: string;
  label: string;
  type?: string;
}
export type VideoSource =
  | { kind: "file"; variants: readonly VideoVariant[]; defaultIndex?: number; downloads?: readonly VideoVariant[] }
  | { kind: "hls"; src: string; downloads?: readonly VideoVariant[] };

export interface VideoComment {
  id: string;
  time: number;
  text: string;
  likeCount?: number;
  liked?: boolean;
  hidden?: boolean;
}
export type DanmakuZone = "top" | "middle" | "bottom";
export type DanmakuArea = "full" | { zones: readonly DanmakuZone[] } | { start: number; end: number };
export interface DanmakuAction {
  videoId: string;
  comment: VideoComment;
  action: "like" | "hide";
  enabled: boolean;
}
export interface BlockedWord { id: string; text: string }
export interface BlockedWordsApi {
  list(): Promise<readonly BlockedWord[]>;
  add(text: string): Promise<BlockedWord>;
  remove(id: string): Promise<void>;
}
export interface VideoCaption {
  src: string;
  label: string;
  lang: string;
  origin?: "human" | "machine-translated" | "machine-transcribed";
}
export interface CaptionLanguage { lang: string; label: string }
export const defaultCaptionTargets: readonly CaptionLanguage[] = [
  { lang: "en", label: "English" }, { lang: "zh", label: "中文" },
  { lang: "ja", label: "日本語" }, { lang: "ko", label: "한국어" },
];

export interface VideoPlayerProps {
  fullscreenDirection?: "auto" | "portrait" | "landscape";
  allowDirectionChange?: boolean;
  rememberDirection?: boolean;
  swipeEpisodes?: boolean;
  showPortraitActions?: boolean;
  onPrevious?: (playing: boolean) => void;
  nextUnavailableMessage?: string;
  previousUnavailableMessage?: string;
  portraitSocial?: {
    favoriteCount?: number; likeCount?: number; favorite?: boolean; liked?: boolean;
    comments?: readonly { author: string; text: string }[];
    onReactionChange?: (kind: "favorite" | "liked", selected: boolean, videoId: string) => void | Promise<void>;
    shareUrl?: string;
  };
  source: VideoSource;
  /** 无片源时的占位文案。有效地址的加载失败仍可单独重试。 */
  emptyText?: string;
  /** 同一视频的多个清晰度应共享一个标识。 */
  videoId?: string;
  title?: string;
  poster?: string;
  crossOrigin?: "anonymous" | "use-credentials";
  captions?: readonly VideoCaption[];
  /** browser 翻译已有字幕；speech 从录播音轨生成字幕后可继续翻译。 */
  captionTranslationMode?: "off" | "browser" | "speech";
  /** 未配置时，有接口地址就请求接口，否则使用本地示例字幕。 */
  transcriptionMode?: "mock" | "http";
  transcriptionEndpoint?: string;
  captionTimeoutMs?: number;
  captionTranslationTargets?: readonly CaptionLanguage[];
  captionTranslationBadge?: string;
  comments?: readonly VideoComment[];
  blockedWordsApi?: BlockedWordsApi;
  /** 保存成功后显示弹幕。服务端另行分配 ID 时，返回保存后的完整弹幕。 */
  onSend?: (comment: VideoComment, videoId: string, signal?: AbortSignal) => void | Promise<VideoComment | void>;
  showDanmaku?: boolean;
  showRepeatDanmaku?: boolean;
  repeatDanmakuWindowSeconds?: number;
  repeatDanmakuThreshold?: number;
  defaultDanmakuOpacity?: number;
  danmakuFontSize?: number;
  defaultDanmakuArea?: DanmakuArea;
  danmakuArea?: DanmakuArea;
  onDanmakuAreaChange?: (area: DanmakuArea) => void;
  allowDanmakuLikes?: boolean;
  allowDanmakuBlocking?: boolean;
  onDanmakuAction?: (action: DanmakuAction) => void | Promise<void>;
  rates?: readonly number[];
  defaultRate?: number;
  defaultVolume?: number;
  menuDirection?: "up" | "down";
  buttonBackground?: string;
  buttonColor?: string;
  accentColor?: string;
  /** 播放进度滑块的装饰图标，省略时使用默认圆点。 */
  progressThumbIcon?: ReactNode;
  /** 自定义进度图标的尺寸，12–48 px，默认 24。 */
  progressThumbSize?: number;
  borderRadius?: number;
  /** 百分比，75–200，默认 125。 */
  buttonScale?: number;
  /** 待播、暂停或播放结束时显示画面标题，默认开启。 */
  showTitleWhenPaused?: boolean;
  /** 画面播放按钮直径，32–128 px。省略时跟随 buttonScale。 */
  playButtonSize?: number;
  playButtonPosition?: "default" | "center" | "custom";
  playButtonX?: number;
  playButtonY?: number;
  autoPlay?: boolean;
  autoNext?: boolean;
  onAutoNextChange?: (enabled: boolean) => void;
  onNext?: (playing?: boolean) => void;
  onEnded?: () => void;
  /** 由业务端确认的片源状态。不可用时不挂载媒体元素。 */
  availability?: "available" | VideoUnavailable;
  feedback?: VideoFeedbackOptions;
  onContactAuthor?: (problem: VideoProblem) => void;
  onContactSupport?: (problem: VideoProblem) => void;
  /** 播放器全局下载开关。关闭时保留带受限徽记的下载按钮。 */
  allowDownload?: boolean;
  /** 作者是否开放本集下载，默认开放。作者和播放器都允许时才提供下载文件。 */
  authorAllowsDownload?: boolean;
}

export type VideoUnavailable = "empty" | "damaged" | "missing" | "removed";
export type VideoPlaybackFailure = "timeout" | "offline" | "network" | "server" | "unknown";
export type VideoFeedbackKind = "loading" | VideoPlaybackFailure | VideoUnavailable;
export type VideoFeedbackAction = "retry" | "back" | "author" | "support" | "next";

export interface VideoProblem {
  reason: Exclude<VideoFeedbackKind, "loading">;
  videoId?: string;
  title?: string;
  time?: number;
}
export interface VideoFeedbackOptions {
  /** 提示防闪延迟，默认 250 毫秒。 */
  delayMs?: number;
  /** 跳转及播放中缓冲的等待上限，默认 10000 毫秒。 */
  timeoutMs?: number;
  /** 首次获取元数据的上限，默认 30000 毫秒。 */
  metadataTimeoutMs?: number;
  iconSize?: number;
  maskOpacity?: number;
  showTime?: boolean;
  states?: Partial<Record<VideoFeedbackKind, { icon?: ReactNode; title?: string; description?: string }>>;
  actions?: Partial<Record<VideoFeedbackAction, { icon?: ReactNode; label?: string }>>;
}
