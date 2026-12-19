import type {
  CountdownAppearance,
  CountdownMode,
  CountdownVariant,
} from "../../uiComponents/CountdownButton";

export type Scene = "splash" | "intro" | "reward";
export type ResponseMode = "normal" | "empty" | "missing";
export interface Settings {
  scene: Scene;
  seconds: number;
  mode: CountdownMode;
  response: ResponseMode;
  auto: boolean;
  allowEarly: boolean;
  side: "left" | "right";
  variant: CountdownVariant;
  waitingText: string;
  readyText: string;
  completedText: string;
  accent: string;
  opacity: number;
  radius: number;
  motion: boolean;
}

export const scenes = [
  { value: "splash", label: "开屏广告" },
  { value: "intro", label: "视频片头" },
  { value: "reward", label: "激励广告" },
] as const;

export function defaults(scene: Scene): Settings {
  const reward = scene === "reward";
  const intro = scene === "intro";
  return {
    scene,
    seconds: reward ? 15 : intro ? 8 : 5,
    mode: reward ? "reward" : "server",
    response: "normal",
    auto: false,
    allowEarly: false,
    side: "right",
    variant: reward ? "wide" : intro ? "bar" : "ring",
    waitingText: reward ? "秒后领取" : "秒后跳过",
    readyText: reward ? "领取 10 积分" : intro ? "跳过广告" : "跳过",
    completedText: reward ? "已入账 10 积分" : intro ? "正片已解锁" : "进入首页",
    accent: "#b6ffdb",
    opacity: 0.7,
    radius: intro ? 7 : 26,
    motion: true,
  };
}

export function appearance(config: Settings): CountdownAppearance {
  const preset = defaults(config.scene);
  return {
    variant: config.variant,
    waitingText: config.waitingText.trim() || preset.waitingText,
    readyText: config.readyText.trim() || preset.readyText,
    completedText: config.completedText.trim() || preset.completedText,
    emptyText: "暂无广告素材，请稍后重新加载",
    motion: config.motion,
    accent: config.accent,
    radius: config.radius,
    opacity: config.opacity,
  };
}

export function generateCode(config: Settings, live: boolean) {
  const { mode, seconds, auto, allowEarly, response, side } = config;
  const local = mode === "local";
  const spec = { ...appearance(config), seconds, auto, ...(local ? { allowEarly } : {}) };
  const props = Object.entries(spec)
    .map(([key, value]) => "        " + key + "={" + JSON.stringify(value) + "}")
    .join("\n");
  const imports = local ? "" : live ? ", type CountdownSource" : ", createCountdownMock";
  const signature = !local && live ? "{ taskId, source }: { taskId: string; source: CountdownSource }" : "";
  const mock = !local && !live;
  const setup = mock
    ? `  // 单任务内存演示，不连接业务接口，不可用于真实发奖。
  const taskId = "demo-${config.scene}";
  const [source] = useState(() => createCountdownMock({
    taskId, mode: "${mode}", seconds: ${seconds}, empty: ${response === "empty"},${mode === "reward" ? "\n    hasReceipt: () => " + (response !== "missing") + "," : ""}
  }));
`
    : "";
  return `${mock ? 'import { useState } from "react";\n' : ""}import { CountdownButton${imports}, type CountdownButtonProps } from "./uiComponents/CountdownButton";

export default function AdCountdown(${signature}) {
${setup}  const handleComplete: CountdownButtonProps["onComplete"] = (result) => {
    if (result.status === "local") {
      // 仅关闭装饰性动画。
      return;
    }
    // 让业务接口重新鉴权并返回内容或最新余额。不要在客户端发奖。
  };

  return (
    <div style={{ display: "flex", justifyContent: "${side === "left" ? "flex-start" : "flex-end"}" }}>
      <CountdownButton
        mode="${mode}"${local ? "" : "\n        taskId={taskId}\n        source={source}"}
${props}
        onComplete={handleComplete}
      />
    </div>
  );
}`;
}
