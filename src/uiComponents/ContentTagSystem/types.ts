import type { ContentTag, ContentTagData, TagWork } from "./schema";

export type { ContentTag, ContentTagData, TagWork };
export type ContentTagMode = "discover" | "editor" | "detail" | "manage" | "mobile";
export type TagRule = "any" | "all";
export interface ContentTagFilter {
  keyword: string;
  kind: TagWork["kind"] | "全部";
  include: string[];
  exclude: string[];
  rule: TagRule;
  sort: "综合排序" | "最近更新" | "热度最高";
}

export type TagFields = Pick<ContentTag, "name" | "group" | "aliases" | "parentId">;
export type ContentTagAction =
  | { type: "assign"; workId: string; tagIds: string[] }
  | { type: "follow" | "block"; id: string; value: boolean }
  | { type: "suggest"; fields: TagFields }
  | { type: "upsert"; id?: string; fields: TagFields }
  | { type: "status"; id: string; status: "active" | "disabled" | "rejected" }
  | { type: "merge"; id: string; targetId: string };

export interface ContentTagCommand {
  requestId: string;
  revision: number;
  action: ContentTagAction;
}
export interface ContentTagReceipt {
  requestId: string;
  data: ContentTagData;
}
export interface ContentTagSource {
  load(signal: AbortSignal): Promise<ContentTagData>;
  commit(command: ContentTagCommand, signal: AbortSignal): Promise<ContentTagReceipt>;
  check(requestId: string, signal: AbortSignal): Promise<ContentTagReceipt | "pending" | "missing">;
}
export interface ContentTagSystemProps {
  source?: ContentTagSource;
  mode?: ContentTagMode;
  /** 编辑或详情入口的作品标识。 */
  workId?: string;
  theme?: "auto" | "light" | "dark";
  accent?: string;
  radius?: number;
  gap?: number;
  fontSize?: number;
  showCounts?: boolean;
  maxTags?: number;
  allowCreate?: boolean;
  readOnly?: boolean;
  rule?: TagRule;
  emptyText?: string;
  timeoutMs?: number;
  readRetries?: number;
  onFilterChange?: (filter: ContentTagFilter, results: TagWork[]) => void;
  onCommitted?: (data: ContentTagData, action: ContentTagAction) => void;
}
export type TagSubmit = (action: ContentTagAction, done?: () => void) => void;
