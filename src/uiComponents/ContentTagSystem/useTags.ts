import { useEffect, useRef, useState } from "react";
import { QueryClient, useQuery } from "@tanstack/react-query";
import { useRequest } from "../../shared/network/context";
import { createRecordId } from "../../shared/records/createRecordId";
import { networkError, RequestError } from "../../utils/network/request";
import { TagInputError } from "./mock";
import { parseContentTags } from "./schema";
import type { ContentTagCommand, ContentTagSource, ContentTagSystemProps, TagSubmit } from "./types";

const key = ["content-tags"];
const labels = {
  assign: "保存作品标签",
  suggest: "申请新标签",
  follow: "关注标签",
  block: "屏蔽标签",
  upsert: "管理标签",
  merge: "管理标签",
  status: "管理标签",
};
type Write = { command: ContentTagCommand; done?: () => void };

export function useTags(source: ContentTagSource, props: ContentTagSystemProps) {
  const run = useRequest();
  const { timeoutMs, readRetries, onCommitted } = props;
  // 每个会话独享缓存，业务页面不必再安装 QueryClientProvider。
  const [client] = useState(() => new QueryClient());
  const query = useQuery(
    {
      queryKey: key,
      retry: false,
      networkMode: "always",
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      queryFn: async ({ signal }) =>
        parseContentTags(
          await run("读取标签", (s) => source.load(s), { signal, timeoutMs, read: true, retries: readRetries }),
        ),
    },
    client,
  );
  const [message, setMessage] = useState("");
  const [messageMode, setMessageMode] = useState(props.mode);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ write: Write; verify: boolean }>();
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );

  async function execute(write: Write, verify: boolean) {
    if (active.current || query.isFetching) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const { command, done } = write;
    const { requestId, action } = command;
    setBusy(true);
    setMessage("");
    setError("");
    let next;
    try {
      const result = verify
        ? await run("核对标签操作", (s) => source.check(requestId, s), {
            signal,
            timeoutMs,
            read: true,
            retries: readRetries,
          })
        : await run(labels[action.type], (s) => source.commit(command, s), { signal, timeoutMs });
      if (signal.aborted) return;
      if (result === "pending" || result === "missing") {
        setPending({ write, verify: result === "pending" });
        setError(result === "pending" ? "操作仍在处理中，请稍后核对。" : "服务端确认未执行，可用原请求重试。");
        return;
      }
      if (!result || result.requestId !== requestId) throw new RequestError("invalid");
      next = parseContentTags(result.data);
      if (next.revision <= command.revision) throw new RequestError("invalid");
    } catch (reason) {
      if (signal.aborted) return;
      const failure = networkError(reason);
      const code = failure?.code;
      const definite =
        reason instanceof TagInputError ||
        code === "offline" ||
        (typeof code === "number" && code >= 400 && code < 500 && code !== 408);
      // 断线或超时并不表示服务端未执行。只有明确 missing 才可重放同一个请求。
      setPending(verify || !definite ? { write, verify: true } : undefined);
      setError(
        reason instanceof TagInputError ? reason.message : (failure?.message ?? "提交结果未知，请先核对。"),
      );
      return;
    } finally {
      if (!signal.aborted) {
        active.current = null;
        setBusy(false);
      }
    }
    client.setQueryData(key, next);
    setPending(undefined);
    setMessageMode(props.mode);
    setMessage(action.type === "suggest" ? "已提交申请，审核通过后可添加。" : labels[action.type] + "成功。");
    done?.();
    onCommitted?.(next, action);
  }

  const submit: TagSubmit = (action, done) => {
    if (pending || active.current || !query.data || props.readOnly) return;
    void execute({ command: { action, requestId: createRecordId(), revision: query.data.revision }, done }, false);
  };
  return {
    data: query.data,
    submit,
    busy: busy || query.isFetching,
    pending,
    message: messageMode === props.mode ? message : "",
    error: error || (query.error ? (networkError(query.error)?.message ?? "标签读取失败，请重试。") : ""),
    retry: () => {
      if (pending) void execute(pending.write, pending.verify);
    },
    dismiss: () => {
      if (!pending?.verify && !busy) {
        setPending(undefined);
        setMessage("");
        setError("");
      }
    },
    reload: () => {
      if (pending || busy || query.isFetching) return;
      setMessage("");
      setError("");
      void query.refetch();
    },
  };
}
