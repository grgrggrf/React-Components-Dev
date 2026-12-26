import { useCallback, useEffect, useRef, useState } from "react";
import { useRequest } from "../../shared/network/context";
import { createRecordId } from "../../shared/records/createRecordId";
import { networkError } from "../../utils/network/request";
import { qrSnapshotSchema, type QRAction, type QRSource, type QRSnapshot, type QRSessionConfig } from "./session";

interface Options {
  kind: QRSessionConfig["kind"];
  source: QRSource;
  timeoutMs?: number;
  pollMs?: number;
}

export function useSession({ kind, source, timeoutMs, pollMs }: Options) {
  const request = useRequest();
  const task = useRef<AbortController | null>(null);
  const operation = useRef("");
  const [data, setData] = useState<QRSnapshot>();
  const [error, setError] = useState<"offline" | "server" | "timeout">();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const run = useCallback(async (action: QRAction, current?: QRSnapshot, quiet = false) => {
    if (task.current || (current?.status === "unknown" && action !== "check")) return;
    const controller = new AbortController();
    task.current = controller;
    const { signal } = controller;
    const check = action === "check";
    const load = action === "load" || action === "refresh";
    if (!check || !operation.current) operation.current = createRecordId();
    if (!quiet) setBusy(true);
    setError(undefined);
    try {
      const result = await request(check ? "核对扫码结果" : load ? "读取二维码" : "扫码操作",
        inner => source({ action, kind, id: current?.id, operationId: operation.current }, inner),
        { signal, read: check || action === "load", timeoutMs });
      if (signal.aborted) return;
      const next = qrSnapshotSchema.parse(result);
      if (!load && next.id !== current?.id) throw new Error("二维码会话不匹配");
      setData(next);
      setNow(Date.now());
    } catch (cause) {
      if (signal.aborted) return;
      // 写入后任何无法确定的响应都只允许查询原会话，包括格式异常和错误的订单编号。
      if (!load && current) {
        setData({ ...current, status: "unknown", message: check ? "暂时无法核对，请稍后再查" : "回执未收到，请先核对原记录" });
      } else {
        setData(undefined);
        const code = networkError(cause)?.code;
        setError(code === "offline" || code === "network" ? "offline" : code === "timeout" ? "timeout" : "server");
      }
    } finally {
      if (!signal.aborted) {
        task.current = null;
        setBusy(false);
      }
    }
  }, [kind, request, source, timeoutMs]);

  useEffect(() => {
    setData(undefined);
    void run("load");
    return () => { task.current?.abort(); task.current = null; };
  }, [run]);

  const timed = data?.status === "ready" || data?.status === "scanned";
  const remaining = timed && data?.expiresAt != null ? Math.max(0, Math.ceil((data.expiresAt - now) / 1000)) : undefined;
  const expired = remaining === 0;
  useEffect(() => {
    if (!timed || expired || data?.expiresAt == null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [timed, expired, data?.expiresAt]);
  useEffect(() => {
    if (!pollMs || pollMs < 0 || !Number.isFinite(pollMs) || pollMs > 2147483647 || !timed || expired || busy) return;
    const timer = window.setInterval(() => void run("check", data, true), Math.max(1000, pollMs));
    return () => clearInterval(timer);
  }, [run, timed, expired, busy, data, pollMs]);
  const status: QRSnapshot["status"] | "pending" | "timeout" | "offline" | "server" =
    error ?? (expired ? "expired" : data?.status ?? "pending");
  return { data, status, remaining, busy, act: (action: QRAction) => run(action, data) };
}
