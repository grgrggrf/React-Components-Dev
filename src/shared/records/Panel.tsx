import { createRecordId } from "./createRecordId";
import { useEffect, useEffectEvent, useState, type ReactNode, type CSSProperties } from "react";
import { useRequest } from "../network/context";
import { networkError, RequestError } from "../../utils/network/request";
import "./panel.css";
import { failureText } from "./failure";

export interface Operation {
  signal: AbortSignal;
  requestId: string;
}
export interface RecordsProps<T> {
  /** 本地初始值。远程模式下 load 优先。 */
  items?: readonly T[];
  load?: (signal: AbortSignal) => Promise<readonly T[]>;
  emptyText?: string;
  accent?: string;
  compact?: boolean;
}
export interface EditableProps<T> extends RecordsProps<T> {
  save?: (next: T[], operation: Operation) => Promise<T[] | void>;
  check?: (operation: Operation) => Promise<boolean>;
}
export interface Editor<T> {
  rows: readonly T[];
  commit: (next: T[], after?: () => void) => void;
  busy: boolean;
}
interface Props<T> extends EditableProps<T> {
  children: (editor: Editor<T>) => ReactNode;
  validate: (item: T) => boolean;
  allowEmpty?: boolean;
  hideEmpty?: boolean;
}

export function Panel<T>({
  items,
  load,
  save,
  check,
  children,
  validate,
  emptyText,
  allowEmpty,
  hideEmpty,
  compact,
  accent,
}: Props<T>) {
  const run = useRequest();
  const [snapshot, setSnapshot] = useState<readonly T[] | undefined>();
  const [revision, reload] = useState(0);
  const [loading, setLoading] = useState(Boolean(load));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<{ next: T[]; id: string; after?: () => void; uncertain: boolean }>();
  const [inflight] = useState(() => new Set<string>());
  const [local] = useState(() => new Set<string>());
  const rows = snapshot ?? items ?? [];
  const valid = Array.isArray(rows) && rows.every((row) => row && typeof row === "object" && validate(row));
  const validateItem = useEffectEvent(validate);
  useEffect(() => {
    if (!load) return;
    const cancel = new AbortController();
    const signal = cancel.signal;
    run("加载数据", load, { read: true, signal })
      .then((result) => {
        if (signal.aborted) return;
        if (
          !Array.isArray(result) ||
          !result.every((row) => row && typeof row === "object" && validateItem(row))
        )
          throw new RequestError("invalid");
        setSnapshot(result);
        setError("");
      })
      .catch((e) => {
        if (!signal.aborted) setError(failureText(e));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => cancel.abort();
  }, [load, revision, run]);
  function refresh() {
    setLoading(true);
    setError("");
    reload((n) => n + 1);
  }
  // 同一次提交沿用标识。回执丢失后优先查状态，不能把超时当成写入失败。
  async function submit(next: T[], after?: () => void, id: string = createRecordId(), verify = false) {
    if (inflight.size) return;
    inflight.add(id);
    setSaving(true);
    setError("");
    let uncertain = verify;
    try {
      let result = next;
      if (verify) {
        const done = await run(
          "核对结果",
          (signal) => (check ? check({ signal, requestId: id }) : local.has(id)),
          { read: true },
        );
        if (!done) {
          uncertain = false;
          throw new Error("尚未确认提交成功，请核对后重试");
        }
      } else {
        const response = await run("保存数据", async (signal) => {
          if (save) return save(next, { signal, requestId: id });
          local.clear();
          local.add(id);
        });
        if (response !== undefined) {
          if (!Array.isArray(response) || !response.every((row) => row && validate(row)))
            throw new RequestError("invalid");
          result = response;
        }
      }
      setPending(undefined);
      setSnapshot(result);
      after?.();
    } catch (e) {
      const code = networkError(e)?.code;
      uncertain = uncertain || ["lost", "network", "timeout", "invalid"].includes(String(code));
      setError(failureText(e));
      setPending({ next, id, after, uncertain });
    } finally {
      setSaving(false);
      inflight.delete(id);
    }
  }
  const busy = loading || saving || !!pending;
  const empty = !rows.length;
  return (
    <section
      className="rc-records"
      data-density={compact ? "compact" : "regular"}
      aria-busy={loading || saving}
      style={{ "--rc-accent": accent } as CSSProperties}
    >
      {loading && <p role="status">加载中…</p>}
      {saving && <p role="status">正在处理…</p>}
      {error && (
        <div className="rc-alert" role="alert">
          {error}
          {pending ? (
            <div className="rc-row">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  submit(pending.next, pending.after, pending.id, pending.uncertain && (!save || !!check))
                }
              >
                {pending.uncertain && (!save || check) ? "核对结果" : "重试提交"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setPending(undefined);
                  setError("");
                  if (load) refresh();
                }}
              >
                {load ? "重新核对数据" : "返回编辑"}
              </button>
            </div>
          ) : (
            <button type="button" onClick={refresh}>
              重试
            </button>
          )}
        </div>
      )}
      {!valid ? (
        <div role="alert">数据格式有误</div>
      ) : (
        (!load || snapshot !== undefined) && (
          <>
            {empty && !hideEmpty && (
              <p className="rc-empty" role="status">
                {emptyText || "暂无数据"}
              </p>
            )}
            {(!empty || allowEmpty) && (
              <div className="rc-stack" inert={busy}>
                {children({
                  rows,
                  busy,
                  commit: (next, after) => {
                    if (!busy) void submit(next, after);
                  },
                })}
              </div>
            )}
          </>
        )
      )}
    </section>
  );
}
