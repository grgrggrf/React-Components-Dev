import { getPageRange } from "../../utils/getPageRange/getPageRange.ts";
import type { EpisodeOrder } from "./types";

export const defaultBandSize = 50;
const maxVisibleBands = 40;

// 标签始终按正序编号划分。只有数据源偏移量随排序改变，倒序首组可能不足一整组。
export function episodeWindowAt(total: number, order: EpisodeOrder, chunk: number, rank: number, bandSize?: number) {
  const number = order === "desc" ? total - rank : rank + 1;
  const size = bandSize ?? Math.max(1, total);
  const group = getPageRange({ total, pageSize: size, page: Math.ceil(number / size) });
  const lower = order === "desc" ? total - group.end : group.offset;
  const upper = order === "desc" ? total - group.offset : group.end;
  const origin = lower + Math.floor((rank - lower) / chunk) * chunk;
  return { lower, upper, origin, low: origin, high: Math.min(upper, origin + chunk), anchor: rank };
}

export function episodeTabs(total: number, size: number, order: EpisodeOrder, active: number) {
  const count = Math.ceil(total / size);
  if (count <= 1) return { tabs: [], previous: undefined, next: undefined };
  const descending = order === "desc";
  const position = descending ? count - 1 - active : active;
  const start = Math.floor(position / maxVisibleBands) * maxVisibleBands;
  const end = Math.min(count, start + maxVisibleBands);
  const indexAt = (position: number) => descending ? count - 1 - position : position;
  const tabs = Array.from({ length: end - start }, (_, i) => {
    const index = indexAt(start + i);
    const range = getPageRange({ total, pageSize: size, page: index + 1 });
    return { index, label: range.start + " - " + range.end };
  });
  return {
    tabs,
    previous: start > 0 ? indexAt(start - 1) : undefined,
    next: end < count ? indexAt(end) : undefined,
  };
}
