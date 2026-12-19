import type { PeerChatProps } from "../../uiComponents/PeerChat";
import type { SupportChatProps } from "../../uiComponents/SupportChat";
import type { AIChatProps } from "../../uiComponents/AIChat";

export const scenarios = { PeerChat: "人与人", SupportChat: "用户与客服", AIChat: "人与 AI" };
export type Scenario = keyof typeof scenarios;
export type Settings = {
  PeerChat: PeerChatProps;
  SupportChat: SupportChatProps;
  AIChat: AIChatProps;
};
const common = {
  source: "mock",
  userName: "林序",
  theme: "auto",
  showAvatar: true,
  showTime: true,
  emoji: true,
  files: true,
  fontSize: 14,
  bubbleRadius: 15,
  sendShortcut: "Enter",
} as const;
export const initial: Settings = {
  PeerChat: { ...common, mode: "direct", readReceipts: true, allowRecall: true, accent: "#3466d9" },
  SupportChat: {
    ...common,
    mode: "bot",
    title: "纸间书店",
    allowHandoff: true,
    showOrder: true,
    quickQuestions: true,
    accent: "#137f70",
  },
  AIChat: {
    ...common,
    assistantName: "知屿",
    replyStyle: "balanced",
    bothBubbles: false,
    showActions: true,
    accent: "#3566da",
    userBubble: "#eaf2ff",
    bubbleRadius: 18,
  },
};

/** 预览和示例共用同一组纯数据，隐藏的参数不会被复制。 */
export function visibleSettings<K extends Scenario>(settings: Settings, name: K): Settings[K] {
  const result = { ...settings[name] };
  if ("mode" in result && result.mode === "human" && "allowHandoff" in result) delete result.allowHandoff;
  if (!result.files) delete result.maxFileMB;
  return result;
}

export function componentCode(settings: Settings, name: Scenario) {
  const props = Object.entries(visibleSettings(settings, name))
    .filter(([, v]) => v != null)
    .map(([key, value]) => "      " + key + "={" + JSON.stringify(value) + "}")
    .join("\n");
  return (
    "import { " +
    name +
    ' } from "./uiComponents/' +
    name +
    '";\n\nexport default function Example() {\n  return (\n    <' +
    name +
    "\n" +
    props +
    "\n    />\n  );\n}\n"
  );
}
