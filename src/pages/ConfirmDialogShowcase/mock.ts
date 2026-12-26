import type { ConfirmHandler } from "../../uiComponents/ConfirmDialog";
import { delay } from "../../utils/delay/delay.ts";

export const simulations = [
  { value: "success", label: "正常完成", info: "提交完成后关闭弹窗，显示操作结果。" },
  { value: "offline", label: "断网 · 未发出", info: "本次请求未发出，再次提交时模拟网络恢复。" },
  { value: "server", label: "服务器拒绝 · 未执行", info: "输入和选择会保留，可以重新提交。" },
  { value: "written", label: "超时 · 已执行", info: "模拟响应超时。核对后显示已完成，不再提交。" },
  { value: "absent", label: "超时 · 未执行", info: "核对原操作，确认未执行后才可重新提交。" },
] as const;
export type Simulation = typeof simulations[number]["value"];

export function createMock(flow: Simulation, latency: number) {
  const applied = new Set<string>();
  let first = true;
  const submit: ConfirmHandler = async ({ operationId, signal }) => {
    const fault = first ? flow : "success";
    first = false;
    if (fault === "offline") {
      await delay(240, { signal });
      return { status: "failed", message: "网络已断开，请求未发出。请联网后重试。" };
    }
    await delay(latency, { signal });
    if (fault === "server") return { status: "failed", message: "服务器拒绝了此次请求，操作未执行。" };
    if (fault !== "absent") applied.add(operationId);
    // 写入与响应分开，使用公共请求层的真实超时机制，丢失响应不回滚已执行操作。
    if (fault === "written" || fault === "absent") await delay(6000, { signal });
    return { status: "success" };
  };
  const check: ConfirmHandler = async ({ operationId, signal }) => {
    await delay(400, { signal });
    return applied.has(operationId) ? { status: "success" } : { status: "failed", message: "已核对，原操作未执行。可安全重试。" };
  };
  return { submit, check, timeoutMs: latency + 850 };
}
