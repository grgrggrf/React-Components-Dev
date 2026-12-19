import {
  createCountdownMock,
  type CountdownSession,
  type CountdownSource,
} from "../../uiComponents/CountdownButton";
import type { Settings } from "./config";

export const probes = [
  { id: "zero", label: "倒计时清零", effect: "页面剩余时间被改为 0" },
  { id: "enable", label: "强行启用按钮", effect: "按钮显示为可用" },
  { id: "hide", label: "隐藏动画层", effect: "广告画面被隐藏" },
  { id: "clock", label: "调快本地时间", effect: "页面时钟被调至截止时间之后" },
  { id: "fake", label: "伪造完成回调", effect: "页面自行显示已完成" },
  { id: "old", label: "重放旧凭证", effect: "提交了另一场次的凭证" },
] as const;
export type Probe = (typeof probes)[number];
export type Decision = { title: string; reason: string; tone: "warning" | "ok" | "normal" };

/** 只控制演示时间。真实业务的开始时间、截止时间和回执都留在服务端。 */
export function createScenario({ seconds, mode, response, scene }: Settings) {
  const taskId = "demo-" + scene;
  let elapsed = 0;
  let start: number | undefined;
  let session: CountdownSession | undefined;
  let receipt = response !== "missing";
  const now = () => elapsed + (start === undefined ? 0 : performance.now() - start);
  const mock = createCountdownMock({
    taskId,
    seconds,
    mode: mode === "reward" ? "reward" : "server",
    empty: response === "empty",
    now,
    hasReceipt: () => receipt,
  });
  const source: CountdownSource = {
    ...mock,
    async open(id, signal) {
      const reply = await mock.open(id, signal);
      if (reply.status !== "empty" && !signal.aborted) session = { taskId, sessionId: reply.sessionId };
      return reply;
    },
  };

  async function probe(action: Probe): Promise<Decision> {
    if (mode === "local")
      return {
        title: "本地模式没有授权校验",
        reason: action.effect + "。本地界面可被修改，不能据此发奖或保护内容。",
        tone: "warning",
      };
    if (!session) return { title: "尚未创建任务", reason: "请先加载倒计时。", tone: "normal" };
    // 预设操作只向当前页内存模型申请，不执行脚本，不向外部地址发请求。
    const input = action.id === "old" ? { ...session, sessionId: "previous-session" } : session;
    if (action.id !== "old" && now() >= seconds * 1000)
      return { title: "本次已到时", reason: "请重播后再模拟提前请求。", tone: "normal" };
    const result = await mock.claim(input, new AbortController().signal);
    if (result.status === "waiting")
      return {
        title: "拒绝提前放行",
        reason: action.effect + "。模拟服务端仍需等待 " + Math.ceil(result.remainingMs / 1000) + " 秒。",
        tone: "warning",
      };
    if (result.status === "denied")
      return { title: "请求被拒绝", reason: result.reason + "。", tone: "warning" };
    return { title: "已到截止时间", reason: "本次演示已到时，请重播后再模拟。", tone: "normal" };
  }

  async function repeat(receiptId: string): Promise<Decision> {
    if (!session) throw new Error("会话已失效");
    const reply = await mock.claim(session, new AbortController().signal);
    if (reply.status !== "granted" || reply.receiptId !== receiptId) throw new Error("回执不一致");
    return {
      title: "返回原回执",
      reason:
        mode === "reward"
          ? "同一任务只结算一次，本次仍为 10 积分。"
          : "重复请求沿用原授权，未产生第二次放行。",
      tone: "ok",
    };
  }

  return {
    taskId,
    source,
    probe,
    repeat,
    remaining() {
      return Math.max(0, Math.ceil(seconds - now() / 1000));
    },
    play() {
      start ??= performance.now();
    },
    pause() {
      elapsed = now();
      start = undefined;
    },
    receive() {
      receipt = true;
    },
  };
}
