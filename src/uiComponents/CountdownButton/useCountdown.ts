import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRequest } from "../../shared/network/context";
import { networkError, RequestError } from "../../utils/network/request";
import type {
  CountdownButtonProps,
  CountdownGrant,
  CountdownReply,
  CountdownSession,
  CountdownStatus,
} from "./types";
import { validateReply } from "./protocol";

type Operation = "open" | "claim" | "check";
type Step =
  | { phase: "request"; operation: Operation; sessionId: string }
  | { phase: "counting"; ms: number; sessionId: string; manual?: boolean }
  | { phase: "ready"; sessionId: string }
  | { phase: "retry" | "empty"; operation: Operation; sessionId: string; message: string }
  | { phase: "done"; result: CountdownGrant | { status: "local" } };

const names = { open: "读取倒计时", claim: "申请放行", check: "核对放行结果" };
const phases = { open: "opening", claim: "claiming", check: "checking" } as const;

function request(operation: Operation, sessionId = ""): Step {
  return { phase: "request", operation, sessionId };
}

function accept(sessionId: string): Step {
  return sessionId ? request("claim", sessionId) : { phase: "done", result: { status: "local" } };
}

function handleReply(reply: CountdownReply, operation: Operation, auto: boolean, emptyText?: string): Step {
  if (reply.status === "empty")
    return { phase: "empty", operation: "open", sessionId: "", message: emptyText || "暂无可用内容" };
  const { sessionId } = reply;
  switch (reply.status) {
    case "granted":
      return { phase: "done", result: reply };
    case "pending":
      return { phase: "retry", operation: "check", sessionId, message: "正在处理，请稍后核对结果" };
    case "denied":
      return operation === "open"
        ? { phase: "retry", operation: "open", sessionId: "", message: reply.reason }
        : { phase: "retry", operation: "claim", sessionId, message: reply.reason };
    case "waiting":
      // 申请或核对后仍需等待时，下一次提交由用户触发，避免自动循环。
      if (reply.remainingMs > 0)
        return { phase: "counting", ms: reply.remainingMs, sessionId, manual: operation !== "open" };
      return auto && operation === "open"
        ? { phase: "counting", ms: 0, sessionId }
        : { phase: "ready", sessionId };
  }
}

function failed(operation: Operation, sessionId: string, reason: unknown): Step {
  const error = networkError(reason);
  const message = error?.message || "暂时无法验证，请重试";
  // 请求可能已送达。先查同一会话，不自动发起第二次写入。
  const uncertain =
    operation === "claim" && ![400, 401, 403, 404, 413, 429].some((code) => code === error?.code);
  return { phase: "retry", operation: uncertain ? "check" : operation, sessionId, message };
}

export function useCountdown(props: CountdownButtonProps, duration: number) {
  const { mode = "local", taskId = "", paused, auto, source } = props;
  const remote = mode !== "local" || source !== undefined || !!taskId;
  const run = useRequest();
  const [step, setStep] = useState<Step>(() =>
    remote ? request("open") : { phase: "counting", ms: duration, sessionId: "" },
  );
  const [remaining, setRemaining] = useState(Math.ceil(duration / 1000));
  const remainingMs = useRef<number | null>(null);
  const notified = useRef(false);

  const resolved = useEffectEvent((reply: CountdownReply, operation: Operation) => {
    const next = handleReply(reply, operation, !!props.auto, props.emptyText);
    if (next.phase === "counting") {
      remainingMs.current = next.ms;
      setRemaining(Math.ceil(next.ms / 1000));
    }
    setStep(next);
  });

  useEffect(() => {
    if (step.phase !== "request") return;
    const cancel = new AbortController();
    const { operation, sessionId } = step;
    const session: CountdownSession = { taskId, sessionId };
    run(
      names[operation],
      async (signal) => {
        if (!taskId.trim() || !source || (mode !== "server" && mode !== "reward"))
          throw new RequestError("invalid");
        const reply =
          operation === "open" ? await source.open(taskId, signal) : await source[operation](session, signal);
        return validateReply(reply, session, mode);
      },
      { signal: cancel.signal, read: operation !== "claim" },
    ).then(
      (reply) => {
        if (!cancel.signal.aborted) resolved(reply, operation);
      },
      (reason) => {
        if (!cancel.signal.aborted) setStep(failed(operation, sessionId, reason));
      },
    );
    return () => cancel.abort();
  }, [mode, taskId, run, source, step]);

  const expire = useEffectEvent((sessionId: string, manual?: boolean) => {
    setStep(auto && !manual ? accept(sessionId) : { phase: "ready", sessionId });
  });

  useEffect(() => {
    if (step.phase !== "counting" || paused) return;
    // 用单调时钟计算剩余时间。后台节流后直接对齐截止时间，不按触发次数递减。
    const end = performance.now() + (remainingMs.current ?? step.ms);
    let timer: number;
    let finished = false;
    function tick() {
      if (finished) return;
      window.clearTimeout(timer);
      const ms = Math.max(0, end - performance.now());
      setRemaining(Math.ceil(ms / 1000));
      if (ms > 0) {
        timer = window.setTimeout(tick, Math.max(1, Math.ceil(ms) % 1000 || 1000));
      } else {
        finished = true;
        expire(sessionId, manual);
      }
    }
    const { sessionId, manual } = step;
    timer = window.setTimeout(tick, 0);
    document.addEventListener("visibilitychange", tick);
    return () => {
      finished = true;
      remainingMs.current = Math.max(0, end - performance.now());
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [step, paused]);

  const phase = step.phase === "request" ? phases[step.operation] : step.phase;
  const seconds = phase === "counting" ? remaining : 0;
  const message = "message" in step ? step.message : undefined;
  const report = useEffectEvent((status: CountdownStatus) => props.onStatusChange?.(status));
  const complete = useEffectEvent((result: CountdownGrant | { status: "local" }) =>
    props.onComplete?.(result),
  );
  useEffect(() => {
    report({ phase, remaining: seconds, message });
  }, [phase, seconds, message]);

  useEffect(() => {
    if (step.phase !== "done" || notified.current) return;
    notified.current = true;
    complete(step.result);
  }, [step]);

  const early = !remote && !!props.allowEarly;
  function click() {
    // 原生 disabled 即使被移除，也只接受当前状态允许的操作。
    setStep((current) => {
      if (current.phase === "retry" || current.phase === "empty")
        return request(current.operation, current.sessionId);
      if (current.phase === "ready" || (current.phase === "counting" && early))
        return accept(current.sessionId);
      return current;
    });
  }
  return { step, phase, seconds, early, message, click };
}
