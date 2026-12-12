export type HistoryPageType = "article" | "video" | "image" | "comic" | "doc" | "page";
export type HistoryPeriod = "7" | "30" | "90" | "half" | "custom";
export type VideoDurationRange = "under5" | "5to30" | "30to60" | "60plus";

export interface HistoryVisit {
  title: string;
  /** 同站地址，可以包含恢复页面所需的查询参数。 */
  href: string;
  type?: HistoryPageType;
  source?: string;
  description?: string;
  cover?: string;
  /** 视频总片长，以秒为单位。未知片长和直播可省略。 */
  durationSeconds?: number;
  /** 视频观看进度，范围 0 到 100。 */
  progress?: number;
}

export interface HistoryEntry extends HistoryVisit {
  id: string | number;
  visitedAt: number;
}

export interface HistoryQuery {
  from: number;
  to: number;
  type: HistoryPageType | "all";
  /** 仅在 type 为 video 时生效。省略时包含所有片长。 */
  videoDuration?: VideoDurationRange;
  search: string;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface HistoryPage {
  entries: HistoryEntry[];
  total: number;
}

/** 每个实例只对应一位用户。record 必须在写入端检查记录开关。 */
export interface BrowsingHistoryStore {
  list(query: HistoryQuery, signal?: AbortSignal): Promise<HistoryPage>;
  record(visit: HistoryVisit, onSaved?: (id: HistoryEntry["id"]) => void): Promise<void>;
  /** 元数据晚于路由到达时，可用 onSaved 收到的 ID 补充该次访问的片长。 */
  setVideoDuration?(id: HistoryEntry["id"], seconds: number): Promise<void>;
  remove(id: HistoryEntry["id"]): Promise<void>;
  clear(): Promise<void>;
  getRecording(): Promise<boolean>;
  setRecording(enabled: boolean): Promise<void>;
  subscribe?(listener: () => void): () => void;
}

export interface BrowsingHistoryOptions {
  theme?: "teal" | "blue" | "violet" | "slate";
  appearance?: "auto" | "default";
  layout?: "list" | "grid" | "masonry";
  columns?: number;
  gap?: number;
  loading?: "page" | "lazy";
  pageSize?: number;
  defaultPeriod?: Exclude<HistoryPeriod, "custom">;
  defaultVideoDuration?: VideoDurationRange | "all";
}
