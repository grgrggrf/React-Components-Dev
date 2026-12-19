import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import VirtualList from "@rc-component/virtual-list";
import type { ListRef } from "@rc-component/virtual-list";
import { Pagination, Select } from "antd";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { defaultEpisodeBadges } from "./types";
import type { EpisodeDirectoryProps, EpisodeItem, EpisodeOrder } from "./types";
import { useEpisodeWindow } from "./useEpisodeWindow";
import { useEpisodeGrid } from "./useEpisodeGrid";
import { EpisodeLoadingFeedback } from "./EpisodeLoadingFeedback";
import type { EpisodeLoadingStage } from "./EpisodeLoadingFeedback";
import styles from "./EpisodeDirectory.module.css";

function integer(value: number | undefined, fallback: number, max: number) {
  return value !== undefined && Number.isSafeInteger(value) && value > 0 ? Math.min(value, max) : fallback;
}
const names = {
  video: ["集", "分集目录", "正在播放"],
  comic: ["话", "分话目录", "正在阅读"],
  novel: ["章", "章节目录", "正在阅读"],
} as const;

export function EpisodeDirectory(props: EpisodeDirectoryProps) {
  return <Selection key={JSON.stringify([props.directoryKey, props.source?.key])} {...props} />;
}
function Selection(p: EpisodeDirectoryProps) {
  const [localNumber, setNumber] = useState(p.defaultSelectedNumber ?? 0);
  const [localOrder, setOrder] = useState<EpisodeOrder>(p.defaultOrder ?? "asc");
  const total = p.items?.length ?? integer(p.source?.total, 0, Number.MAX_SAFE_INTEGER);
  const order = p.order ?? localOrder;
  const selected = p.selectedNumber ?? localNumber;
  const size = integer(p.pageSize, 100, 1000);
  const chunk =
    p.loading === "lazy" && p.batchUnit === "pages" ? size * integer(p.batchPages, 1, 1000) : size;
  function choose(item: EpisodeItem, number: number) {
    if (p.selectedNumber === undefined) setNumber(number);
    p.onSelect?.(item, number);
  }
  function sort(value: EpisodeOrder) {
    if (p.order === undefined) setOrder(value);
    p.onOrderChange?.(value);
  }
  return (
    <DirectoryView
      key={JSON.stringify([total, order, chunk, p.loading])}
      {...p}
      total={total}
      chunk={chunk}
      currentOrder={order}
      current={selected > 0 && selected <= total ? selected : 0}
      choose={choose}
      sort={sort}
    />
  );
}

type ViewProps = EpisodeDirectoryProps & {
  total: number;
  chunk: number;
  currentOrder: EpisodeOrder;
  current: number;
  choose: (item: EpisodeItem, n: number) => void;
  sort: (order: EpisodeOrder) => void;
};
function DirectoryView(p: ViewProps) {
  const { total, chunk, current, currentOrder: order, media = "video" } = p;
  const [unit, heading, action] = names[media];
  const lazy = p.loading === "lazy",
    descending = order === "desc";
  const isLong =
    p.layout === "long" ||
    (p.layout !== "short" && total >= integer(p.longThreshold, 100, Number.MAX_SAFE_INTEGER));
  const numberAt = (rank: number) => (descending ? total - rank : rank + 1);
  const rankOf = (number: number) => (descending ? total - number : number - 1);
  const initial = integer(p.initialNumber, 0, total);
  const initialRank = initial ? rankOf(initial) : 0;
  const initialOrigin = Math.floor(initialRank / chunk) * chunk;
  const [range, setRange] = useState({
    origin: initialOrigin,
    low: initialOrigin,
    high: Math.min(total, initialOrigin + chunk),
  });
  const [located, setLocated] = useState(initial),
    [anchor, setAnchor] = useState(initialRank),
    [input, setInput] = useState(""),
    [note, setNote] = useState("");
  const [scroll, setScroll] = useState<{ rank: number } | null>(initial ? { rank: initialRank } : null);
  const { first, end, itemAt, query } = useEpisodeWindow(
    p.items,
    p.source,
    order,
    total,
    chunk,
    range.origin,
    range.low,
    range.high,
    lazy,
  );
  const busy = !!p.source && query.isFetching,
    failed = !!p.source && query.isError;
  const list = useRef<ListRef>(null);
  const { container, columns, columnWidth, fixedWidth, rowHeight } = useEpisodeGrid(p);
  const height = integer(p.maxHeight, 335, 2000);
  let stage: EpisodeLoadingStage | undefined;
  if (busy) {
    if (query.isFetchingNextPage) stage = "append";
    else if (query.isFetchingPreviousPage) stage = "prepend";
    else if (end === first) stage = lazy ? "initial" : "page";
  }
  const pendingCount = Math.min(
    chunk,
    stage === "append" ? total - end : stage === "prepend" ? first : total - range.origin,
  );
  const feedback =
    stage && pendingCount > 0 ? (
      <EpisodeLoadingFeedback
        indicator={lazy ? p.lazyIndicator : p.pageIndicator}
        stage={stage}
        count={pendingCount}
        columns={columns}
        columnWidth={columnWidth}
        height={height}
        rowHeight={rowHeight}
      />
    ) : null;
  const rowCount = Math.ceil((end - first) / columns);
  const rows = useMemo(() => Array.from({ length: rowCount }, (_, i) => i), [rowCount]);
  useLayoutEffect(() => {
    if (!scroll || scroll.rank < first || scroll.rank >= end || !list.current) return;
    list.current.scrollTo({ index: Math.floor((scroll.rank - first) / columns), align: "top" });
    if (located) setNote("已定位第 " + located + " " + unit);
    setScroll(null);
  }, [first, end, columns, scroll, located, unit]);
  function navigate(rank: number, highlight = false) {
    if (rank < 0 || rank >= total) return;
    setAnchor(rank);
    setLocated(highlight ? numberAt(rank) : 0);
    setScroll({ rank });
    setNote("");
    if (rank >= first && rank < end) return;
    const origin = Math.floor(rank / chunk) * chunk;
    setRange({ origin, low: origin, high: Math.min(origin + chunk, total) });
  }
  function more(previous: boolean) {
    if (!lazy || busy || (previous ? first <= 0 : end >= total) || end === first) return;
    if (previous) setScroll({ rank: Math.max(0, first - chunk) });
    if (p.source) {
      if (previous) void query.fetchPreviousPage({ cancelRefetch: false });
      else void query.fetchNextPage({ cancelRefetch: false });
    } else
      setRange((r) =>
        previous ? { ...r, low: Math.max(0, first - chunk) } : { ...r, high: Math.min(total, end + chunk) },
      );
  }
  function retry() {
    if (query.isFetchPreviousPageError) void query.fetchPreviousPage();
    else if (query.isFetchNextPageError) void query.fetchNextPage();
    else void query.refetch();
  }
  function jump(e: FormEvent) {
    e.preventDefault();
    const n = Number(input.trim());
    if (!/^\d+$/.test(input.trim()) || n < 1 || n > total) {
      setNote("请输入 1 到 " + total + " 之间的整数。");
      return;
    }
    navigate(rankOf(n), true);
  }
  const bandSize = integer(p.bandSize, 100, Number.MAX_SAFE_INTEGER),
    bands = Math.ceil(total / bandSize);
  const perArea = bands <= 200 ? 10 : Math.ceil(Math.sqrt(bands)),
    band = Math.max(0, Math.floor((numberAt(anchor) - 1) / bandSize)),
    area = Math.floor(band / perArea);
  function ranges(start: number, count: number, size: number) {
    return Array.from({ length: count }, (_, i) => {
      const value = start + (descending ? count - 1 - i : i);
      return { value, label: value * size + 1 + "–" + Math.min(total, (value + 1) * size) };
    });
  }
  function openBand(value: number | undefined, size: number) {
    if (value !== undefined)
      navigate(rankOf(descending ? Math.min(total, (value + 1) * size) : value * size + 1), true);
  }
  const theme = {
    "--paper": "var(--app-surface, light-dark(#fff, #18232c))",
    "--pale": "light-dark(#eff6f7, #22343f)",
    "--ink": "light-dark(#18313d, #ecf5f5)",
    "--ed-secondary": "var(--app-secondary, light-dark(#536675, #bbc7ce))",
    "--ed-cols": columns,
    "--ed-column": fixedWidth === undefined ? undefined : `min(100%, ${fixedWidth}px)`,
    "--ed-row": rowHeight + "px",
    "--ed-bg": p.background,
    "--ed-text": p.color,
    "--ed-selected": p.selectedBackground,
    "--ed-selected-text": p.selectedColor,
  } as CSSProperties;
  const scope = p.badges;
  const currentPage = Math.floor(range.origin / chunk) + 1;
  return (
    <section className={styles.directory} style={theme} data-media={media} aria-label={p.title ?? heading}>
      <header className={styles.mast}>
        <MediaIcon name="chapters" size={25} />
        <div>
          <small>
            {heading} · 共 {total.toLocaleString()} {unit}
          </small>
          <h2>{p.title ?? heading}</h2>
        </div>
      </header>
      <div className={styles.body}>
        <div className={styles.toolbar}>
          <strong>{heading}</strong>
          {total > 0 && p.showSort !== false && (
            <div className={styles.sort} role="group" aria-label="排列顺序">
              {(["asc", "desc"] as const).map((v) => (
                <button
                  type="button"
                  key={v}
                  aria-pressed={order === v}
                  onClick={() => {
                    if (v !== order) p.sort(v);
                  }}
                >
                  {v === "asc" ? "↑ 正序" : "↓ 倒序"}
                </button>
              ))}
            </div>
          )}
        </div>
        {isLong && total > 0 && (
          <div className={styles.tools}>
            {bands > perArea && (
              <Select<number>
                aria-label="分区"
                transitionName=""
                menuItemSelectedIcon="✓"
                value={area}
                options={ranges(0, Math.ceil(bands / perArea), bandSize * perArea)}
                onChange={(v) => openBand(v, bandSize * perArea)}
              />
            )}
            {bands > 1 && (
              <Select<number>
                aria-label="区间"
                transitionName=""
                menuItemSelectedIcon="✓"
                value={band}
                options={ranges(area * perArea, Math.min(perArea, bands - area * perArea), bandSize)}
                onChange={(v) => openBand(v, bandSize)}
              />
            )}
            {p.showJump !== false && (
              <form onSubmit={jump}>
                <label>
                  跳至{" "}
                  <input
                    inputMode="numeric"
                    aria-label={"目标" + unit + "数"}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="编号"
                  />
                </label>
                <button>定位</button>
              </form>
            )}
          </div>
        )}
        <div ref={container} className={styles.list} role="group" aria-label={heading}>
          {(stage === "page" || stage === "initial") && (
            <div
              className={styles.pendingPage}
              style={{ minHeight: Math.min(height, Math.ceil(pendingCount / columns) * rowHeight) }}
            >
              {feedback}
            </div>
          )}
          {stage === "prepend" && feedback}
          {rowCount > 0 && (
            <VirtualList
              key={rowHeight}
              ref={list}
              aria-busy={busy}
              data={rows}
              itemKey={(row) => row}
              height={height}
              fullHeight={false}
              itemHeight={rowHeight}
              onScroll={(e) => {
                const view = e.currentTarget;
                if (
                  !failed &&
                  view.scrollTop > 0 &&
                  view.scrollHeight - view.clientHeight - view.scrollTop <= 2
                )
                  more(false);
              }}
            >
              {(row) => (
                <div className={styles.row}>
                  {Array.from({ length: Math.min(columns, end - first - row * columns) }, (_, i) => {
                    const rank = first + row * columns + i,
                      n = numberAt(rank),
                      item = itemAt(rank);
                    if (!item) return null;
                    const key = item.badge ?? (item.locked ? "locked" : undefined),
                      badge = key ? (scope?.[key] ?? defaultEpisodeBadges[key]) : undefined;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className={styles.entry}
                        aria-current={n === current ? true : undefined}
                        data-located={(n === located && n !== current) || undefined}
                        title={item.title}
                        aria-label={[
                          "第 " + n + " " + unit,
                          item.title,
                          p.showBadges !== false && badge?.label,
                          item.locked && "访问受限",
                          n === current && action,
                        ]
                          .filter(Boolean)
                          .join("，")}
                        onClick={() => {
                          if (item.locked) {
                            setNote(item.lockedReason ?? "第 " + n + " " + unit + " 暂未开放");
                            p.onRestricted?.(item, n);
                          } else {
                            setNote("");
                            setLocated(0);
                            p.choose(item, n);
                          }
                        }}
                      >
                        <span className={styles.itemName}>
                          {media === "video"
                            ? n
                            : "第 " + n + " " + unit + (item.title ? "　" + item.title : "")}
                        </span>
                        {p.showBadges !== false && badge && (
                          <span
                            className={styles.badge}
                            data-shape={p.badgeShape}
                            style={{ color: badge.color, background: badge.background }}
                          >
                            {badge.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </VirtualList>
          )}
          {stage === "append" && feedback}
        </div>
        {total === 0 && <p role="status">{p.emptyText ?? "暂无选集"}</p>}
        {failed && (
          <div role="alert">
            选集加载失败。{" "}
            <button type="button" onClick={retry}>
              重试
            </button>
          </div>
        )}
        {lazy && total > 0 ? (
          <div className={styles.controls}>
            <small>
              已加载 {end - first} / {total} {unit}
              {end > first ? " · " + numberAt(first) + "–" + numberAt(end - 1) : ""}
            </small>
            <div>
              {first > 0 && (
                <button type="button" disabled={busy || failed} onClick={() => more(true)}>
                  加载前一批
                </button>
              )}
              <button type="button" disabled={busy || failed || end >= total} onClick={() => more(false)}>
                {end >= total ? "已到末尾" : "加载下一批"}
              </button>
            </div>
          </div>
        ) : (
          total > chunk && (
            <nav aria-label="分页" className={styles.pager}>
              <small role="status">第 {range.origin + 1}–{Math.min(range.origin + chunk, total)} 条，共 {total} 条</small>
              <Pagination
                total={total}
                pageSize={chunk}
                current={currentPage}
                onChange={(page) => navigate((page - 1) * chunk)}
                showSizeChanger={false}
                showLessItems
                itemRender={(page, type, original) => {
                  if (type === "page") return <span aria-current={page === currentPage ? "page" : undefined}>{page}</span>;
                  if (type !== "prev" && type !== "next") return original;
                  const label = type === "prev" ? "上一页" : "下一页";
                  return <button type="button" tabIndex={-1} aria-label={label}>{label}</button>;
                }}
              />
            </nav>
          )
        )}
        {total > 0 && (
          <footer className={styles.controls}>
            <span>{current ? action + " · 第 " + current + " " + unit : "尚未选择"}</span>
            {p.showLocate !== false && current > 0 && (
              <button type="button" onClick={() => navigate(rankOf(current), true)}>
                定位当前{unit}
              </button>
            )}
          </footer>
        )}
        {note && <p role="status">{note}</p>}
      </div>
    </section>
  );
}
