import { useEffect, useRef, useState } from "react";
import { readStoredJson } from "../../utils/readStoredJson/readStoredJson";
import { attachmentFilterKey, normalizePageSize, normalizeTableQuery } from "./model";
import type { TableColumnLayout, TableField, TableQuery } from "./types";

export const defaultPins: NonNullable<TableColumnLayout["pinned"]> = {
  "field:id": "left", __row_actions: "right",
};
export const maxColumnWidth = 640;

// 默认值可由调试页重新配置。独立使用时，切换状态由表格实例自己保存。
export function useTableToggle(initial: boolean, onChange?: (enabled: boolean) => void) {
  const [state, setState] = useState({ initial, enabled: initial });
  if (initial !== state.initial) setState({ initial, enabled: initial });
  function toggle(enabled: boolean) {
    setState({ initial, enabled });
    onChange?.(enabled);
  }
  return [state.enabled, toggle] as const;
}
export const minColumnWidth = (key: string) => key === "field:id" ? 120 : 92;
export const columnWidth = (key: string, width: number) =>
  Math.max(minColumnWidth(key), Math.min(maxColumnWidth, Math.round(width)));

export function preferenceStorageKey(worksheet: boolean, key?: string, user?: string) {
  return key?.trim() ? "business-table:v1:" + JSON.stringify([worksheet ? "C" : "A", key.trim(), user ?? ""]) : "";
}

// 仅接收当前表中存在的列，兼容字段增删及损坏的本地配置。
export function cleanLayout(value: TableColumnLayout, fields: TableField[]): TableColumnLayout {
  const keys = new Set([...fields.map(field => "field:" + field.key), "__attachments"]);
  const movable = (ids: string[]) => Array.from(new Set(ids.filter(id => keys.has(id) && id !== "field:id")));
  const layout: TableColumnLayout = {};
  if (value.widths) {
    layout.widths = {};
    for (const [id, width] of Object.entries(value.widths))
      if (keys.has(id) && Number.isFinite(width)) layout.widths[id] = columnWidth(id, width);
  }
  if (Array.isArray(value.hidden)) {
    const hidden = new Set(movable(value.hidden));
    const available = fields.filter(f => !f.hidden);
    if (available.length && available.every(f => hidden.has("field:" + f.key)))
      hidden.delete("field:" + available[0].key);
    layout.hidden = [...hidden];
  }
  if (Array.isArray(value.order)) layout.order = movable(value.order);
  if (value.pinned && typeof value.pinned === "object" && !Array.isArray(value.pinned)) {
    layout.pinned = {};
    for (const [id, side] of Object.entries(value.pinned)) {
      if (id === "__row_actions" && side === "right") layout.pinned[id] = side;
      if (keys.has(id) && (side === "left" || (side === "right" && id !== "field:id"))) layout.pinned[id] = side;
    }
  }
  return layout;
}

function cleanQuery(value: TableQuery, fields: TableField[]): TableQuery {
  const keys = new Set(fields.map(field => field.key));
  const query: TableQuery = {
    keyword: typeof value.keyword === "string" ? value.keyword : "",
    status: typeof value.status === "string" ? value.status : "",
    scope: typeof value.scope === "string" ? value.scope : "",
    page: 1, pageSize: normalizePageSize(value.pageSize), filters: {},
  };
  const cleanSort = normalizeTableQuery({ ...query, sort: value.sort, thenBy: value.thenBy }, true, fields);
  if (cleanSort.sort) query.sort = { key: cleanSort.sort.key, direction: cleanSort.sort.direction };
  if (cleanSort.thenBy) query.thenBy = cleanSort.thenBy.map(({ key, direction }) => ({ key, direction }));
  for (const [key, filter] of Object.entries(value.filters ?? {})) {
    if ((!keys.has(key) && key !== attachmentFilterKey) || !filter || key === "__proto__") continue;
    for (const k of ["min", "max", "text"] as const)
      if (typeof filter[k] === "string") query.filters[key] = { ...query.filters[key], [k]: filter[k] };
  }
  return query;
}

export function readPreferences(key: string, fields: TableField[], rememberFilters?: boolean) {
  type SavedView = { layout?: TableColumnLayout; query?: TableQuery };
  const data = key ? readStoredJson<SavedView | null>(key, { fallback: null }) : null;
  if (!data?.layout || typeof data.layout !== "object") return { layout: undefined, query: undefined };
  return {
    layout: cleanLayout(data.layout, fields),
    query: rememberFilters && data.query ? cleanQuery(data.query, fields) : undefined,
  };
}

export function useRememberView(key: string, layout: TableColumnLayout, query?: TableQuery) {
  const [failedKey, setFailedKey] = useState("");
  const flush = useRef<() => void>(() => {});
  const delay = query ? 220 : 0;
  const encoded = key ? JSON.stringify({ layout, query: query && { ...query, page: 1 } }) : "";
  useEffect(() => () => { flush.current(); }, [key]);
  useEffect(() => {
    if (!key) { flush.current = () => {}; return; }
    // 连续输入搜索词只写入最后一次。离开页面或切换表格前立即保存。
    let saved = false;
    function save() {
      if (saved) return;
      saved = true;
      try {
        localStorage.setItem(key, encoded);
        setFailedKey("");
      } catch { setFailedKey(key); }
    }
    flush.current = save;
    const timer = setTimeout(save, delay);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [key, encoded, delay]);
  return !!key && failedKey === key;
}

export interface ViewColumn {
  id: string;
  label: string;
  width: number;
  hidden: boolean;
  locked: boolean;
}

export function viewColumns(fields: TableField[], attachments: boolean, layout: TableColumnLayout, worksheet: boolean, actionWidth = worksheet ? 148 : 166) {
  const hidden = new Set(layout.hidden);
  const columns: ViewColumn[] = fields.filter(f => !f.hidden).map(field => {
    const id = "field:" + field.key;
    return {
      id, label: field.label, width: layout.widths?.[id] ?? (field.type === "text" ? 176 : 140),
      hidden: hidden.has(id), locked: field.key === "id",
    };
  });
  if (attachments) columns.push({
    id: "__attachments", label: "附件", width: layout.widths?.__attachments ?? 168,
    hidden: hidden.has("__attachments"), locked: false,
  });
  if (worksheet && layout.order?.length) {
    const rank = new Map(layout.order.map((id, index) => [id, index + 1]));
    const position = (id: string) => id === "field:id" ? 0 : rank.get(id) ?? rank.size + 1;
    columns.sort((a, b) => position(a.id) - position(b.id));
  }
  columns.push({ id: "__row_actions", label: "操作", width: actionWidth, hidden: false, locked: true });
  return columns;
}

export function usePinSpace(columns: ViewColumn[], layout: TableColumnLayout, worksheet: boolean, enabled: boolean, expandable = false) {
  const container = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);
  const requested = layout.pinned ?? defaultPins;
  const reserve = (worksheet ? 88 : 48) + (expandable ? 40 : 0) + 208;
  // 已能容纳全部固定列后，继续拉宽容器无需重新渲染工作表。
  const needed = columns.reduce((sum, col) => !col.hidden && requested[col.id] ? sum + col.width : sum, reserve);
  useEffect(() => {
    const node = container.current;
    if (!node || !enabled || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(entries => setWidth(Math.min(needed, Math.floor(entries[0].contentRect.width))));
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, needed]);
  const pinned: NonNullable<TableColumnLayout["pinned"]> = {};
  // 始终预留可滚动区域。编号、操作优先，空间不足只暂时解除固定。
  let budget = width - reserve;
  let limited = false;
  if (enabled) {
    for (const col of [...columns].sort((a, b) => Number(b.locked) - Number(a.locked))) {
      if (!requested[col.id] || col.hidden) continue;
      if (col.width > budget) { limited = true; continue; }
      pinned[col.id] = requested[col.id];
      budget -= col.width;
    }
  }
  return { container, pinned, limited };
}
