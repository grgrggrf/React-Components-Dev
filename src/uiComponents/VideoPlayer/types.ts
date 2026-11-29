export interface VideoVariant {
  src: string;
  label: string;
  type?: string;
}
export type VideoSource =
  | { kind: "file"; variants: readonly VideoVariant[]; defaultIndex?: number }
  | { kind: "hls"; src: string };

export interface VideoComment { id: string; time: number; text: string }
export interface BlockedWord { id: string; text: string }
export interface BlockedWordsApi {
  list(): Promise<readonly BlockedWord[]>;
  add(text: string): Promise<BlockedWord>;
  remove(id: string): Promise<void>;
}
export interface VideoPlayerProps {
  source: VideoSource;
  /** 同一视频的多个清晰度应共享一个标识。 */
  videoId?: string;
  title?: string;
  poster?: string;
  crossOrigin?: "anonymous" | "use-credentials";
  captions?: readonly { src: string; label: string; lang: string }[];
  comments?: readonly VideoComment[];
  blockedWordsApi?: BlockedWordsApi;
  onSend?: (comment: VideoComment) => void;
  showDanmaku?: boolean;
  defaultDanmakuOpacity?: number;
  danmakuFontSize?: number;
  rates?: readonly number[];
  defaultRate?: number;
  defaultVolume?: number;
  menuDirection?: "up" | "down";
  buttonBackground?: string;
  buttonColor?: string;
  accentColor?: string;
  borderRadius?: number;
  /** 百分比，75–200，默认 125。 */
  buttonScale?: number;
  playButtonPosition?: "default" | "center" | "custom";
  playButtonX?: number;
  playButtonY?: number;
  autoPlay?: boolean;
  autoNext?: boolean;
  onAutoNextChange?: (enabled: boolean) => void;
  onNext?: () => void;
  onEnded?: () => void;
}
