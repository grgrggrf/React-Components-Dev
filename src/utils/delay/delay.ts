import { delay as wait } from 'es-toolkit';

const maxDelayMs = 2_147_483_647;

/** 等待指定毫秒数，支持通过 AbortSignal 取消。 */
export function delay(ms: number, options?: { signal?: AbortSignal }): Promise<void> {
  const signal = options?.signal;
  if (signal?.aborted) return Promise.reject(signal.reason);
  if (!Number.isFinite(ms) || ms < 0 || ms > maxDelayMs) {
    return Promise.reject(new RangeError(`ms 必须是 0 到 ${maxDelayMs} 之间的有限数值`));
  }

  const pending = wait(ms, options);
  if (!signal) return pending;

  return pending.catch(error => {
    // 保留传入信号的原始取消原因。
    signal.throwIfAborted();
    throw error;
  });
}
