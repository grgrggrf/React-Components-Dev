import { useRequest } from "../../shared/network/context";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import MessageOutlined from "@ant-design/icons/MessageOutlined";
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { createCommentMockSource } from "./mockSource";
import { defaultCommentEmptyText, demoViewer, isStaff } from "./types";
import type {
  CommentCommand,
  CommentContext,
  CommentFilter,
  CommentItem,
  CommentSectionProps,
  CommentSource,
  CommentThread,
} from "./types";
import { Composer, newDraft } from "./Composer";
import type { Draft } from "./Composer";
import { CommentRow } from "./CommentRow";
import type { RowAction } from "./CommentRow";
import s from "./comment.module.css";

const initialFilter: CommentFilter = {
  search: "",
  authorOnly: false,
  sort: "hot",
};
function bounded(
  value: number | undefined,
  fallback: number,
  min = 1,
  max = 100,
) {
  return Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.floor(value!)))
    : fallback;
}
function failure(err: unknown) {
  return err instanceof Error ? err.message : "操作失败，请重试";
}
function useEnd(load: () => void, enabled: boolean) {
  const anchor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = anchor.current;
    if (!node || !enabled || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) load();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, load]);
  return anchor;
}
function Thread({
  thread,
  preview,
  batch,
  source,
  ctx,
  filter,
  render,
}: {
  thread: CommentThread;
  preview: number;
  batch: number;
  source: CommentSource;
  ctx: CommentContext;
  filter: CommentFilter;
  render: (row: CommentItem) => ReactNode;
}) {
  const run = useRequest();
  const [expanded, setExpanded] = useState(false),
    section = useRef<HTMLElement>(null);
  const first = thread.replies;
  const query = useInfiniteQuery({
    queryKey: [
      "replies",
      ctx.contentId,
      ctx.viewer?.id,
      ctx.viewer?.role,
      ctx.authorId,
      thread.root.id,
      filter,
      first.length,
      batch,
    ],
    enabled: expanded && first.length < thread.replyCount,
    initialPageParam: first.length,
    queryFn: ({ pageParam, signal }) =>
      run("读取回复", s => source.replies(ctx, thread.root.id, filter, pageParam, batch, s), {signal, read:true}),
    getNextPageParam: (page) => page.next ?? undefined,
  });
  const replies = expanded
    ? [
        ...new Map(
          [...first, ...(query.data?.pages.flatMap((p) => p.items) ?? [])].map(
            (r) => [r.id, r],
          ),
        ).values(),
      ]
    : first;
  return (
    <article ref={section} className={s.thread}>
      {filter.authorOnly && thread.root.user.id !== ctx.authorId ? (
        <small>作者在此楼的回复</small>
      ) : (
        render(thread.root)
      )}
      {(replies.length > 0 || thread.replyCount > 0) && (
        <div className={s.replies}>
          {replies.map((row) => (
            <div key={row.id}>{render(row)}</div>
          ))}
          {replies.length < thread.replyCount && (
            <button
              type="button"
              disabled={query.isFetching}
              onClick={() => {
                if (!expanded) {
                  setExpanded(true);
                } else if (query.isError && !query.data) {
                  void query.refetch();
                } else void query.fetchNextPage();
              }}
            >
              {query.isError
                ? "重试加载回复"
                : query.isFetching
                  ? "加载中…"
                  : "查看更多回复（剩余 " +
                    (thread.replyCount - replies.length) +
                    " 条）"}
            </button>
          )}
          {expanded && thread.replyCount > preview && (
            <button
              onClick={() => {
                setExpanded(false);
                section.current?.scrollIntoView({ block: "start" });
              }}
            >
              收起回复
            </button>
          )}
        </div>
      )}
    </article>
  );
}
type EditorTarget = { row: CommentItem; mode: "edit" | "reply" };
type Prompt =
  | { type: "delete" | "tree" | "report"; row: CommentItem; count: number }
  | { type: "ban" }
  | { type: "photo" | "copy"; value: string };
export function CommentSection(props: CommentSectionProps) {
  const [mock] = useState(() => createCommentMockSource({ initialComments: props.initialComments }));
  const source = props.source ?? mock;
  // 数据源替换时一起丢弃旧查询、草稿与弹窗，避免展示上个数据源的内容。
  const [session, setSession] = useState({ source, id: 0 });
  if (session.source !== source) setSession({ source, id: session.id + 1 });
  return <CommentSession key={session.id} options={props} source={source} />;
}
function CommentSession({
  options: props,
  source,
}: {
  options: CommentSectionProps;
  source: CommentSource;
}) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { networkMode:"always", retry: false, staleTime: 0, refetchOnWindowFocus: false },
          mutations: { networkMode:"always", retry: false },
        },
      }),
  );
  const [drafts] = useState(() => new Map<string, Draft>());
  useEffect(() => () => client.clear(), [client]);
  // 接入业务数据源时，不能用演示账号或作品作者填补缺失的会话信息。
  const demo = "isMock" in source && source.isMock === true;
  const viewer = props.viewer === undefined ? (demo ? demoViewer : null) : props.viewer;
  const ctx: CommentContext = {
    viewer,
    contentId: props.contentId ?? (demo ? "coast-04" : ""),
    authorId: props.authorId ?? (demo ? "1001" : ""),
    editMinutes: bounded(props.editMinutes, 15, 0, 10080),
    slowSeconds: bounded(props.slowSeconds, 0, 0, 86400),
    sharedInterval: props.sharedInterval !== false,
    readOnly: !!props.readOnly,
  };
  const scope = JSON.stringify([
    ctx.contentId,
    viewer?.id,
    viewer?.role,
    ctx.authorId,
  ]);
  return (
    <QueryClientProvider client={client}>
      <Discussion
        key={scope}
        options={props}
        source={source}
        ctx={ctx}
        drafts={drafts}
      />
    </QueryClientProvider>
  );
}
function Discussion({
  options: o,
  source,
  ctx,
  drafts,
}: {
  options: CommentSectionProps;
  source: CommentSource;
  ctx: CommentContext;
  drafts: Map<string, Draft>;
}) {
  const run = useRequest();
  const client = useQueryClient();
  useEffect(
    () =>
      source.subscribe?.((id) => {
        if (id === ctx.contentId) void client.invalidateQueries();
      }),
    [source, client, ctx.contentId],
  );
  const [filter, setFilter] = useState(initialFilter),
    [input, setInput] = useState(""),
    [target, setTarget] = useState<EditorTarget | null>(null),
    [prompt, setPrompt] = useState<Prompt | null>(null);
  const [panel, setPanel] = useState(""),
    [open, setOpen] = useState(true),
    [writing, setWriting] = useState(true),
    [toast, setToast] = useState(""),
    [reason, setReason] = useState("骚扰辱骂"),
    [appeal, setAppeal] = useState(""),
    [now, setNow] = useState(Date.now);
  const root = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    editor = useRef<HTMLDivElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    loginTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hashPrefix = "#comment=" + encodeURIComponent(ctx.contentId) + "/";
  function hashId() {
    try {
      return location.hash.startsWith(hashPrefix)
        ? decodeURIComponent(location.hash.slice(hashPrefix.length))
        : null;
    } catch {
      return null;
    }
  }
  const [located, setLocated] = useState<string | null>(
    () => o.initialCommentId ?? hashId(),
  );
  useEffect(() => {
    const change = () => setLocated(hashId());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [hashPrefix]);
  const [previousInitial, setPreviousInitial] = useState(o.initialCommentId);
  if (previousInitial !== o.initialCommentId) {
    setPreviousInitial(o.initialCommentId);
    setLocated(o.initialCommentId ?? null);
  }
  useEffect(() => {
    const id = setTimeout(() => {
      setFilter((f) =>
        f.search === input.trim() ? f : { ...f, search: input.trim() },
      );
    }, 180);
    return () => clearTimeout(id);
  }, [input]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(loginTimer.current);
    },
    [],
  );
  const notify = (v: string) => {
    clearTimeout(timer.current);
    setToast(v);
    timer.current = setTimeout(() => setToast(""), 3500);
  };
  const scope = [ctx.contentId, ctx.viewer?.id, ctx.viewer?.role, ctx.authorId];
  const pageSize = bounded(o.pageSize, 6),
    preview = bounded(o.replyPreview, 2, 0),
    batch = bounded(o.replyPageSize, 20);
  const list = useInfiniteQuery({
    queryKey: ["threads", ...scope, filter, pageSize, preview],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      run("读取评论", s => source.list(ctx, filter, pageParam, pageSize, preview, s), {signal, read:true}),
    getNextPageParam: (page) => page.next ?? undefined,
    enabled: !located,
  });
  const activity = useQuery({
    queryKey: ["activity", ...scope, ctx.slowSeconds, ctx.sharedInterval],
    queryFn: ({ signal }) => run("读取动态", s => source.activity(ctx, s), {signal, read:true}),
    enabled: !!ctx.viewer,
  });
  const focus = useQuery({
    queryKey: ["locate", ...scope, located, preview],
    enabled: !!located,
    queryFn: ({ signal }) => run("查看评论", s => source.locate(ctx, located!, preview, s), {signal, read:true}),
  });
  useEffect(() => {
    if (!located || !focus.data || !open) return;
    const node = Array.from(
      root.current?.querySelectorAll<HTMLElement>("[data-comment-id]") ?? [],
    ).find((n) => n.dataset.commentId === located);
    node?.scrollIntoView({ block: "nearest" });
  }, [located, focus.data, open]);
  const next = list.fetchNextPage;
  const load = useCallback(() => {
    void next();
  }, [next]);
  const lazy =
    !located &&
    o.loading !== "manual" &&
    typeof IntersectionObserver !== "undefined";
  const sentinel = useEnd(
    load,
    open && lazy && !!list.hasNextPage && !list.isFetching && !list.isError,
  );
  const mutation = useMutation({
    mutationFn: (cmd: CommentCommand) => run("发布或操作评论", s => source.act(ctx, cmd, s), {}),
    onSettled: () => client.invalidateQueries(),
  });
  async function act(cmd: CommentCommand) {
    try {
      const receipt = await mutation.mutateAsync(cmd);
      return { id: receipt ? receipt.id : undefined };
    } catch (err) {
      notify(failure(err));
      return false;
    }
  }
  const until = ctx.viewer?.ban?.until ?? 0;
  const nextTime =
    target?.mode === "edit"
      ? 0
      : (activity.data?.nextPostAt[target ? "reply" : "main"] ?? 0);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (time >= until) setPrompt((p) => (p?.type === "ban" ? null : p));
      const left = Math.max(until, nextTime) - time;
      if (left > 0) id = setTimeout(tick, Math.min(left, 1000));
    }
    id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, [until, nextTime]);
  useEffect(() => {
    if (prompt && !dialog.current?.open) dialog.current?.showModal();
    if (!prompt && dialog.current?.open) dialog.current.close();
  }, [prompt]);
  function guard(write = false) {
    if (!ctx.viewer) {
      notify("您还未登录，请先登录");
      clearTimeout(loginTimer.current);
      loginTimer.current = setTimeout(() => {
        if (o.onLogin) {
          o.onLogin();
          return;
        }
        try {
          const url = new URL(o.loginUrl || "/login", window.location.href);
          if (url.protocol !== "https:" && url.protocol !== "http:")
            throw Error();
          window.location.assign(url.href);
        } catch {
          notify("登录地址无效");
        }
      }, 600);
      return false;
    }
    if (write && until > Date.now()) {
      setAppeal("");
      setPrompt({ type: "ban" });
      return false;
    }
    return true;
  }
  async function current(row: CommentItem) {
    try {
      const thread = await run("查看评论", s => source.locate(ctx, row.id, preview, s), {read:true}),
        value =
          thread?.root.id === row.id
            ? thread.root
            : thread?.replies.find((r) => r.id === row.id);
      if (value && !value.removed) return thread;
      notify(value?.removed ?? "该评论已移除或无法查看");
      await client.invalidateQueries();
      return null;
    } catch (err) {
      notify(failure(err));
      return null;
    }
  }
  async function action(op: RowAction, row: CommentItem, value?: string) {
    if (op === "photo") {
      setPrompt({ type: "photo", value: value! });
      return;
    }
    if (op === "context") {
      setPanel("");
      setLocated(row.id);
      return;
    }
    if (op === "link") {
      try {
        const url =
          o.linkFor?.(ctx.contentId, row.id) ??
          location.href.split("#")[0] + hashPrefix + encodeURIComponent(row.id);
        try {
          await navigator.clipboard.writeText(url);
          notify("评论链接已复制");
        } catch {
          setPrompt({ type: "copy", value: url });
        }
      } catch (err) {
        notify(failure(err));
      }
      return;
    }
    if (!guard(op === "reply" || op === "edit")) return;
    if (op === "tree" && row.removed) {
      const thread = await run("查看评论", s => source.locate(ctx, row.id, 0, s), {read:true});
      if (thread)
        setPrompt({
          type: "tree",
          row,
          count: thread.removalReplyCount ?? thread.replyCount,
        });
      else notify("讨论已移除");
      return;
    }
    const thread = await current(row);
    if (!thread) return;
    if (op === "reply" || op === "edit") {
      setTarget({ row, mode: op });
      setWriting(true);
      requestAnimationFrame(() => {
        editor.current?.scrollIntoView({ block: "nearest" });
        editor.current?.querySelector("textarea")?.focus();
      });
      return;
    }
    if (op === "delete" || op === "tree" || op === "report") {
      setReason("骚扰辱骂");
      setPrompt({
        type: op,
        row,
        count: thread.removalReplyCount ?? thread.replyCount,
      });
      return;
    }
    if (op === "like" || op === "dislike") {
      const vote = op === "like" ? 1 : -1;
      await act({
        type: "vote",
        id: row.id,
        value: row.vote === vote ? 0 : vote,
      });
      return;
    }
    if (op === "mute") {
      if (await act({ type: "mute", userId: row.user.id }))
        notify("已屏蔽 " + row.user.name);
      return;
    }
    await act({ type: "review", id: row.id, approve: op === "approve" });
  }
  const personal = !isStaff(ctx.viewer) && ctx.viewer?.id !== ctx.authorId;
  async function confirm() {
    if (!prompt || !guard()) return;
    if (prompt.type === "ban") {
      if (!appeal.trim()) return;
      try {
        if (o.onAppeal) await o.onAppeal(appeal.trim());
        else if (!(await act({ type: "appeal", reason: appeal.trim() })))
          return;
        notify("申诉已提交");
        setPrompt(null);
      } catch (err) {
        notify(failure(err));
      }
      return;
    }
    if (
      prompt.type === "report" ||
      prompt.type === "delete" ||
      prompt.type === "tree"
    ) {
      const cmd: CommentCommand =
        prompt.type === "report"
          ? { type: "report", id: prompt.row.id, reason }
          : {
              type: "delete",
              id: prompt.row.id,
              scope:
                prompt.type === "tree"
                  ? "thread"
                  : personal
                    ? "personal"
                    : "single",
              expectedReplies: prompt.count,
            };
      if (await act(cmd))
        notify(prompt.type === "report" ? "举报已提交" : "已移除");
      setPrompt(null);
    }
  }
  const min = Math.max(0, Math.ceil((until - now) / 60000)),
    wait = Math.max(0, Math.ceil((nextTime - now) / 1000));
  const key = JSON.stringify([
    ctx.contentId,
    ctx.viewer?.id,
    target?.mode,
    target?.row.id,
  ]);
  const initial = () =>
    drafts.get(key) ??
    newDraft(
      target?.mode === "edit"
        ? (target.row.editDraft ?? target.row)
        : undefined,
    );
  const rules = {
    maxCount: 6,
    ...o.media,
    ...(target?.mode === "reply" || target?.row.parentId
      ? { maxCount: 3, ...o.media, ...o.replyMedia }
      : {}),
  };
  const threads = located
    ? focus.data
      ? [focus.data]
      : []
    : (list.data?.pages.flatMap((p) => p.items) ?? []);
  const rowView = (row: CommentItem) => (
    <CommentRow
      row={row}
      ctx={ctx}
      options={o}
      focus={row.id === located}
      search={!!(filter.search || filter.authorOnly)}
      onAction={(op, row, v) => {
        void action(op, row, v).catch((err) => notify(failure(err)));
      }}
    />
  );
  function togglePanel(name: string) {
    if (guard()) setPanel(panel === name ? "" : name);
  }
  const pending = located ? focus.isPending : list.isPending,
    error = located ? focus.isError : list.isError;
  function emptyMessage() {
    if (located) return "该评论已移除或无法查看";
    if (filter.search || filter.authorOnly) return o.noResultsText?.trim() || "没有匹配的评论或回复";
    if (ctx.readOnly || until > now) return "暂无评论";
    return o.emptyText?.trim() || defaultCommentEmptyText;
  }
  return (
    <section
      ref={root}
      aria-label="评论区"
      className={s.section}
      data-layout={o.layout ?? "inline"}
      style={
        {
          "--cc-accent": o.accent,
          "--cc-radius": o.radius === undefined ? undefined : o.radius + "px",
        } as CSSProperties
      }
    >
      <header>
        <span className={s.mark}>
          <MessageOutlined aria-hidden />
        </span>
        <div>
          <small>{o.title ?? "讨论区"}</small>
          <h2>
            评论
            {!located && list.data && (
              <small>
                {filter.search ? "匹配 " : "共 "}
                {list.data.pages[0].total} 条讨论
              </small>
            )}
          </h2>
        </div>
        {o.layout === "sheet" && (
          <button aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "收起评论面板" : "打开评论面板"}
          </button>
        )}
      </header>
      {open && (
        <div className={s.body}>
          <div className={s.search}>
            <input
              type="search"
              aria-label="搜索评论"
              placeholder="搜昵称、用户 ID 或评论内容"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setLocated(null);
              }}
            />
            <select
              aria-label="评论排序"
              value={filter.sort}
              onChange={(e) => {
                setLocated(null);
                setFilter({
                  ...filter,
                  sort: e.target.value as CommentFilter["sort"],
                });
              }}
            >
              <option value="hot">热门</option>
              <option value="latest">最新</option>
            </select>
          </div>
          <div className={s.tools}>
            <button
              disabled={!ctx.authorId}
              aria-pressed={filter.authorOnly}
              onClick={() => {
                setLocated(null);
                setFilter({ ...filter, authorOnly: !filter.authorOnly });
              }}
            >
              只看作者
            </button>
            <button onClick={() => togglePanel("notifications")}>
              回复通知
              {activity.data?.notifications.some((n) => !n.read)
                ? " · " +
                  activity.data.notifications.filter((n) => !n.read).length
                : ""}
            </button>
            <button onClick={() => togglePanel("muted")}>屏蔽名单</button>
            {isStaff(ctx.viewer) && (
              <button onClick={() => togglePanel("reports")}>举报复查</button>
            )}
            {!ctx.readOnly && (
              <button
                onClick={() => {
                  if (writing || guard(true)) setWriting(!writing);
                }}
              >
                {writing ? "收起输入框" : "写评论"}
              </button>
            )}
          </div>
          {panel && (
            <div className={s.pop}>
              {activity.isError ? (
                <button onClick={() => void activity.refetch()}>
                  重新加载
                </button>
              ) : activity.isPending ? (
                "加载中…"
              ) : (
                <>
                  {panel === "muted" &&
                    (activity.data.muted.length
                      ? activity.data.muted.map((u) => (
                          <button
                            key={u.id}
                            onClick={() =>
                              void act({ type: "unmute", userId: u.id })
                            }
                          >
                            取消屏蔽 · {u.name}
                          </button>
                        ))
                      : "暂无屏蔽用户")}
                  {panel === "notifications" &&
                    (activity.data.notifications.length
                      ? activity.data.notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              setLocated(n.id);
                              setPanel("");
                              void act({ type: "read", id: n.id });
                            }}
                          >
                            {n.text} · 查看
                          </button>
                        ))
                      : "暂无回复通知")}
                  {panel === "reports" &&
                    (activity.data.reports.length
                      ? activity.data.reports.map((r, i) => (
                          <div key={i}>
                            {r.reason} · {r.text}{" "}
                            {["保留", "移除"].map((v, n) => (
                              <button
                                key={v}
                                onClick={() =>
                                  void act({
                                    type: "resolveReport",
                                    id: r.id,
                                    remove: !!n,
                                  })
                                }
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        ))
                      : "暂无待复查举报")}
                </>
              )}
            </div>
          )}
          <div ref={editor}>
            {ctx.readOnly ? (
              <small>评论已关闭，历史讨论仍可查看。</small>
            ) : (
              writing && (
                <Composer
                  key={key}
                  initial={initial}
                  rules={rules}
                  options={o}
                  disabled={!ctx.viewer || until > now}
                  guard={() => guard(true)}
                  wait={wait}
                  notify={notify}
                  label={
                    target
                      ? (target.mode === "reply" ? "回复 @" : "编辑 · ") +
                        target.row.user.name
                      : undefined
                  }
                  cancel={() => setTarget(null)}
                  save={(d) => {
                    if (d.text || d.images.length) drafts.set(key, d);
                    else drafts.delete(key);
                  }}
                  upload={(file) => run("上传评论图片", s => source.upload(ctx, file, s), {timeoutMs:60000})}
                  send={async (d) => {
                    if (!guard(true)) return false;
                    if (target && !(await current(target.row))) {
                      setTarget(null);
                      return false;
                    }
                    const ok = await act({
                      type: "publish",
                      body: {
                        text: d.text.trim(),
                        images: d.images,
                        spoiler: !!o.spoilers && d.spoiler,
                      },
                      submissionId: d.token,
                      parentId:
                        target?.mode === "reply" ? target.row.id : undefined,
                      editId:
                        target?.mode === "edit" ? target.row.id : undefined,
                    });
                    if (ok) {
                      drafts.delete(key);
                      if (target) setLocated(ok.id ?? target.row.id);
                      else {
                        setFilter({ ...initialFilter, sort: "latest" });
                        setInput("");
                        setLocated(null);
                      }
                      setTarget(null);
                      notify("已提交");
                    }
                    return !!ok;
                  }}
                />
              )
            )}
          </div>
          {located && (
            <button onClick={() => setLocated(null)}>返回全部讨论</button>
          )}
          {pending ? (
            <p>正在加载评论…</p>
          ) : error ? (
            <button
              onClick={() => void (located ? focus.refetch() : list.refetch())}
            >
              加载失败，点击重试
            </button>
          ) : null}
          {threads.map((t) => (
            <Thread
              key={JSON.stringify([t.root.id, filter, located, batch, preview])}
              thread={t}
              preview={preview}
              batch={batch}
              source={source}
              ctx={ctx}
              filter={located ? initialFilter : filter}
              render={rowView}
            />
          ))}
          {!pending && !error && !threads.length && (located || !list.hasNextPage) && (
            <p className={s.empty} role="status">
              <MessageOutlined aria-hidden />
              {emptyMessage()}
            </p>
          )}
          {!located && list.hasNextPage && (
            <div ref={sentinel}>
              {(!lazy || list.isFetchNextPageError) && (
                <button disabled={list.isFetching} onClick={load}>
                  加载更多评论
                </button>
              )}
              {list.isFetchingNextPage && "加载中…"}
            </div>
          )}
        </div>
      )}
      {toast && (
        <div className={s.toast} role="status">
          {toast}
        </div>
      )}
      <dialog
        ref={dialog}
        className={s.dialog}
        onClose={() => setPrompt(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setPrompt(null);
        }}
      >
        <div>
          {prompt?.type === "photo" ? (
            <img src={prompt.value} alt="评论图片预览" />
          ) : prompt?.type === "copy" ? (
            <label>
              复制评论链接
              <input
                readOnly
                value={prompt.value}
                onFocus={(e) => e.target.select()}
              />
            </label>
          ) : prompt?.type === "ban" ? (
            <>
              <h3>暂时无法发言</h3>
              <p>
                由于{ctx.viewer?.ban?.reason}，你的账号已被限制发言。剩余{" "}
                {Math.floor(min / 1440)} 天 {Math.floor((min % 1440) / 60)} 小时{" "}
                {min % 60} 分钟。可以提交申诉，或等待封禁到期后再发言。
              </p>
              <label>
                申诉说明
                <textarea
                  value={appeal}
                  onChange={(e) => setAppeal(e.target.value)}
                />
              </label>
            </>
          ) : prompt?.type === "report" ? (
            <label>
              举报原因
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {["骚扰辱骂", "广告引流", "其他违规"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ) : prompt?.type === "tree" ? (
            <p>对所有人移除整个讨论及其 {prompt.count} 条回复？</p>
          ) : prompt?.type === "delete" ? (
            <p>
              {personal ? "仅对你隐藏这条评论？" : "对所有用户移除这条评论？"}{" "}
              楼内其他回复会保留。
            </p>
          ) : null}
          <div className={s.tools}>
            <button onClick={() => setPrompt(null)}>关闭</button>
            {prompt &&
              ["ban", "report", "delete", "tree"].includes(prompt.type) && (
                <button
                  className={s.primary}
                  disabled={
                    mutation.isPending ||
                    (prompt.type === "ban" && !appeal.trim())
                  }
                  onClick={() => void confirm()}
                >
                  {prompt.type === "ban" ? "提交申诉" : "确认"}
                </button>
              )}
          </div>
        </div>
      </dialog>
    </section>
  );
}
