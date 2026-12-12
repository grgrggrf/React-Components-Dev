import { useState } from "react";
import { AppstoreOutlined, BookOutlined, DeleteOutlined, FileTextOutlined, PictureOutlined, PlaySquareOutlined, ReadOutlined } from "@ant-design/icons";
import { sitePath } from "./dates";
import { formatDuration } from "../../utils/formatDuration/formatDuration";
import { knownVideoDuration } from "./videoDuration";
import type { HistoryEntry } from "./types";
import styles from "./BrowsingHistory.module.css";

export const pageLabels = { article: "文章", video: "视频", image: "图片站", comic: "漫画", doc: "文档", page: "网页" } as const;
const icons = { article: ReadOutlined, video: PlaySquareOutlined, image: PictureOutlined, comic: BookOutlined, doc: FileTextOutlined, page: AppstoreOutlined };
const timeFormat = new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function HistoryCard({ entry, autoCover, busy, onRemove, onOpen }: {
  entry: HistoryEntry;
  autoCover: boolean;
  busy: boolean;
  onRemove: () => void;
  onOpen?: (entry: HistoryEntry) => void;
}) {
  const [failedCover, setFailedCover] = useState<string>();
  const type = entry.type ?? "page";
  const Icon = icons[type] ?? AppstoreOutlined;
  const media = type === "video" || type === "image" || type === "comic";
  const showCover = autoCover && media && entry.cover && failedCover !== entry.cover;
  const progress = type === "video" && Number.isFinite(entry.progress)
    ? Math.round(Math.min(100, Math.max(0, entry.progress!))) : undefined;
  const path = sitePath(entry.href);
  return <article className={styles.card} data-media={Boolean(showCover)}>
    <a className={styles.link} href={path} aria-disabled={!path || undefined} onClick={event => {
      if (!path || !onOpen || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onOpen(entry);
    }}>
      {showCover ? <span className={styles.cover} data-kind={type}>
        <img src={entry.cover} alt="" loading="lazy" onError={() => setFailedCover(entry.cover)} />
        {progress !== undefined && <><span className={styles.badge}>{progress === 100 ? "已看完" : `已看 ${progress}%`}</span>
          <span className={styles.track} aria-hidden="true"><i style={{ width: `${progress}%` }} /></span></>}
      </span> : <span className={styles.glyph} aria-hidden="true"><Icon /></span>}
      <span className={styles.body}>
        <strong>{entry.title}</strong>
        <span className={styles.meta}><span>{pageLabels[type] ?? "网页"}</span>{entry.source && <span>{entry.source}</span>}
          {type === "video" && knownVideoDuration(entry.durationSeconds) &&
            <span>片长 {formatDuration(entry.durationSeconds, { format: entry.durationSeconds >= 3600 ? "mm:ss" : "auto" })}</span>}
        </span>
        {entry.description && <span className={styles.description}>{entry.description}</span>}
        <span className={styles.path} title={entry.href}>{entry.href}</span>
        <time dateTime={new Date(entry.visitedAt).toISOString()}>{timeFormat.format(entry.visitedAt)}</time>
      </span>
    </a>
    <button type="button" className={styles.remove} disabled={busy} onClick={onRemove} aria-label={`删除「${entry.title}」这条浏览记录`}><DeleteOutlined /></button>
  </article>;
}
