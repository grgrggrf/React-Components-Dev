import { ArrowLeftOutlined, CustomerServiceOutlined, MessageOutlined, ReloadOutlined } from "@ant-design/icons";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { fillVideoText, videoActionDefaults, videoFeedbackDefaults, videoStatusDefaults, videoTime } from "./feedback";
import type { VideoStatus } from "./playback";
import type { VideoFeedbackAction, VideoFeedbackKind, VideoPlayerProps, VideoProblem } from "./types";
import styles from "./VideoFeedback.module.css";

const symbols = {
  timeout: <><circle cx="36" cy="31" r="21" /><path d="M36 18v14l9 5M13 16l7-7M59 16l-7-7" /></>,
  offline: <path d="M12 23Q36 3 60 23M19 31Q36 16 53 31M27 39Q36 31 45 39M35.6 47h.8M13 10l45 43" />,
  network: <path d="M12 23Q36 3 60 23M19 31Q36 16 53 31M27 39Q36 31 45 39M35.6 47h.8" />,
  server: <><rect x="13" y="12" width="46" height="15" rx="4" /><rect x="13" y="34" width="46" height="15" rx="4" /><path d="M20 19H22M20 41h2M31 19h14M31 41h6" /></>,
  damaged: <path d="M34 12H17a6 6 0 0 0-6 6v25a6 6 0 0 0 6 6h11l7-10-5-5 6-9-5-4 6-9M44 12h11a6 6 0 0 1 6 6v25a6 6 0 0 1-6 6H36l7-11-5-5 7-9-5-4zM18 19h4m-4 23h4m27-23h4" />,
  missing: <path d="M21 6h19l14 14v28a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5ZM39 7v12a2 2 0 0 0 2 2h12M29 25l11 7-11 7V25Z" />,
  removed: <><rect x="10" y="12" rx="6" width="51" height="36" /><path d="M30 22l14 8-14 8zM13 53h37M13 9l46 43" /></>,
  empty: <><rect x="10" y="12" rx="5" width="52" height="37" strokeDasharray="5 5" /><path d="M31 23l12 7-12 8Z" /></>,
  unknown: <><rect x="10" y="12" rx="6" width="52" height="36" /><path d="M29 21l15 9-15 9Z" /></>,
};

function StatusIcon({ kind }: { kind: VideoFeedbackKind }) {
  if (kind === "loading") return <svg viewBox="0 0 52 52" fill="none" strokeWidth="3.5">
    <circle cx="26" cy="26" r="22" stroke="white" opacity=".25" />
    <path className={styles.arc} stroke="currentColor" strokeLinecap="round" d="M26 4 A22 22 0 0 1 43 40" />
    <path d="M22 18.75a1.25 1.25 0 0 1 1.94-1l10.17 7.1a1.4 1.4 0 0 1 0 2.3l-10.17 7.1A1.25 1.25 0 0 1 22 33.2Z" fill="white" />
  </svg>;
  const broken = kind === "damaged" || kind === "missing";
  return <svg viewBox="0 0 72 60" stroke="currentColor" fill="none" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
    {symbols[kind]}
    {!["removed", "empty", "offline"].includes(kind) && <>
      <circle cx="55" cy="45" r="11.5" fill={broken ? "#ff9b92" : "#ffb875"} stroke="none" />
      <path stroke="#1b2b33" strokeWidth="2.9" d={broken ? "M51.5 41.5l7 7m0-7-7 7" : "M55 39.8v5.5M55 50h.01"} />
    </>}
  </svg>;
}

const actionIcons = {
  retry: <ReloadOutlined />, back: <ArrowLeftOutlined />, author: <MessageOutlined />,
  support: <CustomerServiceOutlined />, next: <MediaIcon name="skip-forward" size={16} />,
};
type Props = {
  status: VideoStatus;
  options: Pick<VideoPlayerProps, "title" | "videoId" | "feedback" | "emptyText" | "onContactAuthor" | "onContactSupport" | "onNext">;
  retry?: (back?: boolean) => void;
  standalone?: boolean;
};

export function VideoFeedback({ status, options, retry, standalone }: Props) {
  const { feedback, title, videoId, onContactAuthor, onContactSupport, onNext } = options;
  const { kind, target, from } = status;
  const loading = kind === "loading";
  const broken = kind === "damaged" || kind === "missing";
  const config = feedback?.states?.[kind];
  const defaults = videoStatusDefaults[kind];
  const heading = config?.title?.trim() || (kind === "empty" && options.emptyText?.trim()) || defaults.title;
  let description: string = defaults.description;
  if (kind === "unknown") {
    if (status.message) description = status.message;
    else if (!onContactSupport) description = "请重试或切换清晰度。";
  }
  if (kind === "offline" && target !== undefined && target > 0) description = "请检查网络连接，恢复后可从 {target} 继续播放。";
  if (broken && (!onContactAuthor || !onContactSupport)) {
    const contact = onContactAuthor ? "作者" : onContactSupport ? "客服" : "";
    description = contact ? description.replace("作者或客服", contact) : "本集暂时无法播放，请稍后再来。";
  }
  if (kind === "removed" && onNext) description += "你仍可以观看其他分集。";
  if (kind === "timeout" && from !== undefined && from !== target) description = "等待已超过 {seconds} 秒。请重试，或返回上次播放的位置。";
  if (kind === "timeout" && status.message) description = status.message;
  const text = fillVideoText(config?.description ?? description, status);
  const problem: VideoProblem | undefined = loading ? undefined : { reason: kind, videoId, title, time: target };
  const actions: [VideoFeedbackAction, () => void][] = [];
  if (problem) {
    if (retry) actions.push(["retry", () => retry()]);
    if (retry && from !== undefined && from !== target) actions.push(["back", () => retry(true)]);
    if (broken && onContactAuthor) actions.push(["author", () => onContactAuthor(problem)]);
    if (standalone && onNext && !broken) actions.push(["next", () => onNext(true)]);
    if ((broken || kind === "unknown" || kind === "removed") && onContactSupport) actions.push(["support", () => onContactSupport(problem)]);
    if (broken && onNext) actions.push(["next", () => onNext(true)]);
  }
  return <div className={styles.feedback} data-video-status={kind} data-standalone={standalone || undefined}
    role={loading || kind === "empty" ? "status" : "alert"} aria-atomic="true"
    style={{ backgroundColor: standalone ? undefined : "rgba(5, 18, 30, " +
      Math.min(0.94, clampFinite(feedback?.maskOpacity, 0, 100, videoFeedbackDefaults.maskOpacity) / 100 + (loading ? 0 : 0.32)) + ")" }}>
    <div className={styles.body}>
      {standalone && title && <small>{title}</small>}
      {config?.icon !== null && <span className={styles.icon} aria-hidden="true" inert
        style={{ fontSize: clampFinite(feedback?.iconSize, 24, 96, videoFeedbackDefaults.iconSize) }}>
        {config?.icon ?? <StatusIcon kind={kind} />}
      </span>}
      <strong>{fillVideoText(heading, status)}</strong>
      {text && <span className={styles.description}>{text}</span>}
      {loading && feedback?.showTime !== false && from !== undefined && target !== undefined &&
        <span className={styles.time}>{videoTime(from)}　→　{videoTime(target)}</span>}
      {!!actions.length && <div className={styles.actions}>
        {actions.map(([key, click]) => {
          const button = feedback?.actions?.[key];
          return <button type="button" key={key} onClick={click}>
            {button?.icon !== null && <span aria-hidden="true">{button?.icon ?? actionIcons[key]}</span>}
            {fillVideoText(button?.label?.trim() || videoActionDefaults[key], status)}
          </button>;
        })}
      </div>}
    </div>
  </div>;
}
