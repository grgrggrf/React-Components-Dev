import { useRequest } from "../../shared/network/context";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ConfigProvider, DatePicker, Input, Masonry, Modal, Pagination, Select, Switch } from "antd";
import type { GetProps } from "antd";
import zhCN from "antd/locale/zh_CN";
import { DeleteOutlined, HistoryOutlined, SearchOutlined } from "@ant-design/icons";
import { QueryClient, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { getPageRange } from "../../utils/getPageRange/getPageRange";
import { earliestHistoryDay, localDay } from "./dates";
import { HistoryCard, pageLabels } from "./HistoryCard";
import { defaultHistoryStore } from "./localStore";
import type { BrowsingHistoryOptions, BrowsingHistoryStore, HistoryEntry, HistoryPeriod, HistoryQuery, VideoDurationRange } from "./types";
import { videoDurations } from "./videoDuration";
import styles from "./BrowsingHistory.module.css";

export interface BrowsingHistoryProps extends BrowsingHistoryOptions {
  store?: BrowsingHistoryStore;
  onOpen?: (entry: HistoryEntry) => void;
  onRecordingChange?: (enabled: boolean) => void;
  onVideoDurationChange?: (range: VideoDurationRange | "all") => void;
  className?: string;
}

const themes = { teal: "#167969", blue: "#2867ae", violet: "#7950a9", slate: "#536475" };
const periods = [
  { value: "7", label: "最近 7 天" }, { value: "30", label: "最近 30 天" },
  { value: "90", label: "最近 90 天" }, { value: "half", label: "最近半年" }, { value: "custom", label: "自定义日期" },
];
const typeOptions = [{ value: "all", label: "全部类型" }, ...Object.entries(pageLabels).map(([value, label]) => ({ value, label }))];
const durationOptions = [{ value: "all", label: "全部时长" }, ...Object.entries(videoDurations).map(([value, { label }]) => ({ value, label }))];
const orderOptions = [{ value: "desc", label: "最近访问优先" }, { value: "asc", label: "最早访问优先" }];
const dayFormat = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" });
type DateRange = GetProps<typeof DatePicker.RangePicker>["value"];

function HistoryPanel({ store, onOpen, onRecordingChange, onVideoDurationChange, theme = "teal", appearance = "auto", layout = "masonry",
  columns = 2, gap = 14, loading = "page", pageSize = 6, defaultPeriod = "30", defaultVideoDuration = "all", className }: BrowsingHistoryProps & { store: BrowsingHistoryStore }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: {
    queries: { retry: false, gcTime: 0, networkMode: "always", refetchOnWindowFocus: false },
  } }));
  const [period, setPeriod] = useState<HistoryPeriod>(defaultPeriod);
  const [dates, setDates] = useState<DateRange>(null);
  const [type, setType] = useState<HistoryQuery["type"]>("all");
  const [duration, setDuration] = useState(defaultVideoDuration);
  const [order, setOrder] = useState<HistoryQuery["order"]>("desc");
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [composing, setComposing] = useState(false);
  const [today, setToday] = useState(() => localDay());
  const [clearOpen, setClearOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [width, setWidth] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const size = Math.floor(clampFinite(pageSize, 1, Number.MAX_SAFE_INTEGER, 6));
  const spacing = clampFinite(gap, 0, 64, 14);
  const requestedCols = Math.floor(clampFinite(columns, 1, 6, 2));
  const cols = Math.max(1, Math.min(requestedCols, Math.floor((width + spacing) / (138 + spacing))));
  const lazy = loading === "lazy";
  const lower = earliestHistoryDay(new Date(today));
  const video = type === "video";
  const videoDuration = video && duration !== "all" ? duration : undefined;
  const activePeriod = video ? "half" : period;
  const from = activePeriod === "custom" ? dates?.[0]?.startOf("day").valueOf() : activePeriod === "half" ? lower : localDay(new Date(today), 1 - Number(activePeriod));
  const to = activePeriod === "custom" ? dates?.[1]?.endOf("day").valueOf() : localDay(new Date(today), 1) - 1;
  const canSearch = from !== undefined && to !== undefined && from <= to && from >= lower;
  const group = JSON.stringify([from, to, type, videoDuration, order, search, size, loading]);
  const [position, setPosition] = useState({ group, page: 1 });
  const page = !lazy && group === position.group ? position.page : 1;
  if (group !== position.group) setPosition({ group, page: 1 });

  useEffect(() => {
    if (composing) return;
    const timer = window.setTimeout(() => setSearch(input.normalize("NFKC").trim()), input ? 160 : 0);
    return () => window.clearTimeout(timer);
  }, [input, composing]);

  useEffect(() => {
    const update = () => setToday(localDay());
    const timer = window.setTimeout(update, Math.max(1, localDay(new Date(today), 1) - Date.now() + 1));
    window.addEventListener("focus", update);
    return () => { clearTimeout(timer); window.removeEventListener("focus", update); };
  }, [today]);

  useEffect(() => store.subscribe?.(() => { void client.invalidateQueries(); }), [client, store]);
  useEffect(() => {
    const node = content.current;
    if (!node) return;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { viewport.current?.scrollTo(0, 0); }, [group, page]);

  const run = useRequest();
  const recording = useQuery({ queryKey: ["recording"], queryFn: ({signal}) => run("读取记录开关", () => store.getRecording(), {signal, read:true}) }, client);
  useEffect(() => {
    if (recording.data !== undefined) onRecordingChange?.(recording.data);
  }, [onRecordingChange, recording.data]);
  const history = useInfiniteQuery({
    queryKey: ["entries", group, page],
    enabled: canSearch,
    initialPageParam: page,
    queryFn: ({ pageParam, signal }) => run("读取历史", s => store.list({ from: from!, to: to!, type, videoDuration, order, search, page: pageParam, pageSize: size }, s), { signal, read:true }),
    getNextPageParam: (last, _pages, lastPage) => lazy && lastPage * size < last.total ? lastPage + 1 : undefined,
  }, client);
  const total = history.data?.pages[0]?.total ?? 0;
  const entries = useMemo(() => history.data?.pages.flatMap(chunk => chunk.entries) ?? [], [history.data]);
  const { page: currentPage } = getPageRange({ total, page, pageSize: size });
  useEffect(() => {
    if (history.data && page !== currentPage) setPosition({ group, page: currentPage });
  }, [group, history.data, currentPage, page]);
  const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = history;
  useEffect(() => {
    if (!lazy || !hasNextPage || isFetching || isFetchNextPageError || !more.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage({ cancelRefetch: false });
    }, { root: viewport.current, rootMargin: "0px 0px 24px" });
    observer.observe(more.current);
    return () => observer.disconnect();
  }, [lazy, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  async function change(action: () => Promise<void>, success: string) {
    setBusy(true);
    setNotice("");
    try {
      await run("修改历史", action);
      if (!store.subscribe) await client.invalidateQueries();
      setNotice(success);
      setClearOpen(false);
    } catch (error) { setNotice(error instanceof Error ? error.message : "操作未完成，请重试。"); void client.invalidateQueries(); }
    finally { setBusy(false); }
  }
  function card(entry: HistoryEntry) {
    return <HistoryCard key={entry.id} entry={entry} autoCover={appearance === "auto"} onOpen={onOpen} busy={busy}
      onRemove={() => void change(() => store.remove(entry.id), "已删除这条浏览记录")} />;
  }
  const rows = useMemo(() => entries.map(entry => ({ key: entry.id, data: entry })), [entries]);

  return <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: themes[theme] } }}>
    <section aria-label="浏览历史" data-theme={theme} data-layout={layout} className={[styles.panel, className].filter(Boolean).join(" ")}
      style={{ "--history-gap": spacing + "px", "--history-cols": cols } as CSSProperties}>
      <header className={styles.header}><div className={styles.heading}><HistoryOutlined /><h2>浏览历史</h2></div>
        <div className={styles.actions}><span>记录浏览历史</span><Switch aria-label="记录浏览历史" checked={recording.data === true}
          disabled={busy || recording.data === undefined} onChange={enabled => void change(() => store.setRecording(enabled), enabled ? "已恢复记录新的访问" : "已暂停记录新的访问")} />
          <button type="button" className={styles.clear} disabled={busy} onClick={() => { setNotice(""); setClearOpen(true); }}><DeleteOutlined /> 清空全部</button></div>
      </header>
      <Input aria-label="搜索页面标题或访问路径" placeholder="搜索页面标题或访问路径" prefix={<SearchOutlined />} allowClear
        value={input} onChange={event => setInput(event.target.value)} onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} />
      <div className={styles.filters}>
        <label>页面类型<Select<HistoryQuery["type"]> aria-label="页面类型" value={type} options={typeOptions} onChange={setType} /></label>
        {video
          ? <label>视频时长<Select<VideoDurationRange | "all"> aria-label="视频时长" value={duration} options={durationOptions} onChange={next => {
              setDuration(next);
              onVideoDurationChange?.(next);
            }} /></label>
          : <label>访问日期<Select<HistoryPeriod> aria-label="访问日期" value={period} options={periods} onChange={setPeriod} /></label>}
        <label>时间排序<Select<HistoryQuery["order"]> aria-label="时间排序" value={order} options={orderOptions} onChange={setOrder} /></label>
      </div>
      {activePeriod === "custom" && <DatePicker.RangePicker aria-label="自定义访问日期" placeholder={["开始日期", "结束日期"]} value={dates}
        onChange={setDates} disabledDate={day => day.startOf("day").valueOf() < lower || day.startOf("day").valueOf() > today} />}
      {history.isRefetchError && history.data && <p role="alert">刷新失败，保留上次记录。<button type="button" onClick={() => void history.refetch()}>重新加载</button></p>}
      {recording.isError && <p role="alert">无法读取记录开关。<button type="button" onClick={() => void recording.refetch()}>重试</button></p>}
      <div className={styles.viewport} ref={viewport} tabIndex={0} aria-label="浏览记录列表">
        <div ref={content}>
          {!canSearch ? <p className={styles.empty}>请选择最近半年内的起止日期。</p>
            : history.isPending ? <p className={styles.empty} role="status">正在读取浏览记录…</p>
            : history.isError && !history.data ? <p className={styles.empty} role="alert">无法读取浏览记录。<button type="button" onClick={() => void history.refetch()}>重新加载</button></p>
            : entries.length === 0 ? <p className={styles.empty} role="status">{search || type !== "all" || period === "custom" ? "没有匹配的记录，试试其他关键词或筛选条件。" : "这段时间还没有访问记录。"}</p>
            : layout === "masonry" ? <Masonry columns={cols} gutter={spacing} items={rows} itemRender={({ data }) => card(data)} />
            : layout === "grid" ? <div className={styles.grid}>{entries.map(card)}</div>
            : entries.map((entry, index) => {
              const day = localDay(new Date(entry.visitedAt));
              const prefix = day === today ? "今天 · " : day === localDay(new Date(today), -1) ? "昨天 · " : "";
              const first = index === 0 || day !== localDay(new Date(entries[index - 1].visitedAt));
              return <div key={entry.id} className={styles.row}>{first && <h3>{prefix}{dayFormat.format(day)}</h3>}{card(entry)}</div>;
            })}
          {lazy && hasNextPage && <button type="button" className={styles.more} ref={more} disabled={isFetching}
            onClick={() => void fetchNextPage({ cancelRefetch: false })}>{isFetching ? "加载中…" : isFetchNextPageError ? "加载失败，点击重试" : "加载下一批"}</button>}
        </div>
      </div>
      {!!total && <footer className={styles.footer}><span>{lazy ? `已加载 ${entries.length} / ${total} 条` : `共 ${total} 条`}</span>
        {!lazy && <Pagination current={page} total={total} pageSize={size} showSizeChanger={false} size="small" showLessItems
          onChange={next => setPosition({ group, page: next })} />}</footer>}
      {notice && <p role="status" className={styles.notice}>{notice}</p>}
      <Modal title="清空全部浏览记录？" open={clearOpen} onCancel={() => { if (!busy) setClearOpen(false); }} confirmLoading={busy}
        okText="确认清空" cancelText="取消" okButtonProps={{ danger: true }} onOk={() => void change(() => store.clear(), "已清空全部浏览记录")}>
        <p>将删除当前用户的全部记录，包括筛选范围以外的记录。此操作无法撤销。</p>
        {notice && <p role="status">{notice}</p>}
      </Modal>
    </section>
  </ConfigProvider>;
}

export function BrowsingHistory({ store = defaultHistoryStore, ...props }: BrowsingHistoryProps) {
  // 账号切换时同时丢弃前一个用户的查询缓存、确认框和待处理操作状态。
  const [scope, setScope] = useState({ store, generation: 0 });
  if (scope.store !== store) {
    setScope({ store, generation: scope.generation + 1 });
    return null;
  }
  return <HistoryPanel key={scope.generation} store={store} {...props} />;
}
