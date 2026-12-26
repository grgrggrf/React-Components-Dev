import { delay } from "../../utils/delay/delay";
import { RequestError } from "../../utils/network/request";
import type { QRSessionConfig, QRSnapshot, QRSource } from "./session";

export type QRSimulation = "normal" | "empty" | "offline" | "timeout" | "server" | "expired" | "scanned"
  | "done" | "cancelled" | "unknown" | "unpaid" | "early" | "refund" | "wrong" | "failed" | "pending";

const blocked = { early: "未到入场时间", refund: "门票已退款", wrong: "场次不符" };

// 闭包内是独立的演示账本。二维码只包含 DEMO 文本，不包含凭证、支付地址或可用票据。
export function createQRDemo(config: QRSessionConfig, simulation: QRSimulation = "normal", revision = 0): QRSource {
  let serial = (config.kind === "ticket" ? 2718 : 10938) + revision;
  let mode = simulation;
  const ticket = config.kind === "ticket";
  const login = config.kind === "login";
  function issue(): QRSnapshot {
    const id = (ticket ? "SH-" : login ? "LOGIN-" : "DEMO-") + serial;
    const expiresAt = config.kind === "ticket" ? undefined : Date.now() + config.seconds * 1000;
    return { id, status: "ready", value: "DEMO " + config.kind + " " + id, expiresAt };
  }
  let row: QRSnapshot | undefined;
  return async ({ action, id }, signal) => {
    await delay(mode === "pending" ? 2400 : 320, { signal });
    signal.throwIfAborted();
    if (action === "load" || action === "refresh") {
      if (action === "refresh") { serial++; mode = "normal"; }
      if (mode === "server" || mode === "timeout" || (login && mode === "offline")) {
        const error = new RequestError(mode === "server" ? 503 : mode);
        mode = "normal";
        throw error;
      }
      if (!row || action === "refresh") {
        row = issue();
        if (mode === "early" || mode === "refund") row = { ...row, status: "blocked", message: blocked[mode] };
        if (mode === "empty" || mode === "expired" || mode === "scanned" || mode === "done" || mode === "cancelled") {
          row = { ...row, status: mode, message: ticket && mode === "done" ? "南门 A 口 · 17:58:10" : undefined };
        }
      }
      return row;
    }
    if (!row || row.id !== id) throw new RequestError(409);
    if (row.status === "done") return row;
    if (row.expiresAt && row.expiresAt <= Date.now()) row = { ...row, status: "expired" };
    if (action === "check" || row.status === "expired") return row;
    if (mode === "offline") {
      mode = "normal";
      return { ...row, status: "failed", message: "网络已断开，尚未提交，请恢复网络后重试" };
    }
    if (mode === "wrong") return { ...row, status: "blocked", message: blocked.wrong };
    if (action === "scan" && !ticket) {
      row = { ...row, status: "scanned" };
      return row;
    }
    if (action === "cancel" || mode === "cancelled") row = { ...row, status: "cancelled" };
    else if (mode === "failed") row = { ...row, status: "failed", message: "支付失败，未扣款" };
    else {
      const message = config.kind === "ticket"
        ? config.gate + " · " + new Date().toLocaleTimeString("zh-CN", { hour12: false })
        : login ? "已登录" + config.title : "付款成功 · " + config.method;
      if (mode === "unpaid") row = { ...row, status: "failed", message: "核对完成，订单未扣款" };
      else row = { ...row, status: "done", message };
      if (mode === "unknown" || mode === "unpaid") throw new RequestError("lost");
    }
    return row;
  };
}
