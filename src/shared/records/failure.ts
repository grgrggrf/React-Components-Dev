import { networkError } from "../../utils/network/request";
export function failureText(e: unknown) {
  return networkError(e)?.message || (e instanceof Error && e.message) || "操作失败，请稍后重试";
}
