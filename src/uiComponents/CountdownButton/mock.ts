import { createRecordId } from "../../shared/records/createRecordId.ts";
import type { CountdownGrant, CountdownReply, CountdownSession, CountdownSource } from "./types";

export interface CountdownMockOptions {
  taskId: string;
  seconds: number;
  mode: "server" | "reward";
  empty?: boolean;
  /** 仅演示可信侧收到平台回执后的状态变化。 */
  hasReceipt?: () => boolean;
  now?: () => number;
}

/** 单任务内存模型，无真实鉴权或签名能力。不要用于发奖或保护业务数据。 */
export function createCountdownMock(options: CountdownMockOptions): CountdownSource {
  const { taskId, seconds, mode, empty, hasReceipt, now = () => performance.now() } = options;
  if (!taskId.trim() || !Number.isFinite(seconds) || seconds < 0 || seconds > 86400)
    throw new RangeError("请提供任务标识和 0 到 86400 秒的等待时间");
  const session = { taskId, sessionId: createRecordId() };
  let deadline: number | undefined;
  let result: CountdownGrant | undefined;

  function decide(input: CountdownSession, submit: boolean): CountdownReply {
    if (deadline === undefined || input.taskId !== taskId || input.sessionId !== session.sessionId) {
      return { ...input, status: "denied", reason: "凭证与当前任务不匹配" };
    }
    if (result) return { ...result };
    const remainingMs = Math.max(0, Math.ceil(deadline - now()));
    if (!Number.isSafeInteger(remainingMs)) throw new Error("计时异常");
    if (!submit || remainingMs > 0) return { ...session, status: "waiting", remainingMs };
    if (mode === "reward" && hasReceipt?.() !== true) {
      return { ...session, status: "denied", reason: "未收到有效的平台回执，暂不发放积分" };
    }
    result = {
      ...session,
      status: "granted",
      receiptId: createRecordId(),
      rewardVerified: mode === "reward",
    };
    return { ...result };
  }

  return {
    async open(id, signal) {
      signal.throwIfAborted();
      if (taskId !== id) throw new Error("任务不存在");
      if (empty) return { status: "empty", taskId };
      deadline ??= now() + seconds * 1000;
      return decide(session, false);
    },
    async claim(input, signal) {
      signal.throwIfAborted();
      return decide(input, true);
    },
    async check(input, signal) {
      signal.throwIfAborted();
      return decide(input, false);
    },
  };
}
