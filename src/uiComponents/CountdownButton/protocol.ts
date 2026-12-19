import type { CountdownMode, CountdownReply, CountdownSession } from "./types";
import { RequestError } from "../../utils/network/request.ts";

function validId(value: unknown): value is string {
  return typeof value === "string" && !!value.trim() && value.length <= 512;
}

// 外部响应即使通过静态类型声明也要校验。拒绝串任务、串会话及不完整的奖励回执。
export function validateReply(reply: CountdownReply, expected: CountdownSession, mode: CountdownMode) {
  if (!reply || !validId(expected.taskId) || reply.taskId !== expected.taskId)
    throw new RequestError("invalid");
  if (reply.status === "empty" && !expected.sessionId) return reply;
  if (
    reply.status === "empty" ||
    !validId(reply.sessionId) ||
    (expected.sessionId && expected.sessionId !== reply.sessionId)
  )
    throw new RequestError("invalid");
  switch (reply.status) {
    case "pending":
      return reply;
    case "waiting":
      if (Number.isSafeInteger(reply.remainingMs) && reply.remainingMs >= 0 && reply.remainingMs <= 86400000)
        return reply;
      break;
    case "denied":
      if (typeof reply.reason === "string" && reply.reason.trim()) return reply;
      break;
    case "granted":
      if (validId(reply.receiptId) && (mode !== "reward" || reply.rewardVerified === true)) return reply;
  }
  throw new RequestError("invalid");
}
