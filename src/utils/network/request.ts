import { delay } from "../delay/delay.ts";

const messages: Record<string, string> = {
  offline: "当前网络不可用，请检查网络连接。",
  network: "无法连接服务，请检查网络后重试。",
  timeout: "请求超时，请稍后重试。",
  lost: "连接中断，暂时无法确认操作结果。",
  invalid: "服务返回的数据格式不正确。",
  400: "提交内容有误，请检查后重试。",
  401: "登录已过期，请重新登录。",
  403: "当前账号没有操作权限。",
  404: "请求的内容不存在或已被删除。",
  409: "数据已变化，请刷新后核对。",
  413: "文件过大，请重新选择。",
  429: "操作过于频繁，请稍后重试。",
  500: "服务器内部错误，请稍后重试。",
  502: "网关异常，请稍后重试。",
  503: "服务暂时不可用，请稍后重试。",
  504: "服务响应超时，请稍后重试。",
};
export type FailureCode = "offline" | "network" | "timeout" | "lost" | "invalid" | number;
export class RequestError extends Error {
  readonly code: FailureCode;
  constructor(code: FailureCode, cause?: unknown) {
    super(messages[code] ?? "请求失败，请稍后重试。", { cause });
    this.code = code;
  }
}

// 保留业务异常的类型，例如表格的版本冲突。
export function networkError(error: unknown) {
  if (error instanceof RequestError) return error;
  if (!error || typeof error !== "object") return;
  if (
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "status" in error.response &&
    typeof error.response.status === "number"
  )
    return new RequestError(error.response.status, error);
  if ("code" in error && (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"))
    return new RequestError("timeout", error);
  if (
    ("code" in error && error.code === "ERR_NETWORK") ||
    (error instanceof TypeError && /failed to fetch|networkerror|load failed/i.test(error.message))
  )
    return new RequestError(
      typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "network",
      error,
    );
}

export interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  read?: boolean;
  retries?: number;
}
export type Task<T> = (signal: AbortSignal) => Promise<T> | T;
export type RunRequest = <T>(operation: string, task: Task<T>, options?: RequestOptions) => Promise<T>;

// 即使外部数据源不理会取消信号，界面也能结束等待。取消并不能撤销已经落库的写入。
async function attempt<T>(task: Task<T>, parent: AbortSignal | undefined, ms: number) {
  parent?.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort(parent?.reason);
  parent?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => controller.abort(new RequestError("timeout")), ms);
  const { signal } = controller;
  try {
    const stopped = new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
    return await Promise.race([
      stopped,
      Promise.resolve().then(() => {
        signal.throwIfAborted();
        return task(signal);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener("abort", abort);
  }
}

export const runRequest: RunRequest = async (_operation, task, options = {}) => {
  const { signal, timeoutMs = 10000, retries = 0, read } = options;
  const limit = read && Number.isFinite(retries) ? Math.min(3, Math.floor(retries)) : 0;
  for (let n = 0; ; n++) {
    try {
      return await attempt(task, signal, timeoutMs > 0 && timeoutMs <= 2147483647 ? timeoutMs : 10000);
    } catch (error) {
      signal?.throwIfAborted();
      const failure = networkError(error);
      if (!failure || n >= limit || !["network", "timeout", 500, 502, 503, 504].includes(failure.code))
        throw failure ?? error;
      await delay(300 * 2 ** n, { signal });
    }
  }
};
