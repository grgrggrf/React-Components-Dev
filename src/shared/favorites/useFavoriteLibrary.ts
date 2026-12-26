import { useEffect, useRef, useState } from "react";
import { useRequest } from "../network/context";
import { createRecordId } from "../records/createRecordId";
import { failureText } from "../records/failure";
import { RequestError, networkError } from "../../utils/network/request";
import { emptyFavorites, FavoriteInputError, validFavorites } from "./model";
import type { FavoriteAction, FavoriteCommand, FavoriteData, FavoriteSource } from "./model";

type Write = { command: FavoriteCommand; message: string; done?: () => void };
type Problem = { write: Write; check: boolean; error: string; conflict?: boolean };
type Snapshot = { source: FavoriteSource; data?: FavoriteData; error?: string };
type Success = { message: string; undo?: string };

/** 一个账号使用一个稳定的 source。按钮、选择器和列表通过此返回值共享数据。 */
export function useFavoriteLibrary(source: FavoriteSource, timeoutMs = 10000) {
  const run = useRequest();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [blank] = useState(emptyFavorites);
  const [revision, refresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [success, setSuccess] = useState<Success>();
  const active = useRef<AbortController | null>(null);
  const current = source === snapshot?.source ? snapshot : undefined;
  const data = current?.data ?? blank;
  const loading = !current;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setSaving(false);
    setProblem(undefined);
    setSuccess(undefined);
    setSnapshot(undefined);
    void run("加载数据", s => source.load(s), { signal, timeoutMs, read: true })
      .then(result => {
        if (!validFavorites(result)) throw new RequestError("invalid");
        if (!signal.aborted) setSnapshot({ source, data: result });
      })
      .catch(reason => { if (!signal.aborted) setSnapshot({ source, error: failureText(reason) }); });
    return () => {
      controller.abort();
      active.current?.abort();
      active.current = null;
    };
  }, [source, revision, run, timeoutMs]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(undefined), 6000);
    return () => clearTimeout(timer);
  }, [success]);

  async function submit(write: Write, checking = false) {
    if (active.current || !current?.data) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const { command } = write;
    setSuccess(undefined);
    setSaving(true);
    setProblem(undefined);
    try {
      const receipt = checking
        ? await run("核对结果", s => source.check(command.requestId, s), { signal, timeoutMs, read: true })
        : await run("保存数据", s => source.save(command, s), { signal, timeoutMs });
      if (signal.aborted) return;
      if (receipt === "pending" || receipt === "missing") {
        setProblem({ write, check: receipt === "pending", error: receipt === "pending" ? "仍在处理中，请稍后核对。" : "服务端确认尚未执行，可以重试。" });
        return;
      }
      if (!receipt || receipt.requestId !== command.requestId || !validFavorites(receipt.data) ||
          receipt.data.revision <= command.revision) throw new RequestError("invalid");
      setSnapshot({ source, data: receipt.data });
      setSuccess({ message: write.message, undo: command.action.type === "undo" ? undefined : command.requestId });
    } catch (reason) {
      if (signal.aborted) return;
      const code = networkError(reason)?.code;
      const uncertain = checking || (!(reason instanceof FavoriteInputError) &&
        (code === undefined || ["lost", "network", "timeout", "invalid"].includes(String(code))));
      setProblem({ write, check: uncertain, conflict: !checking && code === 409, error: failureText(reason) });
      return;
    } finally {
      if (active.current === controller) {
        active.current = null;
        setSaving(false);
      }
    }
    write.done?.();
  }
  function commit(action: FavoriteAction, message: string, done?: () => void) {
    if (problem) return;
    void submit({ command: { action, revision: data.revision, requestId: createRecordId() }, message, done });
  }
  function undo() {
    if (!success?.undo || problem) return;
    const action = { type: "undo" as const, previousRequestId: success.undo };
    void submit({ command: { action, revision: data.revision, requestId: createRecordId() }, message: "已撤销上一步操作" });
  }
  function retry() {
    if (problem && !problem.conflict) void submit(problem.write, problem.check);
    else if (!active.current) refresh(n => n + 1);
  }
  function dismiss() {
    setSuccess(undefined);
    if (!problem?.check && !problem?.conflict) setProblem(undefined);
  }
  return {
    data, loading, saving, loadError: current?.error, success, commit, retry, dismiss, undo,
    blocked: loading || saving || !!problem || !!current?.error,
    error: problem?.error, verify: problem?.check, conflict: problem?.conflict,
  };
}

export type FavoriteLibrary = ReturnType<typeof useFavoriteLibrary>;
