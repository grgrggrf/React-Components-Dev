import { useEffectEvent, useEffect, useRef, useState } from "react";
import { Button } from "antd";
import { useRequest } from "../../shared/network/context";
import { normalizeRating } from "../../utils/normalizeRating/normalizeRating";
import { RequestError } from "../../utils/network/request";
import { createRatingMock, validateRating, type RatingSource, type RatingSnapshot } from "./source";
import { Rating } from "./Rating";
import type { RatingProps } from "./Rating";

export type RatingPublisherProps = Omit<RatingProps, "value" | "summary"> & {
  source: RatingSource | "mock";
  /** 仅用于内置 Mock，首次发布从 0 人开始统计。 */
  mockEmpty?: boolean;
  /** 五分制 Mock 中其他用户在 1 至 5 分各档的人数。 */
  mockStarCounts?: readonly number[];
  /** 隐藏分布时继续保留当前的评分数据。 */
  showDistribution?: boolean;
  emptyBandText?: string;
  emptyText?: string;
  timeoutMs?: number;
  readRetries?: number;
  onPublished?: (snapshot: RatingSnapshot) => void;
};

export function RatingPublisher(props: RatingPublisherProps) {
  const max =
    props.shape === "face" || !Number.isFinite(props.count)
      ? 5
      : Math.min(10, Math.max(1, Math.round(props.count ?? 5)));
  const [session, setSession] = useState({ source: props.source, id: 0 });
  if (session.source !== props.source) setSession({ source: props.source, id: session.id + 1 });
  const empty = props.source === "mock" && !!props.mockEmpty;
  const counts = props.source === "mock" && max === 5 ? props.mockStarCounts : undefined;
  // 仅当样本内容变化时重建会话，避免父组件传入内联数组时重置已发布的评分。
  return <Publisher key={JSON.stringify([session.id, max, empty, counts])} {...props} mockStarCounts={counts} max={max} />;
}

function Publisher({
  source,
  max,
  mockEmpty,
  mockStarCounts,
  showDistribution = true,
  emptyBandText,
  emptyText,
  defaultValue = 0,
  timeoutMs,
  readRetries,
  onPublished,
  ...appearance
}: RatingPublisherProps & { max: number }) {
  const [mock] = useState(() => createRatingMock(max, mockEmpty, mockStarCounts));
  const api = source === "mock" ? mock : source;
  const run = useRequest();
  const [snapshot, setSnapshot] = useState<RatingSnapshot>();
  const [draft, setDraft] = useState(defaultValue);
  const step = appearance.allowHalf && appearance.shape !== "face" && appearance.shape !== "number" ? 0.5 : 1;
  const selected = normalizeRating(draft, max, step);
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState("");
  const [unknown, setUnknown] = useState(false);
  const pending = useRef<{ score: number; requestId: string } | null>(null);
  const active = useRef<AbortController | null>(null);
  const execute = async (action: "load" | "publish" | "check", score = 0) => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const write = action === "publish";
    const checking = action === "check";
    setBusy(true);
    setNote("");
    let confirmed: RatingSnapshot | undefined;
    try {
      if (write && pending.current?.score !== score) {
        const requestId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
        pending.current = { score, requestId };
      }
      const command = pending.current;
      const data = validateRating(
        await run(
          write ? "发布评分" : checking ? "核对评分" : "读取评分",
          (s) => (write && command ? api.publish(command, s) : api.load(s)),
          { signal, timeoutMs, read: !write, retries: readRetries },
        ),
        max,
      );
      if (signal.aborted) return;
      setSnapshot(data);
      setUnknown(false);
      if (action === "load") {
        setDraft(data.mine || defaultValue);
      } else if (
        command &&
        data.mine === command.score &&
        (!data.lastRequestId || data.lastRequestId === command.requestId)
      ) {
        pending.current = null;
        setDraft(data.mine);
        setNote(checking ? "已确认评分发布成功" : "评分发布成功");
        confirmed = data;
      } else {
        setNote("尚未查到本次记录，可使用原提交编号重试。");
      }
    } catch (error) {
      if (signal.aborted) return;
      const uncertain =
        checking ||
        (write &&
          (!(error instanceof RequestError) ||
            (error.code === "offline"
              ? !!error.cause
              : typeof error.code !== "number" || ![400, 401, 403, 404, 409, 413, 429].includes(error.code))));
      setUnknown(uncertain);
      setNote(
        (error instanceof RequestError ? error.message : "请求失败。") +
          (uncertain ? "请先核对发布结果。" : write ? "已保留所选分值。" : ""),
      );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
    if (confirmed) onPublished?.(confirmed);
  };
  const start = useEffectEvent(() => {
    if (!snapshot) void execute("load");
    else if ((pending.current && busy) || unknown) void execute("check");
  });

  useEffect(() => {
    start();
    const recover = () => start();
    window.addEventListener("online", recover);
    return () => {
      window.removeEventListener("online", recover);
      active.current?.abort();
      active.current = null;
    };
  }, []);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12, justifyItems: "start" }} aria-busy={busy}>
      {snapshot && (
        <>
          <Rating summary={{ ...snapshot, starCounts: showDistribution ? snapshot.starCounts : undefined, emptyText, emptyBandText }} />
          <Rating
            {...appearance}
            disabled={busy || unknown || appearance.disabled}
            value={selected}
            onChange={(score) => {
              pending.current = null;
              setDraft(score);
              setNote("");
              appearance.onChange?.(score);
            }}
          />
          {!appearance.readOnly && (
            <Button
              aria-label={unknown ? "检查发布结果" : "发布评分"}
              loading={busy}
              disabled={appearance.disabled || !selected || (!unknown && selected === snapshot.mine)}
              onClick={() => void execute(unknown ? "check" : "publish", selected)}
            >
              {unknown ? "检查发布结果" : "发布评分"}
            </Button>
          )}
        </>
      )}
      {!snapshot && !busy && <Button onClick={() => void execute("load")}>重新加载评分</Button>}
      <span role="status">{busy ? "请求中…" : note}</span>
    </div>
  );
}
