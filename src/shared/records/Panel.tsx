import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import { useRequest } from "../network/context";
import { RequestError } from "../../utils/network/request";
import { createRecordId } from "./createRecordId";
import { failureText } from "./failure";
import { useRecordScopeKey } from "./useRecordScopeKey";
import { resolveCheck, uncertainWrite, validRows, type RecordCheckResult } from "./receipt";
import "./panel.css";

export type { RecordCheckResult } from "./receipt";

export interface Operation {
  signal: AbortSignal;
  requestId: string;
}
export interface RecordsProps<T> {
  /** 同一加载器切换租户、账号或业务对象时，请同步切换这个稳定标识。 */
  scopeKey?: string | number;
  /** 本地初始值。远程模式下 load 优先。 */
  items?: readonly T[];
  load?: (signal: AbortSignal) => Promise<readonly T[]>;
  emptyText?: string;
  accent?: string;
  compact?: boolean;
}
export interface EditableProps<T> extends RecordsProps<T> {
  save?: (next: T[], operation: Operation) => Promise<T[] | void>;
  check?: (operation: Operation) => Promise<RecordCheckResult<T>>;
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

type Change<T> = { next: T[]; id: string; after?: () => void };
type Recovery = "save" | "check" | "refresh" | "manual";
const recoveryLabels: Record<Recovery, string> = {
  save: "重试提交",
  check: "核对结果",
  refresh: "重新获取结果",
  manual: "已核实未提交，重试",
};

export function Panel<T>(props: Props<T>) {
  return <RecordPanel key={useRecordScopeKey(props)} {...props} />;
}

function RecordPanel<T>({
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
  const [submittedOnly, setSubmittedOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<{ change: Change<T>; action: Recovery }>();
  const active = useRef<AbortController | null>(null);
  const localId = useRef<string | undefined>(undefined);
  const rows = snapshot ?? (load ? [] : items ?? []);
  const valid = validRows(rows, validate);
  const validateItem = useEffectEvent(validate);
  const readRows = useEffectEvent((source: NonNullable<Props<T>["load"]>, signal: AbortSignal) =>
    run("加载数据", source, { read: true, signal }),
  );

  // 切换记录时同步停止等待写入和核对。即使数据源忽略取消，也不再调用旧表单的完成回调。
  useLayoutEffect(() => () => active.current?.abort(), []);

  useEffect(() => {
    if (!load) return;
    const cancel = new AbortController();
    const signal = cancel.signal;
    readRows(load, signal)
      .then((result) => {
        if (signal.aborted) return;
        if (!validRows<T>(result, (row) => validateItem(row))) throw new RequestError("invalid");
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
  }, [load, revision]);
  function refresh() {
    setLoading(true);
    setError("");
    reload((n) => n + 1);
  }

  async function submit(change: Change<T>, action: Exclude<Recovery, "manual"> = "save") {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const { next, id, after } = change;
    setSaving(true);
    setSubmittedOnly(false);
    setError("");
    let result: readonly T[] = next;
    let step = action;
    let saveStarted = false;
    try {
      if (step === "save") {
        const response = await run(
          "保存数据",
          async (s) => {
            if (save) {
              saveStarted = true;
              return save(next, { signal: s, requestId: id });
            }
            localId.current = id;
          },
          { signal },
        );
        if (signal.aborted) return;
        if (response !== undefined) {
          if (!validRows(response, validate)) throw new RequestError("invalid");
          result = response;
        }
      } else if (step === "check") {
        const receipt = await run<RecordCheckResult<T>>(
          "核对结果",
          (s) => {
            if (check) return check({ signal: s, requestId: id });
            if (localId.current === id) return true;
            throw new RequestError("invalid");
          },
          { read: true, signal },
        );
        if (signal.aborted) return;
        const outcome = resolveCheck(receipt, id, validate);
        if (outcome === "pending" || outcome === "missing") {
          setPending({ change, action: outcome === "pending" ? "check" : "save" });
          setError(outcome === "pending" ? "操作仍在处理中，请稍后再次核对。" : "已确认未提交，可用原请求编号重试。");
          return;
        }
        if (outcome === "confirmed") {
          // 演示写入只在本地生效，不能重新读取工作台的初始样本。
          if (save && load) step = "refresh";
          else if (save) setSubmittedOnly(true);
        } else {
          result = outcome;
        }
      }
      if (step === "refresh") {
        if (!load) throw new RequestError("invalid");
        result = await run("加载数据", load, { read: true, signal });
        if (signal.aborted) return;
        if (!validRows(result, validate)) throw new RequestError("invalid");
      }
    } catch (e) {
      if (signal.aborted) return;
      let recovery: Recovery = step;
      if (step === "save" && (save ? uncertainWrite(e, saveStarted) : localId.current === id)) {
        recovery = save && !check ? "manual" : "check";
      }
      setPending({ change, action: recovery });
      const reason = failureText(e);
      if (recovery === "refresh") setError("已提交，获取最新结果失败。" + reason + " 无需再次提交。");
      else if (recovery === "manual") setError(reason + " 提交结果未知，请先在业务系统核对。");
      else if (recovery === "check") setError(reason + " 请先核对本次提交。");
      else setError(reason);
      return;
    } finally {
      if (!signal.aborted) {
        active.current = null;
        setSaving(false);
      }
    }
    setPending(undefined);
    setSnapshot(result);
    after?.();
  }
  const busy = loading || saving || !!pending || !!error;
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
      {submittedOnly && <p role="status">已确认提交，未返回最新记录。此处仅显示提交时的内容。</p>}
      {error && (
        <div className="rc-alert" role="alert">
          {error}
          {pending ? (
            <div className="rc-row">
              {pending.action === "manual" && <small>请求编号 {pending.change.id}</small>}
              <button
                type="button"
                disabled={saving}
                onClick={() => void submit(pending.change, pending.action === "manual" ? "save" : pending.action)}
              >
                {recoveryLabels[pending.action]}
              </button>
              {pending.action === "manual" && load ? (
                <button type="button" disabled={saving} onClick={() => void submit(pending.change, "refresh")}>
                  已核实提交，获取结果
                </button>
              ) : (pending.action === "save" || pending.action === "manual") && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setPending(undefined);
                    setError("");
                    if (load) refresh();
                  }}
                >
                  {pending.action === "manual" && "已自行核对，"}
                  {load ? "重新核对数据" : "返回编辑"}
                </button>
              )}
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
                    if (!busy) void submit({ next, after, id: createRecordId() });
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
