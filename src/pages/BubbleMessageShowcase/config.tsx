import { CommonIcon } from "../../uiComponents/CommonIcon";
import { bubblePresets } from "../../uiComponents/BubbleMessage";
import type { BubbleKind, BubbleMessageProps, BubbleOptions } from "../../uiComponents/BubbleMessage";
import { getLibraryIcon, libraryArtwork, libraryIconImport } from "../../components/IconPicker/libraryArtwork";
import type { IconChoice } from "../../components/IconPicker/libraryArtwork";

export const kinds: BubbleKind[] = ["info", "success", "warning", "error", "custom"];
export const iconModes = {
  auto: "随消息状态",
  library: "从图标库组件选择",
  bell: "铃铛",
  check: "对勾",
  "triangle-alert": "警示三角",
  "circle-x": "错误圆标",
  symbol: "自定义字符",
  image: "上传图片",
  none: "无图标",
};
export interface MessageSettings {
  text: string;
  description: string;
  iconPosition: "left" | "right";
  fontSize: number;
  radius: number;
  gap: number;
  borderWidth: number;
  borderColor: string;
  shadow: boolean;
  color: string;
  background: string;
  iconColor: string;
  mode: keyof typeof iconModes;
  library: IconChoice;
  symbol: string;
  image: string;
  filename: string;
  iconSize: number;
  fixedWidth: boolean;
  width: number;
  minHeight: number;
}
export type Settings = Record<BubbleKind, MessageSettings>;
export function initialSettings(): Settings {
  function create(kind: BubbleKind): MessageSettings {
    const { text, color, background, iconColor } = bubblePresets[kind];
    return {
      text,
      description: "", iconPosition: "left", fontSize: 13, radius: 10, gap: 9,
      borderWidth: 0, borderColor: "#a3cbb9", shadow: false,
      color,
      background,
      iconColor,
      mode: "auto",
      library: { id: "common-business-star" },
      symbol: "✦",
      image: "",
      filename: "",
      iconSize: 18,
      fixedWidth: false,
      width: 280,
      minHeight: 40,
    };
  }
  return {
    custom: { ...create("custom"), mode: "symbol", iconSize: 16, fontSize: 14, radius: 6, gap: 14,
      minHeight: 41, width: 320, shadow: true },
    info: { ...create("info"), mode: "none" },
    success: create("success"),
    warning: create("warning"),
    error: {
      ...create("error"),
      mode: "library",
      library: { id: "common-cartoon-truck" },
      iconSize: 12,
      fixedWidth: true,
      width: 520,
      minHeight: 100,
    },
  };
}

// 图标预览和可复制的 JSX 都从同一条图标库记录生成。
function artwork(s: MessageSettings) {
  switch (s.mode) {
    case "auto":
      return { node: undefined, code: undefined };
    case "none":
      return { node: null, code: "null" };
    case "symbol":
      return { node: s.symbol, code: JSON.stringify(s.symbol) };
    case "image":
      return s.image
        ? {
            node: <img alt="" src={s.image} />,
            code: () => '<img alt="" src={' + JSON.stringify(s.image) + "} />",
          }
        : { node: null, code: "null" };
    case "library": {
      const item = getLibraryIcon(s.library.id);
      if (!item) return { node: null, code: "null" };
      const art = libraryArtwork(
        item,
        item.style === "business" ? { ...s.library, color: s.iconColor } : s.library,
        s.iconSize,
      );
      return { node: art.node, code: art.jsx, component: art.component };
    }
    default:
      return {
        node: <CommonIcon name={s.mode} size={s.iconSize} />,
        code: '<CommonIcon name="' + s.mode + '" size={' + s.iconSize + "} />",
        component: "CommonIcon",
      };
  }
}
function appearance(kind: BubbleKind, s: MessageSettings) {
  return {
    kind,
    ...(kind === "custom" && {
      description: s.description, iconPosition: s.iconPosition, fontSize: s.fontSize, radius: s.radius,
      gap: s.gap, borderWidth: s.borderWidth, borderColor: s.borderColor, shadow: s.shadow,
    }),
    text: s.text,
    color: s.color,
    background: s.background,
    iconColor: s.iconColor,
    iconSize: s.iconSize,
    width: s.fixedWidth ? s.width : undefined,
    minHeight: s.minHeight,
  };
}
export function messageProps(kind: BubbleKind, s: MessageSettings): BubbleMessageProps {
  return { ...appearance(kind, s), icon: artwork(s).node };
}
export function componentCode(settings: Settings, options: BubbleOptions) {
  const iconImports = new Set<string>();
  const entries = kinds.map((kind) => {
    const s = settings[kind],
      art = artwork(s);
    if (art.component) iconImports.add(libraryIconImport(art.component));
    const icon = typeof art.code === "function" ? art.code() : art.code;
    const props = JSON.stringify(appearance(kind, s), null, 2).slice(0, -2);
    return "  " + kind + ": " + props + (icon === undefined ? "" : ",\n  icon: " + icon) + "\n}";
  });
  return [
    'import { Button } from "antd";',
    'import { useBubbleMessage, type BubbleKind, type BubbleMessageProps } from "./uiComponents/BubbleMessage";',
    ...iconImports,
    "",
    "const messages = {",
    entries.join(",\n"),
    "} satisfies Record<BubbleKind, BubbleMessageProps>;",
    "",
    "export default function Example() {",
    "  const { holder, show } = useBubbleMessage(" + JSON.stringify(options, null, 2) + ");",
    '  return <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>',
    "    {holder}",
    ...kinds.map(
      (k) =>
        '    <Button disabled={!messages.' + k + '.text.trim()' + (k === "custom" ? ' && !messages.custom.description?.trim()' : '') + '} onClick={() => show(messages.' +
        k +
        ")}>" +
        bubblePresets[k].label +
        "消息</Button>",
    ),
    "  </div>;",
    "}",
  ].join("\n");
}
