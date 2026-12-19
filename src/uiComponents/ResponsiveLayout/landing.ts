import type { ComponentType, ReactNode } from "react";
import type { LayoutVariant } from "./ResponsiveLayout.types";
import lake from "./landscapes/lake.webp";
import cape from "./landscapes/cape.webp";
import alpine from "./landscapes/alpine.webp";
import forest from "./landscapes/forest.webp";

/** 内置素材通过打包器解析，复制配置不含开发服务器的临时 URL。 */
export const landscapes = { lake, cape, alpine, forest };
export type LandingRegion = "header" | "content" | "footer" | "sider";
export type LandingKind = "brand" | "nav" | "search" | "avatar" | "hero" | "cards"
  | "heading" | "text" | "image" | "button" | "rating" | "line" | "container"
  | "menu" | "metric" | "chart" | "progress" | "table"
  | "video" | "reader" | "comments" | "product" | "results" | "profile"
  | "form" | "auth" | "chat" | "code";
export type LandingChat = "peer" | "support" | "assistant";
export interface LandingResult {
  title: string; category: string; image: string; note: string;
}
export interface LandingField {
  key: string; label: string; type: "text" | "email" | "select" | "textarea" | "file";
  required: boolean; options?: string[];
}
export interface LandingProduct {
  price: number; stock: number; variants: string[];
}
type ChatOptions = { height: number; accent: string; userName: string };
export interface LandingSource {
  id: string;
  name: string;
  mode: "mock" | "api";
  endpoint: string;
  /** 本地 JSON 文本，编辑时使用，也用于无网络的示例。 */
  mock: string;
}
export interface LandingEvent {
  kind: "section" | "link" | "dialog" | "emit" | "none";
  value: string;
}
export interface LandingEntry {
  title: string;
  image: string;
  /** 视频地址或章节正文。 */
  content: string;
}
export interface LandingSeries {
  entries: LandingEntry[];
  start: number;
  directory: boolean;
  mode: "novel" | "comic" | "article";
}
export interface LandingRecord {
  id: string;
  values: Record<string, string | number>;
}
export interface LandingTable {
  fields: {
    key: string; label: string; type: "text" | "number" | "money" | "date" | "select";
    options?: string[]; required?: boolean;
  }[];
  rows: LandingRecord[];
  pageSize: number;
  statusKey?: string;
  striped: boolean;
  editable: boolean;
}
export interface LandingBackground {
  mode: "none" | "solid" | "gradient" | "image";
  color: string;
  end: string;
  image: string;
  opacity: number;
}
export interface LandingBlock {
  id: string;
  kind: LandingKind;
  width: "auto" | "grow" | "full" | "half" | "third";
  /** 指定时优先于宽度预设，窄屏仍受父容器限制。高度随内容撑开。 */
  widthPx?: number;
  minHeight?: number;
  /** 容器复用区域的排版规则。所有层级的组件 id 在一页内唯一。 */
  container?: LandingZone;
  targets?: string[];
  binding?: { source: string; path: string; field?: number };
  /** 以点击项的序号为键，支持一组导航中的多个不同动作。 */
  events?: Record<string, LandingEvent>;
  series?: LandingSeries;
  discussion?: { contentId: string; pageSize: number; readOnly: boolean; initialComments?: { author: string; text: string }[] };
  product?: LandingProduct;
  results?: { items: LandingResult[]; pageSize: number; columns: number };
  form?: { fields: LandingField[]; route: string };
  chat?: LandingChat;
  preset?: "landscape" | "mobile" | "paper";
  trend?: "up" | "down" | "flat";
  chart?: { type: "bar" | "line"; points: { label: string; value: number }[] };
  progress?: { value: number; total: number; thickness: number };
  table?: LandingTable;
  /** 轮播每四项组成一张（栏目、标题、描述、按钮），图文组为栏目、更多和各图标题/简介。 */
  texts: string[];
  images?: string[];
  color?: string;
  fill?: string;
  size?: number;
  radius?: number;
  height?: number;
  score?: number;
}
export interface LandingZone {
  flow: "row" | "stack" | "grid";
  align: "start" | "center" | "end" | "space-between";
  columns: number;
  padding: number;
  gap: number;
  color?: string;
  background: LandingBackground;
  items: LandingBlock[];
}
export interface LandingPageConfig {
  sources?: LandingSource[];
  variant: LayoutVariant;
  brand: string;
  background: LandingBackground;
  siderWidth: number;
  header: LandingZone;
  content: LandingZone;
  footer: LandingZone;
  sider?: LandingZone;
}
export interface LandingAction {
  type: "home" | "search" | "catalog" | "journal" | "profile" | "detail" | "button" | "section"
    | "cart" | "buy" | "submit" | "result" | "history" | "auth";
  data?: Record<string, string | number | File>;
  block: LandingBlock;
  value: string;
  index: number;
}

/** 宿主可注入自己的控件。这里仅约定必要属性，不导入组件库内其他组件。 */
export interface LandingSlots {
  steps?: ComponentType<{ items: { title: string }[]; current: number; color: string; clickable: boolean }>;
  auth?: ComponentType<{
    preset: "landscape" | "mobile" | "paper"; brand: string; loginTitle: string; registerTitle: string; onDone: () => void;
  }>;
  peer?: ComponentType<ChatOptions>;
  assistant?: ComponentType<ChatOptions & { assistantName: string }>;
  support?: ComponentType<ChatOptions & { title: string }>;
  history?: ComponentType<{ scope: string; onOpen: (entry: { title: string; href: string }) => void }>;
  video?: ComponentType<{
    source: { kind: "file"; variants: { label: string; src: string }[] } | { kind: "hls"; src: string };
    videoId: string; title: string; poster: string; accentColor: string; autoPlay: boolean;
    onNext?: (playing?: boolean) => void;
  }>;
  directory?: ComponentType<{
    items: { id: string; title: string }[]; directoryKey: string; title: string;
    media: "video" | "novel" | "comic"; selectedNumber: number; selectedBackground: string;
    onSelect: (item: { id: string | number }, number: number) => void;
  }>;
  comments?: ComponentType<{
    initialComments?: { author: string; text: string }[];
    contentId: string; title: string; pageSize: number; readOnly: boolean; accent: string;
  }>;
  table?: ComponentType<{
    title: string; noun: string; fields: LandingTable["fields"]; rows: LandingRecord[];
    statusKey?: string; pageSize: number; defaultQuery: { keyword: string };
    onRowsChange: (rows: LandingRecord[]) => Promise<void>;
    appearance: { density: "compact"; striped: boolean; accentColor: string };
    permissions: { create: boolean; edit: boolean; delete: boolean; batch: boolean };
    allowAttachments: boolean; allowExcel: boolean; allowColumnResize: boolean;
    allowColumnVisibility: boolean; allowColumnPinning: boolean;
  }>;
  progress?: ComponentType<{
    mode: "measured"; label: string; color: string; value: number; total: number; thickness: number; showDetails: boolean;
  }>;
  avatar?: ComponentType<{ userId: string; name: string; source: "initials"; size: number; background?: string; color?: string }>;
  search?: ComponentType<{ variant: "pill"; placeholder: string; ariaLabel: string; color: string; onSearch: (value: string) => void }>;
  rating?: ComponentType<{ value: number; readOnly: boolean; size: number; gap: number; allowHalf: boolean }>;
}
export interface LandingPageProps {
  config: LandingPageConfig;
  /** 注入项目自己的读取方法。仅在预览或运行时使用，编辑态只取 Mock。 */
  loadData?: (endpoint: string, signal: AbortSignal) => Promise<unknown>;
  onEvent?: (name: string, action: LandingAction) => void | Promise<void>;
  /** 表单提交时收到具名字段和原始文件。拒绝 Promise 将保留输入内容供重试。 */
  onSubmit?: (route: string, values: Record<string, string | File>, block: LandingBlock, context: { signal: AbortSignal; requestId: string }) => void | Promise<void>;
  editing?: boolean;
  className?: string;
  slots?: LandingSlots;
  /** 默认搜索第一张业务表格，无表格时搜索图文组。传入后由宿主处理搜索、导航、详情等事件。 */
  onAction?: (action: LandingAction) => void;
  /** 可在这里保存表格变更，抛出异常会让表格保留原数据。 */
  onRowsChange?: (blockId: string, rows: LandingRecord[]) => void | Promise<void>;
  renderBlock?: (block: LandingBlock, region: LandingRegion, content: ReactNode) => ReactNode;
  renderEmpty?: (region: LandingRegion, containerId?: string) => ReactNode;
  collapseSider?: boolean;
  onSlideChange?: (id: string, index: number) => void;
  slideIndices?: Record<string, number>;
  children?: ReactNode;
}
export const landingRegions: Record<LayoutVariant, LandingRegion[]> = {
  stack: ["header", "content", "footer"],
  left: ["header", "sider", "content", "footer"],
  right: ["header", "content", "sider", "footer"],
  "full-height-left": ["sider", "header", "content", "footer"],
};
export function landingImage(key = "lake") {
  return Object.hasOwn(landscapes, key) ? landscapes[key as keyof typeof landscapes] : key;
}

export function* landingBlocks(items: LandingBlock[]): Generator<LandingBlock> {
  for (const item of items) {
    yield item;
    if (item.kind === "container" && item.container) yield* landingBlocks(item.container.items);
  }
}
