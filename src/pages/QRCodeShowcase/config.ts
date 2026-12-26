import type { QRAppearance, QRChannel, QRDestination, QRDownloadConfig,
  QRSessionConfig, QRShareConfig, QRStatus } from "../../uiComponents/QRCode";

export type App = QRDownloadConfig & { kind: "app"; ttl: number; limit: number; view: "code" | "guide" };
export type Content = App | QRSessionConfig | QRShareConfig | { kind: "custom"; value: string; status: QRStatus };
export type Scene = Content["kind"];
export interface Settings { content: Content; appearance: QRAppearance }

export const titles = {
  app: "APP 下载", ticket: "门票核销", payment: "扫码支付", custom: "状态模拟",
  login: "扫码登录", video: "视频分享", profile: "个人名片",
};
export const sizes: Record<Scene, number> = { app: 182, ticket: 156, payment: 185, custom: 224, login: 186, video: 162, profile: 194 };

function channels() {
  const result: Partial<Record<QRChannel, QRDestination>> = {};
  const paths = { smart: "go/shanhai", landing: "app/shanhai", ios: "ios/shanhai", launch: "open/shanhai",
    backup: "backup", help: "help", huawei: "android/huawei", xiaomi: "android/xiaomi", oppo: "android/oppo",
    vivo: "android/vivo", play: "android/play", apk: "android/apk" };
  const labels: Record<QRChannel, string> = { backup: "备用下载地址", help: "联系客服", apk: "下载 APK", launch: "打开 APP",
    ios: "前往 App Store", smart: "模拟扫码", landing: "选择下载渠道", huawei: "前往华为应用市场", xiaomi: "前往小米应用商店",
    oppo: "前往 OPPO 软件商店", vivo: "前往 vivo 应用商店", play: "前往 Google Play" };
  for (const key of Object.keys(paths) as QRChannel[]) {
    result[key] = { url: "https://example.com/" + paths[key], text: labels[key],
      icon: key === "help" ? "customer-service" : key === "apk" ? "download" : "external-link" };
  }
  return result;
}

export function initial(scene: Scene): Settings {
  const examples: Record<Scene, Content> = {
    app: { kind: "app", name: "山海手记", description: "把每次远行，写成一本旅行手记", version: "3.6.2",
      packageSize: "86.4 MB", mode: "smart", store: "huawei", appIcon: "travel", embedIcon: true, showVersion: true,
      artwork: true, ttl: 0, limit: 0, channels: channels(), view: "code" },
    ticket: { kind: "ticket", title: "落日海岸音乐会", organizer: "ISLAND LIVE / 海风现场", date: "08 月 22 日 周六 18:30", venue: "海岛公园 · 灯塔草坪",
      category: "单人票", tip: "请出示入场码", gate: "南门 A 口" },
    payment: { kind: "payment", title: "山海手记 · 年度会员", amount: 128, seconds: 180, method: "微信支付" },
    login: { kind: "login", title: "组件工作台", seconds: 120 },
    video: { kind: "video", title: "灯塔守夜人", series: "海岸来信 / 04", author: "山海放映室", seconds: 462, duration: 1476,
      progress: true, link: "https://example.com/watch/04" },
    profile: { kind: "profile", name: "林小屿", bio: "在山与海之间，记录每一次出发。", link: "https://example.com/u/lin", cover: "coast" },
    custom: { kind: "custom", value: "https://github.com/grgrggrf/React-Components-Dev", status: "ready" },
  };
  return { content: examples[scene], appearance: {
    size: sizes[scene], type: "svg", color: "#10294d", bgColor: "#ffffff", marginSize: 4, bordered: true,
    errorLevel: "H", boostLevel: true, icon: scene === "custom" || scene === "login" ? "blocks" : "",
    iconSize: 32, radius: 18, theme: "auto", accent: scene === "payment" ? "#137661" : scene === "ticket" ? "#6754c4" : "#1668ed",
  } };
}
