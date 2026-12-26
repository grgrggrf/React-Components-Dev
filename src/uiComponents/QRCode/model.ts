import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { brandIcons } from "./art";

export type QRIcon = CommonIconName | "none";

export interface QRStatusStyle {
  icon: QRIcon;
  image?: string;
  color: string;
  size: number;
  title: string;
  description: string;
  show: boolean;
  action: string;
  actionIcon: QRIcon;
  actionImage?: string;
}

function state(icon: QRIcon, color: string, title: string, description: string, action: string, show = true): QRStatusStyle {
  return { icon, color, title, description, action, show, size: 34, actionIcon: "refresh" };
}

export const qrStatuses = {
  ready: { ...state("scan-line", "#138864", "可扫码", "用手机扫一扫，打开链接", "刷新二维码", false), size: 22 },
  pending: state("refresh", "#1668ed", "正在生成二维码", "请稍候，马上就好", "重新获取", false),
  expired: state("timer", "#c36c08", "二维码已过期", "请刷新后重新扫码", "刷新二维码"),
  scanned: state("smartphone", "#1668ed", "扫码成功", "请在手机上确认登录", "重新扫码"),
  done: state("circle-check", "#0a946c", "已确认", "本次二维码已使用", "重新生成"),
  empty: state("qr-code", "#71829a", "暂无二维码", "请先填写二维码内容", "重新获取", false),
  offline: state("wifi-off", "#bf6506", "网络已断开", "请检查网络连接后重试", "重新连接"),
  timeout: state("timer", "#c1720a", "请求超时", "当前网络较慢，请稍后再试", "再试一次"),
  server: state("circle-x", "#d84248", "服务暂不可用", "二维码获取失败，请稍后重试", "重新加载"),
};
export type QRStatus = keyof typeof qrStatuses;
export type QRStates = Partial<Record<QRStatus, Partial<QRStatusStyle>>>;
export type QRTheme = "light" | "dark" | "auto";

export interface QRAppearance {
  size?: number;
  type?: "svg" | "canvas";
  color?: string;
  bgColor?: string;
  icon?: string;
  iconSize?: number;
  errorLevel?: "L" | "M" | "Q" | "H";
  boostLevel?: boolean;
  marginSize?: number;
  bordered?: boolean;
  theme?: QRTheme;
  accent?: string;
  radius?: number;
  states?: QRStates;
}

export function publicLink(input?: string) {
  return input && /^https?:\/\//i.test(input.trim()) ? resolveHttpUrl(input) : undefined;
}

export function imageSource(input?: string) {
  if (input === "travel" || input === "blocks") return brandIcons[input];
  if (input && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(input)) return input;
  return publicLink(input);
}

// 按字节模式限制容量，避免过长文本在渲染阶段触发编码器异常。
const capacity = { L: 2953, M: 2331, Q: 1663, H: 1273 };
export function qrProblem(value?: string, level: QRAppearance["errorLevel"] = "H") {
  if (!value?.trim()) return "empty";
  return new TextEncoder().encode(value).length > capacity[level] ? "long" : undefined;
}
