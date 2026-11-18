import { Skeleton } from "antd";
import type { CSSProperties } from "react";
import type { ResponsiveSkeletonProps, SkeletonBlock, SkeletonRow, SkeletonWidth } from "./ResponsiveSkeleton.types";
import styles from "./ResponsiveSkeleton.module.css";

function validNumber(value: number | undefined, fallback: number, minimum = 0) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(minimum, value) : fallback;
}

function validWidth(value: SkeletonWidth | undefined): SkeletonWidth {
  if (typeof value === "number") return validNumber(value, 100, 1);
  if (value === undefined || value === "auto") return "auto";
  const percent = Number(value.slice(0, -1));
  return value.endsWith("%") && Number.isFinite(percent) ? `${Math.max(1, Math.min(100, percent))}%` : "auto";
}

/** 只呈现加载占位，业务请求和 loading 由调用方管理。 */
export function ResponsiveSkeleton({
  variant = "article", loading = true, active = true, round = true,
  rows = 3, count = 3, lastLineWidth = "65%", layout,
  gap = 12, rowGap = 16, label = "正在加载内容", children, className = "", style,
}: ResponsiveSkeletonProps) {
  const lineCount = Math.floor(validNumber(rows, 3));
  const itemCount = Math.floor(validNumber(count, 3));
  const radius = round ? 6 : 0;
  const paragraph: SkeletonBlock = { shape: "paragraph", lines: lineCount, lastLineWidth, height: 12, radius };
  const title: SkeletonBlock = { shape: "rounded", width: "45%", height: 20, radius };
  let contentRows: SkeletonRow[];
  switch (variant) {
    case "custom":
      contentRows = layout ?? [{ blocks: [paragraph] }];
      break;
    case "list":
      contentRows = Array.from({ length: itemCount }, (): SkeletonRow => ({ blocks: [{ shape: "circle", width: 42 }, paragraph] }));
      break;
    case "table":
      contentRows = Array.from({ length: lineCount + 1 }, (): SkeletonRow => ({ blocks: [
        { ...title, width: lastLineWidth, height: 12 },
        { ...title, width: "auto", height: 12 },
        { ...title, width: "auto", height: 12 },
      ] }));
      break;
    case "card":
      contentRows = [{ blocks: [{ shape: "image", width: "100%", height: 130, radius: 8 }] }, { blocks: [title] }, { blocks: [paragraph] }];
      break;
    default:
      contentRows = [{ blocks: [{ shape: "circle", width: 42 }, { ...paragraph, lines: 2, width: "35%" }] }, { blocks: [title] }, { blocks: [paragraph] }];
  }

  function renderBlock(block: SkeletonBlock, index: number) {
    const circle = block.shape === "circle";
    const width = validWidth(block.width ?? (circle ? 48 : "auto"));
    const height = validNumber(block.height, block.shape === "image" ? 130 : 12, 1);
    const blockRadius = circle || block.shape === "ellipse" ? "50%" : block.shape === "rect" ? 0 : validNumber(block.radius, radius);
    const blockStyle: CSSProperties = width === "auto"
      ? { flex: "1 1 0%", minWidth: "min(24px, 100%)" }
      : { width, flex: "0 0 auto" };
    const lines = block.shape === "paragraph" ? Math.floor(validNumber(block.lines, 3)) : 1;
    return (
      <div className={styles.block} style={blockStyle} key={index}>
        {Array.from({ length: lines }, (_, line) => (
          <Skeleton.Node
            key={line}
            active={active}
            classNames={{ root: styles.node, content: styles.surface }}
            styles={{ root: { width: block.shape === "paragraph" && line === lines - 1 ? validWidth(block.lastLineWidth ?? lastLineWidth) : "100%" } }}
            style={{ width: "100%", height: circle ? "auto" : height, aspectRatio: circle ? "1" : undefined, borderRadius: blockRadius }}
          >{null}</Skeleton.Node>
        ))}
      </div>
    );
  }

  function renderRows() {
    return contentRows.map((row, index) => <div className={styles.row} key={index}>{row.blocks.map(renderBlock)}</div>);
  }

  const variables = {
    "--skeleton-gap": `${validNumber(gap, 12)}px`,
    "--skeleton-row-gap": `${validNumber(rowGap, 16)}px`,
    ...style,
  } as CSSProperties;

  return (
    <div className={`${styles.root} ${className}`} style={variables} aria-busy={loading}>
      {loading ? <>
        <span className={styles.srOnly} role="status">{label}</span>
        <div aria-hidden="true" className={variant === "card" ? styles.cards : styles.rows}>
          {variant === "card" ? Array.from({ length: itemCount }, (_, index) => <div key={index} className={styles.rows}>{renderRows()}</div>) : renderRows()}
        </div>
      </> : children}
    </div>
  );
}
