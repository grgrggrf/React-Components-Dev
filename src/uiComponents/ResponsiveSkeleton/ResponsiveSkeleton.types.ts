import type { CSSProperties, ReactNode } from "react";

export type SkeletonVariant = "article" | "list" | "card" | "table" | "custom";
export type SkeletonShape = "rect" | "rounded" | "circle" | "ellipse" | "image" | "paragraph";
export type SkeletonWidth = number | `${number}%` | "auto";

export interface SkeletonBlock {
  shape: SkeletonShape;
  /** 数字为 px；auto 均分该行剩余空间。 */
  width?: SkeletonWidth;
  /** 段落为每一行的高度；圆形始终保持等宽等高。 */
  height?: number;
  radius?: number;
  lines?: number;
  lastLineWidth?: `${number}%`;
}

export interface SkeletonRow {
  blocks: SkeletonBlock[];
}

export interface ResponsiveSkeletonProps {
  variant?: SkeletonVariant;
  loading?: boolean;
  active?: boolean;
  round?: boolean;
  /** 预设段落行数，表格为数据行数。 */
  rows?: number;
  /** 列表项数或卡片数。 */
  count?: number;
  lastLineWidth?: `${number}%`;
  /** 自定义模式的逐行配置。显式空数组表示空布局。 */
  layout?: SkeletonRow[];
  gap?: number;
  rowGap?: number;
  label?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
