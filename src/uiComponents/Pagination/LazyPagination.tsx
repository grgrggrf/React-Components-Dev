import { useRequest } from "../../shared/network/context";
import { useContext, useEffect, useRef, useState } from "react";
import type { Key, ReactNode } from "react";
import { QueryClient, QueryClientContext, QueryClientProvider, useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "antd";
import styles from "./Pagination.module.css";

export interface LazyPaginationProps<T> {
  queryKey: readonly unknown[];
  batchSize: number;
  trigger?: "auto" | "manual";
  loadPage: (offset: number, limit: number, signal: AbortSignal) => Promise<{ items: readonly T[]; nextOffset: number | null }>;
  itemKey: (item: T) => Key;
  renderItem: (item: T) => ReactNode;
  maxHeight?: number | string;
  total?: number;
  emptyText?: string;
}

export function LazyPagination<T>(props: LazyPaginationProps<T>) {
  const sharedClient = useContext(QueryClientContext);
  const [client] = useState(() => sharedClient ?? new QueryClient());
  if (sharedClient) return <LazyList {...props} />;
  return <QueryClientProvider client={client}><LazyList {...props} /></QueryClientProvider>;
}

function LazyList<T>({ queryKey, batchSize, trigger = "auto", loadPage, itemKey, renderItem,
  maxHeight = 220, total, emptyText = "暂无内容" }: LazyPaginationProps<T>) {
  const run = useRequest();
  const limit = Number.isSafeInteger(batchSize) && batchSize > 0 ? batchSize : 1;
  const viewport = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const { data, hasNextPage, isFetching, isPending, isError, fetchNextPage, refetch, isFetchNextPageError } = useInfiniteQuery({
    queryKey: ["lazy-pagination", ...queryKey, limit],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => run("加载分页列表", s => loadPage(pageParam, limit, s), { signal, read:true }),
    getNextPageParam: (last, _pages, offset) => last.nextOffset !== null && last.nextOffset > offset ? last.nextOffset : undefined,
    gcTime: 0,
    retry: false, networkMode: "always",
  });
  const pages = data?.pages;
  const loaded = pages?.reduce((sum, page) => sum + page.items.length, 0) ?? 0;

  useEffect(() => {
    if (trigger !== "auto" || !hasNextPage || isFetching || isError || !marker.current || !viewport.current ||
        typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void fetchNextPage({ cancelRefetch: false });
    }, { root: viewport.current });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [trigger, hasNextPage, isFetching, isError, fetchNextPage, pages]);

  return <div>
    <div ref={viewport} className={styles.viewport} style={{ maxHeight }} tabIndex={0} role="region" aria-label="分页列表">
      <ul className={styles.list}>{pages?.flatMap(page => page.items.map(item => <li key={itemKey(item)}>{renderItem(item)}</li>))}</ul>
      <div ref={marker} className={styles.tail} aria-live="polite">
        {isError ? <><span>加载失败</span><Button size="small" onClick={() => isFetchNextPageError ? void fetchNextPage() : void refetch()}>重试</Button></>
          : isPending || isFetching ? "正在加载…"
          : !hasNextPage ? (loaded ? "已全部加载" : emptyText)
          : trigger === "manual" || typeof IntersectionObserver === "undefined"
            ? <Button onClick={() => void fetchNextPage({ cancelRefetch: false })}>加载更多</Button>
            : "继续向下滚动"}
      </div>
    </div>
    <small className={styles.count} role="status">已加载 {loaded}{total === undefined ? "" : ` / ${total}`} 条</small>
  </div>;
}
