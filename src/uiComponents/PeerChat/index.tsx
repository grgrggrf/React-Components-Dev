import { ChatPanel } from "../../shared/chat/ChatPanel";
import { message as msg } from "../../shared/chat/model";
import type { ChatProps, ChatRoom, ChatSource } from "../../shared/chat/types";
import { delay } from "../../utils/delay/delay";
export type * from "../../shared/chat/types";

export interface PeerChatProps extends ChatProps {
  mode?: "direct" | "group";
  readReceipts?: boolean;
  allowRecall?: boolean;
}

function directRooms(): ChatRoom[] {
  return [
    {
      id: "su",
      name: "苏晴",
      online: true,
      messages: [
        msg("苏晴", "昨天拍的灯塔，我做了两版封面。", "14:20"),
        msg("我", "想看看保留晚霞的那一版。", "14:21", { read: true }),
        msg("苏晴", "", "14:22", { cover: true }),
        msg("苏晴", "片名放左边，这样能看清远处的灯塔。", "14:22"),
        msg("我", "就用这版吧，色调很舒服。", "14:23", { read: true }),
      ],
    },
    {
      id: "zhou",
      name: "许舟",
      online: true,
      unread: 2,
      messages: [
        msg("许舟", "明天的拍摄计划定了吗？", "13:39"),
        msg("许舟", "我可以提前半小时到。", "13:40"),
      ],
    },
    {
      id: "xia",
      name: "林知夏",
      messages: [
        msg("我", "周三可以一起看样片吗？", "11:02", { read: true }),
        msg("林知夏", "没问题，下午见。", "11:26"),
      ],
    },
    { id: "yuan", name: "顾远", messages: [msg("顾远", "原片已经放在共享相册了。", "09:15")] },
    { id: "ke", name: "陆可", online: true, messages: [msg("陆可", "今天海边的风特别大！", "08:31")] },
  ];
}
function groupRooms(): ChatRoom[] {
  return [
    {
      id: "coast",
      name: "海岸来信 · 制作组",
      members: ["苏晴", "许舟", "林知夏"],
      messages: [
        msg("许舟", "第一集的初剪已发到共享文件夹。", "14:10"),
        msg("苏晴", "封面选了灯塔和晚霞那张，大家看看。", "14:12", { cover: true }),
        msg("我", "片名再往左挪一点点？", "14:13", { read: 3 }),
        msg("林知夏", "可以，我来调整，五点前再发一版。", "14:14"),
      ],
    },
    {
      id: "photos",
      name: "周末摄影小组",
      members: ["许舟", "林知夏", "陆可", "苏晴", "顾远"],
      unread: 3,
      messages: [
        msg("许舟", "周末去海边吗？", "13:16"),
        msg("林知夏", "周日我有空。", "13:18"),
        msg("陆可", "我带三脚架。", "13:21"),
      ],
    },
    {
      id: "cut",
      name: "剪辑协作群",
      members: ["顾远", "许舟", "林知夏", "陆可"],
      messages: [msg("顾远", "字幕时间轴已校对。", "10:21")],
    },
  ];
}
function mockRooms(load: () => ChatRoom[]): ChatSource {
  return {
    async load() {
      return load();
    },
    async action() {},
    async send({ roomId, name, members, message, replyId }, emit, signal) {
      await delay(480, { signal });
      if (!members && ["xia", "yuan"].includes(roomId)) return;
      emit({ type: "read", roomId, messageId: message.id, count: members?.length });
      await delay(750, { signal });
      const text = message.file
        ? "文件收到啦，我稍后看一下。"
        : /你好|嗨|在吗/.test(message.text)
          ? "在的，怎么啦？"
          : /封面|灯塔/.test(message.text)
            ? "好，我把原图也发到共享相册。"
            : "好呀，回头我们再一起看一下。";
      const author = members?.find((n) => message.text.includes("@" + n)) ?? members?.[0] ?? name;
      emit({ type: "message", roomId, message: msg(author, text, undefined, { id: replyId }) });
    },
  };
}
const mocks = { direct: mockRooms(directRooms), group: mockRooms(groupRooms) };

export function PeerChat({
  mode = "direct",
  source = "mock",
  readReceipts = true,
  allowRecall = true,
  ...props
}: PeerChatProps) {
  return (
    <ChatPanel
      {...props}
      key={mode}
      kind={mode}
      mock={source === "mock"}
      source={source === "mock" ? mocks[mode] : source}
      readReceipts={readReceipts}
      allowRecall={allowRecall}
    />
  );
}
