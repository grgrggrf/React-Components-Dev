import { useRequest } from "../../shared/network/context";
import { useContext, useState } from "react";
import { QueryClient, QueryClientContext, useInfiniteQuery } from "@tanstack/react-query";
import type { EpisodeItem, EpisodeOrder, EpisodeSource } from "./types";

export function useEpisodeWindow(
  items: readonly EpisodeItem[] | undefined,
  source: EpisodeSource | undefined,
  order: EpisodeOrder,
  total: number,
  size: number,
  range: { lower: number; upper: number; origin: number; low: number; high: number },
  lazy: boolean,
) {
  const { lower, upper, origin } = range;
  const run = useRequest();
  const sharedClient = useContext(QueryClientContext);
  const [client] = useState(() => sharedClient ?? new QueryClient());
  const query = useInfiniteQuery(
    {
      queryKey: ["episode-directory", source?.key, order, total, size, origin, lazy, lower, upper],
      enabled: !!source && total > 0,
      initialPageParam: origin,
      queryFn: async ({ pageParam, signal }) => {
        const limit = Math.min(size, upper - pageParam);
        const entries = await run("加载选集", s => source!.loadRange({ offset: pageParam, limit, order, signal:s }), { signal, read:true });
        if (entries.length !== limit) throw new Error("返回条数与目录总数不一致");
        return { offset: pageParam, entries };
      },
      getNextPageParam: (last) => (last.offset + size < upper ? last.offset + size : undefined),
      getPreviousPageParam: (first) => (first.offset > lower ? Math.max(lower, first.offset - size) : undefined),
      retry: false, networkMode: "always", gcTime: 0,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    },
    sharedClient ?? client,
  );
  const pages = source ? query.data?.pages : undefined;
  const first = source ? (pages?.[0]?.offset ?? origin) : range.low;
  const lastPage = pages?.at(-1);
  const end = source ? (lastPage ? lastPage.offset + lastPage.entries.length : first) : range.high;
  function itemAt(rank: number) {
    if (items) return items[order === "asc" ? rank : total - 1 - rank];
    const page = pages?.[Math.floor((rank - first) / size)];
    return page?.entries[rank - (page?.offset ?? 0)];
  }
  return { first, end, itemAt, query };
}
