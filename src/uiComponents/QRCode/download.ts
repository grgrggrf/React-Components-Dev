import type { QRIcon } from "./model";

export const androidStores = {
  huawei: "华为应用市场", xiaomi: "小米应用商店", oppo: "OPPO 软件商店",
  vivo: "vivo 应用商店", play: "Google Play", apk: "APK 安装包",
};
export const qrChannels = {
  smart: "智能分流入口", landing: "下载引导页", ios: "App Store",
  ...androidStores, backup: "备用下载页", launch: "已安装 · 唤起链接", help: "客服支持",
};
export type QRChannel = keyof typeof qrChannels;
export type QRPlatform = "ios" | "android" | "wechat" | "pc";
export type QRDownloadState = "normal" | "installed" | "dead" | "removed" | "service" | "empty" | "expired" | "limit" | "offline" | "timeout" | "server";
export interface QRDestination {
  url: string;
  text?: string;
  icon?: QRIcon;
}
export interface QRDownloadConfig {
  mode: "smart" | "split" | "landing";
  name: string;
  description?: string;
  version?: string;
  packageSize?: string;
  appIcon?: string;
  embedIcon?: boolean;
  showVersion?: boolean;
  artwork?: boolean;
  store: keyof typeof androidStores;
  channels: Partial<Record<QRChannel, QRDestination>>;
}

// 设备识别只用于推荐下载按钮。无法识别时保留手选入口。
export function detectQRPlatform(agent: string): QRPlatform {
  if (/micromessenger/i.test(agent)) return "wechat";
  if (/iphone|ipad|ipod/i.test(agent)) return "ios";
  return /android/i.test(agent) ? "android" : "pc";
}
