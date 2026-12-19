import { useState } from "react";
import { ChatPanel, type AssistantSettings } from "../../shared/chat/ChatPanel";
import type { ChatProps, ChatSource, ChatRoom } from "../../shared/chat/types";
import { message } from "../../shared/chat/model";
import { delay } from "../../utils/delay/delay";
export type * from "../../shared/chat/types";
export type { AssistantSettings };

export interface AIChatProps extends ChatProps, AssistantSettings {
  assistantName?: string;
  userBubble?: string;
  /** 传入时外部接管设置，适合让控制面板与组件内部操作同步。 */
  onSettingsChange?: (change: AssistantSettings) => void;
}
function topic(id: string, name: string, group: string, items: string[]): ChatRoom {
  return {
    id,
    name,
    group,
    messages: items.map((text, index) =>
      message(index % 2 ? "知屿" : "我", text, index < 2 ? "14:26" : "14:27", {
        cover: id === "coast" && index === 1,
      }),
    ),
  };
}

const mock: ChatSource = {
  async load() {
    return [
      topic("coast", "海岸来信 · 封面设计", "今天", [
        "给《海岸来信》做一张横版封面，想要灯塔和落日。",
        "我把灯塔放在右侧，留出左边的深蓝色天空放片名。",
        "再写一句片头文案，短一点。",
        "风从海上来，带着一封写给你的信。",
      ]),
      {
        ...topic("guide", "组件库开发规范", "昨天", [
          "新组件交付前要注意什么？",
          "确保参数面板、实际预览和复制到业务页面的组件代码使用同一套参数。移除调试页后，组件应当仍能单独使用。",
        ]),
        pinned: true,
      },
      topic("table", "优化表格拖动体验", "今天", [
        "拖动圆角滑块时，怎样才能让表格更流畅？",
        "让滑块自己更新数值，松手或停止拖动后再同步到整张表格。",
        "键盘操作呢？",
        "方向键也能微调。焦点离开时立即提交最后一次调整。",
      ]),
      topic("book", "周末阅读清单", "今天", [
        "周末想读点节奏慢的散文。",
        "可以从汪曾祺的《人间草木》开始，挑一篇写吃食的，配一杯茶。",
      ]),
      topic("movie", "播放器的竖屏适配", "昨天", [
        "手机竖屏怎么放播放按钮？",
        "主按钮放在画面正中。收藏、评论和分享靠右排列，底部给进度条和系统手势留出空间。",
      ]),
      topic("publish", "新版本发布文案", "昨天", [
        "帮我写一句简洁的更新提示。",
        "复制组件时会一并带上你刚刚调好的颜色、间距和字号。",
      ]),
      topic("weekly", "整理项目周报", "过去 7 天", [
        "整理本周进展。",
        "本周完成了表格导出预览和视频竖屏布局。下周优先处理移动端交互问题。",
      ]),
      topic("travel", "旅行相册命名", "过去 7 天", [
        "给海边旅行的相册起个名字。",
        "《潮汐之间》《有风的下午》《沿海慢行》。我最喜欢第二个，像是照片里也藏着海风。",
      ]),
    ];
  },
  async action() {},
  async send({ message: m, roomId, replyId, style, regenerate }, emit, signal) {
    const cover = !m.file && /海报|封面|画一/.test(m.text);
    const coastal = roomId === "coast" || /海|片头|文案|浪漫/.test(m.text);
    let answer = m.file
      ? "已在对话里附上「" + m.file.name + "」。预览只展示附件样式，没有读取文件内容。"
      : cover
        ? "这版用暖色落日照亮海面，把标题留在天空较暗的位置。"
        : /你好|嗨|hello/i.test(m.text)
          ? "你好！今天想写点什么？"
          : /周报|本周|总结/.test(m.text)
            ? "这周完成了聊天界面的初稿，接下来可以确认消息排版和手机上的输入体验。"
            : coastal
              ? regenerate
                ? "潮水退去，信留在了岸边。"
                : "灯塔亮起时，海也有了回音。"
              : regenerate
                ? "这是另一条模拟回答。你也可以继续追问或修改上一条消息。"
                : "收到。这是一条模拟回复，你可以继续追问、引用消息，或者试试切换会话。";
    if (!m.file && style === "brief")
      answer = coastal ? "见字如晤，见海如你。" : answer.split("。")[0] + "。";
    if (!m.file && style === "detailed")
      answer +=
        "\n\n" +
        (coastal
          ? "让海浪声先响两秒，等灯塔亮起时再淡入字幕，配乐可以晚一点进。"
          : "也可以切换到简短回复，比较两种消息的阅读效果。");
    const reply = message("知屿", "", undefined, { id: replyId });
    const letters = Array.from(answer);
    for (let n = 1; n <= letters.length; n++) {
      await delay(n === 1 ? 350 : 45, { signal });
      emit({
        type: "message",
        roomId,
        message: { ...reply, text: letters.slice(0, n).join(""), cover: cover && n === letters.length },
      });
    }
  },
};
export function AIChat({ source = "mock", onSettingsChange, ...props }: AIChatProps) {
  const [local, change] = useState<AssistantSettings>({});
  return (
    <ChatPanel
      {...props}
      assistantName={props.assistantName?.trim() || (source === "mock" ? "知屿" : undefined)}
      {...(onSettingsChange ? {} : local)}
      kind="ai"
      mock={source === "mock"}
      source={source === "mock" ? mock : source}
      configure={onSettingsChange ?? ((patch) => change((old) => ({ ...old, ...patch })))}
    />
  );
}
