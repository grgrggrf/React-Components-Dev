import type { CSSProperties } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { validStarCounts } from "./distribution";
import styles from "./Rating.module.css";

export interface RatingSummaryOptions {
  average: number;
  ratingCount: number;
  /** 依次为 1、2、3、4、5 分的人数，省略时隐藏分布。 */
  starCounts?: readonly number[];
  emptyBandText?: string;
  emptyText?: string;
  showScore?: boolean;
  showCount?: boolean;
  scoreColor?: string;
  countColor?: string;
  scoreIcon?: "star" | "heart" | "award" | "none";
  countIcon?: "users" | "user" | "speech-bubble" | "none";
  scoreSide?: "left" | "right";
  countSide?: "left" | "right";
}

export function RatingSummary({ summary, label, className, style }: {
  summary: RatingSummaryOptions; label?: string; className?: string; style?: CSSProperties;
}) {
  const { average, ratingCount, showScore = true, showCount = true, scoreIcon = "star", countIcon = "users" } = summary;
  const counts = summary.starCounts && validStarCounts(summary.starCounts, ratingCount) ? summary.starCounts : undefined;
  if (!showScore && !showCount && !counts) return null;
  const score = Number.isFinite(average) ? Math.max(0, Math.min(10, average)) : 0;
  const people = Number.isFinite(ratingCount) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(ratingCount))) : 0;
  return <div role="group" aria-label={label ?? "评分摘要"} className={`${styles.summary} ${className ?? ""}`} style={style}>
    {showScore && <div className={styles.summaryRow} data-side={summary.scoreSide} style={{ color: summary.scoreColor ?? "#ff9945" }}>
      {scoreIcon !== "none" && <IconGlyph name={scoreIcon} color="currentColor" size={17} className={scoreIcon === "star" ? styles.solidStar : undefined} />}
      {people ? <span><b>{score.toFixed(1)}</b>分</span> : <span>{summary.emptyText?.trim() || "暂无评分"}</span>}
    </div>}
    {showCount && <div className={styles.summaryRow} data-side={summary.countSide} style={{ color: summary.countColor ?? "var(--app-secondary, #59616d)" }}>
      {countIcon !== "none" && <IconGlyph name={countIcon} color="currentColor" size={14} />}
      <span>{people}人评分</span>
    </div>}
    {counts && <ol aria-label="各分档评分人数" className={styles.distribution}
      style={{ color: summary.countColor ?? "var(--app-secondary, #59616d)" }}>
      {[5, 4, 3, 2, 1].map(band => {
        const votes = counts[band - 1];
        return <li key={band}>
          <span>{band} 分</span>
          <span className={styles.track} aria-hidden="true">
            {votes > 0 && <span style={{ width: (votes / people) * 100 + "%", background: summary.scoreColor ?? "#ff9945" }} />}
          </span>
          <span>{votes ? votes + " 人" : summary.emptyBandText?.trim() || "无人评分"}</span>
        </li>;
      })}
    </ol>}
  </div>;
}
