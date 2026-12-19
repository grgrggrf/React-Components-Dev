export type ReplyStyle = "brief" | "balanced" | "detailed";
export type ChatTheme = "auto" | "light" | "dark";
export type SupportMode = "bot" | "human" | "ai";
export type ChatVote = -1 | 0 | 1;

export interface ChatMessage {
  id: string;
  author: string;
  text: string;
  time: string;
  mine?: boolean;
  note?: boolean;
  /** 本地附件只在当前组件存活期间保留。远端附件通过 attachment 返回。 */
  file?: File;
  attachment?: { name: string; url: string; image?: boolean };
  cover?: boolean;
  quote?: { id: string; author: string; text: string };
  read?: boolean | number;
  vote?: ChatVote;
  stopped?: boolean;
  failed?: boolean;
  tracking?: string[];
}

export interface ChatRoom {
  id: string;
  name: string;
  messages: ChatMessage[];
  online?: boolean;
  members?: string[];
  unread?: number;
  pinned?: boolean;
  group?: string;
  agent?: SupportMode;
}

export interface ChatRequest {
  roomId: string;
  message: ChatMessage;
  /** 同一次流式回复内保持不变。 */
  replyId: string;
  style: ReplyStyle;
  agent?: SupportMode;
  regenerate?: boolean;
  handoffRequested?: boolean;
  replaceFrom?: string;
  members?: string[];
  name: string;
}

export type ChatEvent =
  | { type: "message"; roomId: string; message: ChatMessage }
  | { type: "read"; roomId: string; messageId: string; count?: number }
  | { type: "recalled"; roomId: string; messageId: string; text: string }
  | { type: "agent"; roomId: string; agent: SupportMode };

export type ChatAction =
  | { type: "create" | "rename"; name: string }
  | { type: "pin"; pinned: boolean }
  | { type: "recall"; messageId: string }
  | { type: "vote"; messageId: string; vote: ChatVote }
  | { type: "handoff" };

export type ChatEmit = (event: ChatEvent) => void;

/** 实际传输由调用方实现。消息以 id 合并，流式场景每次传入截至当前的全文。 */
export interface ChatSource {
  load(signal: AbortSignal): Promise<ChatRoom[]>;
  send(request: ChatRequest, emit: ChatEmit, signal: AbortSignal): Promise<void>;
  /** 连接中断时调用 disconnected，返回清理订阅的函数。 */
  subscribe?(emit: ChatEmit, disconnected?: () => void): () => void;
  /** 重连后按服务端游标补发遗漏事件，消息按 id 合并。 */
  resume?(emit: ChatEmit, signal: AbortSignal): Promise<void>;
  action?(roomId: string, action: ChatAction, signal: AbortSignal): Promise<void>;
}

export interface ChatProps {
  source?: "mock" | ChatSource;
  /** 仅改变内置 Mock 的初始数据，不覆盖外部数据源。 */
  mockData?: "sample" | "emptyMessages" | "emptyRooms";
  emptyText?: string;
  emptyRoomsText?: string;
  /** 用于自己的头像、会话栏与引用署名，业务身份仍由数据源判断。 */
  userName?: string;
  theme?: ChatTheme;
  accent?: string;
  fontSize?: number;
  bubbleRadius?: number;
  showAvatar?: boolean;
  showTime?: boolean;
  emoji?: boolean;
  files?: boolean;
  maxFileMB?: number;
  sendShortcut?: "Enter" | "Ctrl";
  height?: number | string;
  className?: string;
  onError?: (error: unknown) => void;
}

export interface ChatDraft {
  text: string;
  file?: File;
  quote?: ChatMessage["quote"];
  editId?: string;
}
