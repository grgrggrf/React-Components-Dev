import { LoaderGlyph } from "../../shared/loader/LoaderGlyph";
import { loaderCatalog } from "../../shared/loader/loaderCatalog";
import { ResponsiveSkeleton } from "../ResponsiveSkeleton";
import type { SkeletonRow } from "../ResponsiveSkeleton";
import type { EpisodeLoadingIndicator } from "./types";
import styles from "./EpisodeDirectory.module.css";

export type EpisodeLoadingStage = "page" | "initial" | "append" | "prepend";

interface FeedbackProps {
  indicator?: EpisodeLoadingIndicator;
  stage: EpisodeLoadingStage;
  count: number;
  columns: number;
  columnWidth: number;
  height: number;
  rowHeight: number;
}

const labels = {
  page: "正在加载本页…",
  initial: "正在加载选集…",
  append: "正在加载下一批…",
  prepend: "正在加载前一批…",
};

export function EpisodeLoadingFeedback({
  indicator,
  stage,
  count,
  columns,
  columnWidth,
  height,
  rowHeight,
}: FeedbackProps) {
  const kind = indicator?.kind ?? "icon-text";
  const text = indicator?.text?.trim() || labels[stage];
  if (kind === "skeleton") {
    const atEdge = stage === "append" || stage === "prepend";
    const preferred = indicator?.skeletonRows ?? (atEdge ? 1 : 3);
    const rows = Number.isFinite(preferred) ? Math.max(1, Math.floor(preferred)) : 1;
    const visibleRows = Math.max(
      1,
      Math.min(rows, Math.ceil(height / rowHeight), Math.ceil(count / columns)),
    );
    const layout: SkeletonRow[] = Array.from({ length: visibleRows }, (_, r) => ({
      blocks: Array.from({ length: Math.min(columns, count - r * columns) }, () => ({
        shape: "rounded",
        width: Math.max(1, Math.floor(columnWidth)),
        height: rowHeight - 6,
        radius: 8,
      })),
    }));
    return (
      <ResponsiveSkeleton
        variant="custom"
        layout={layout}
        gap={6}
        rowGap={6}
        label={text}
        style={{ maxHeight: height, overflow: "hidden" }}
      />
    );
  }
  if (kind === "text")
    return (
      <div className={styles.loadingFeedback} role="status">
        {text}
      </div>
    );
  const size = indicator?.iconSize;
  const iconSize = typeof size === "number" && Number.isFinite(size) && size > 0 ? size : 28;
  const icon = indicator?.icon;
  if (icon != null && typeof icon !== "boolean" && icon !== "") {
    return (
      <div className={styles.loadingFeedback} role="status" aria-atomic="true">
        <span className={styles.customLoader}>
          <span
            className={styles.customIcon}
            aria-hidden="true"
            style={{ width: iconSize, height: iconSize, fontSize: iconSize, color: indicator?.iconColor }}
          >
            {icon}
          </span>
          <span className={kind === "icon" ? styles.srOnly : undefined}>{text}</span>
        </span>
      </div>
    );
  }
  const shape = indicator?.shape ?? "thin-ring";
  const visualStyle = loaderCatalog.find((item) => item.value === shape)?.style ?? "business";
  return (
    <div className={styles.loadingFeedback}>
      <LoaderGlyph
        className={styles.inlineLoader}
        status="loading"
        display="inline"
        visualStyle={visualStyle}
        shape={shape}
        size={iconSize}
        color={
          indicator?.iconColor ?? (visualStyle === "business" ? "var(--app-primary, #087991)" : undefined)
        }
        label={text}
        showLabel={kind === "icon-text"}
      />
    </div>
  );
}
