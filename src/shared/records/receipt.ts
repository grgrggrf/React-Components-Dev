import { networkError, RequestError } from "../../utils/network/request.ts";

/** 布尔值兼容旧接口。处理中不能返回 false，只有明确未提交才允许重试。 */
export type RecordCheckResult<T> =
  | boolean
  | "pending"
  | "missing"
  | { requestId: string; rows: readonly T[] };

export function validRows<T>(value: unknown, validate: (item: T) => boolean): value is readonly T[] {
  if (!Array.isArray(value)) return false;
  for (const row of value) {
    if (!row || typeof row !== "object" || Array.isArray(row) || !validate(row)) return false;
  }
  return true;
}

export function resolveCheck<T>(
  value: RecordCheckResult<T>,
  requestId: string,
  validate: (item: T) => boolean,
): "pending" | "missing" | "confirmed" | readonly T[] {
  if (value === "pending") return "pending";
  if (value === false || value === "missing") return "missing";
  if (value === true) return "confirmed";
  if (!value || typeof value !== "object" || value.requestId !== requestId || !validRows(value.rows, validate))
    throw new RequestError("invalid");
  return value.rows;
}

export function uncertainWrite(reason: unknown, saveStarted = false): boolean {
  const failure = networkError(reason);
  // 进入业务保存回调后，即使适配器只报离线、没有保留原始异常，也不能判定写入未执行。
  if (failure?.code === "offline") return saveStarted || failure.cause !== undefined;
  const code = failure?.code;
  return typeof code !== "number" || code === 408 || code < 400 || code >= 500;
}
