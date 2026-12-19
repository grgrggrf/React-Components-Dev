import { delay } from "../../utils/delay/delay.ts";
import { RequestError, runRequest, type RunRequest, type FailureCode } from "../../utils/network/request.ts";

export type Scenario = {
  target: string;
  fault: FailureCode | "normal" | "interrupt";
  latency: number;
  timeout: number;
  retries: number;
  times: number;
  chance: number;
};
export function createSimulator() {
  let current: (Scenario & { remaining: number }) | undefined;
  const run: RunRequest = (operation, task, options = {}) => {
    const config = current;
    if (!config || (config.target && operation !== config.target))
      return runRequest(operation, task, options);
    return runRequest(
      operation,
      async (signal) => {
        // React 严格模式首次挂载后的清理不应消耗一次故障。
        if (config.fault !== "interrupt") await delay(config.latency, { signal });
        signal.throwIfAborted();
        const fail = config.remaining > 0 && Math.random() * 100 < config.chance;
        if (!fail || config.fault === "normal") return task(signal);
        config.remaining--;
        if (config.fault === "timeout")
          return delay(config.timeout + 1000, { signal }).then(() => {
            throw new RequestError("timeout");
          });
        if (config.fault === "interrupt") {
          // 先发出请求，再中断连接。若写入很快完成，丢弃其回执，不能视为回滚。
          const controller = new AbortController();
          const cancel = () => controller.abort(signal.reason);
          signal.addEventListener("abort", cancel, { once: true });
          try {
            const job = task(controller.signal);
            const cutoff = delay(config.latency, { signal: controller.signal }).then(() => {
              throw new RequestError("lost");
            });
            await Promise.race([job, cutoff]);
            return await cutoff;
          } finally {
            signal.removeEventListener("abort", cancel);
            controller.abort();
          }
        }
        if (config.fault === "lost") {
          await task(signal);
          throw new RequestError("lost");
        }
        throw new RequestError(config.fault);
      },
      { ...options, timeoutMs: config.timeout, retries: config.retries },
    );
  };
  return {
    run,
    configure(next?: Scenario) {
      current = next && { ...next, remaining: next.times || Infinity };
    },
  };
}
