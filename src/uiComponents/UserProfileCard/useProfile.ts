import { useEffect, useRef, useState } from "react";
import { useRequest } from "../../shared/network/context";
import { createRecordId } from "../../shared/records/createRecordId";
import { networkError, RequestError } from "../../utils/network/request";
import { validateProfile, validateReceipt } from "./profile";
import type { ProfileAction, ProfileCommand, ProfileSnapshot, ProfileSource, UserProfileCardProps } from "./types";

const labels = { save: "保存资料", follow: "关注操作", block: "拉黑操作", message: "发送私信", report: "举报用户" };

export function useProfile(props: UserProfileCardProps, source: ProfileSource, done: (action: ProfileAction) => void) {
  const { userId, timeoutMs, readRetries, onCommitted } = props;
  const run = useRequest();
  const [profile, setProfile] = useState<ProfileSnapshot | null>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const active = useRef<AbortController | null>(null);
  const [pending, setPending] = useState<{ command: ProfileCommand; verify: boolean }>();
  const [retry, setRetry] = useState<ProfileCommand>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    run("读取资料", s => {
      if (!userId.trim()) throw new RequestError(400);
      return source.load(userId, s);
    }, { signal, timeoutMs, read: true, retries: readRetries })
      .then(value => {
        if (signal.aborted) return;
        setProfile(value === null ? null : validateProfile(value, userId));
        setError("");
      })
      .catch(reason => {
        if (!signal.aborted) setError(networkError(reason)?.message ?? "资料读取失败，请重试。");
      })
      .finally(() => {
        if (signal.aborted) return;
        setBusy(false);
        active.current = null;
      });
    return () => {
      controller.abort();
      active.current?.abort();
      active.current = null;
    };
  }, [run, source, userId, attempt, timeoutMs, readRetries]);

  function reload() {
    if (active.current) return;
    setBusy(true);
    setError("");
    setAttempt(n => n + 1);
  }

  async function execute(command: ProfileCommand, verify: boolean) {
    if (active.current || !profile) return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    setBusy(true);
    setError("");
    const { requestId, action } = command;
    let next: ProfileSnapshot;
    try {
      const result = verify
        ? await run("核对操作", s => source.check(userId, requestId, s), { signal, timeoutMs, read: true, retries: readRetries })
        : await run(labels[action.type], s => source.commit(command, s), { signal, timeoutMs });
      if (signal.aborted) return;
      if (verify && (result === "pending" || result === "missing")) {
        setPending({ command, verify: result === "pending" });
        setError(result === "pending" ? "操作仍在处理中，请稍后再次核对。" : "服务端确认未提交，可以安全重试。");
        return;
      }
      if (typeof result === "string") throw new RequestError("invalid");
      next = validateReceipt(result, userId, requestId);
      if (profile.kind !== next.kind) throw new RequestError("invalid");
    } catch (reason) {
      if (signal.aborted) return;
      const failure = networkError(reason);
      const code = failure?.code;
      // 请求发出后断线或响应损坏，不能把这次写入视作已失败。
      const unsure = verify || code === "network" || code === "timeout" || code === "lost" ||
        code === "invalid" || (typeof code === "number" && code >= 500) || !code;
      setError(failure?.message ?? "暂时无法确认操作结果。");
      if (unsure) setPending({ command, verify: true });
      else {
        setPending(undefined);
        setRetry(command);
      }
      return;
    } finally {
      if (!signal.aborted) {
        active.current = null;
        setBusy(false);
      }
    }
    setProfile(next);
    setPending(undefined);
    setRetry(undefined);
    done(action);
    onCommitted?.(next, action.type);
  }

  function submit(action: ProfileAction) {
    if (pending || active.current) return;
    const requestId = retry && JSON.stringify(retry.action) === JSON.stringify(action)
      ? retry.requestId : createRecordId();
    void execute({ action, userId, requestId }, false);
  }
  return {
    profile, busy, error, pending, reload, submit,
    discardAndReload: () => {
      setPending(undefined);
      setRetry(undefined);
      setProfile(undefined);
      reload();
    },
    resume: () => { if (pending) void execute(pending.command, pending.verify); },
    clear: () => {
      if (busy || pending?.verify) return;
      setError("");
      setPending(undefined);
      setRetry(undefined);
    },
  };
}
