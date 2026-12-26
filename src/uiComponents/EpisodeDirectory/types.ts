import type { ReactNode } from "react";
import type { LoaderShape } from "../../shared/loader/loaderCatalog";

export type EpisodeMedia = "video" | "comic" | "novel";
export type EpisodeOrder = "asc" | "desc";

export interface EpisodeBadge {
  label: string;
  background: string;
  color: string;
}
export interface EpisodeItem {
  id: string | number;
  title?: string;
  badge?: string;
  locked?: boolean;
  lockedReason?: string;
}
export interface EpisodeRange {
  /** 按 order 排列后的偏移，第一条为 0。 */
  offset: number;
  limit: number;
  order: EpisodeOrder;
  signal: AbortSignal;
}
export interface EpisodeSource {
  /** 唯一标识作品、季/卷和数据版本，同键对应同一份有序目录。 */
  key: string;
  total: number;
  loadRange: (range: EpisodeRange) => Promise<readonly EpisodeItem[]>;
}
export interface EpisodeLoadingIndicator {
  kind?: "icon-text" | "icon" | "text" | "skeleton";
  shape?: LoaderShape;
  /** 图标模式下优先显示此节点。可传字符、图片或图标组件。 */
  icon?: ReactNode;
  /** 图标区域尺寸（px），默认 28。 */
  iconSize?: number;
  iconColor?: string;
  text?: string;
  /** 骨架最多显示的行数，尾批不足时只显示实际待加载数。 */
  skeletonRows?: number;
}
export interface EpisodeSettings {
  title?: string;
  media?: EpisodeMedia;
  layout?: "auto" | "short" | "long";
  longThreshold?: number;
  loading?: "page" | "lazy";
  pageIndicator?: EpisodeLoadingIndicator;
  lazyIndicator?: EpisodeLoadingIndicator;
  pageSize?: number;
  batchUnit?: "items" | "pages";
  batchPages?: number;
  bandSize?: number;
  /** 是否使用按 bandSize 分组的区间标签，默认开启。关闭后恢复原有的整目录分页/懒加载。 */
  showBandTabs?: boolean;
  columns?: number;
  /** 单个条目的目标宽度（px），省略时均分可用宽度。 */
  itemWidth?: number;
  /** 单个条目的高度（px），不含行间距。 */
  itemHeight?: number;
  maxHeight?: number;
  showSort?: boolean;
  showJump?: boolean;
  showLocate?: boolean;
  showBadges?: boolean;
  badgeShape?: "corner" | "pill";
  badges?: Record<string, EpisodeBadge>;
  background?: string;
  color?: string;
  selectedBackground?: string;
  selectedColor?: string;
  emptyText?: string;
}
export type EpisodeDirectoryProps = EpisodeSettings &
  ({ items: readonly EpisodeItem[]; source?: never } | { source: EpisodeSource; items?: never }) & {
    directoryKey?: string;
    /** 首次打开或重建目录时定位到该序号，适合恢复观看位置。 */
    initialNumber?: number;
    order?: EpisodeOrder;
    defaultOrder?: EpisodeOrder;
    onOrderChange?: (order: EpisodeOrder) => void;
    /** 正序目录的一基序号，0 表示尚未选择。排序与定位不会改变它。 */
    selectedNumber?: number;
    defaultSelectedNumber?: number;
    onSelect?: (item: EpisodeItem, number: number) => void;
    onRestricted?: (item: EpisodeItem, number: number) => void;
  };
export const defaultEpisodeBadges: Record<string, EpisodeBadge> = {
  free: { label: "免费", background: "light-dark(#dfecfa,#314561)", color: "light-dark(#315881,#cfe7ff)" },
  locked: { label: "受限", background: "#626e7b", color: "#ffffff" },
  new: { label: "更新", background: "light-dark(#ceeee4,#264c42)", color: "light-dark(#275e4c,#c3ecdb)" },
};
