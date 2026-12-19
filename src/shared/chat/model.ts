import type { ChatEvent, ChatMessage, ChatRoom } from "./types";

let sequence = 0;
export const nextId = () => globalThis.crypto?.randomUUID?.() ?? "chat-" + Date.now() + "-" + ++sequence;
export const now = () =>
  new Date().toLocaleTimeString("zh-CN", { hour12: false, hour: "2-digit", minute: "2-digit" });
export function message(
  author: string,
  text: string,
  time = now(),
  extra?: Partial<ChatMessage>,
): ChatMessage {
  return { id: nextId(), author, text, time, mine: author === "我", ...extra };
}

export function summary(m: ChatMessage) {
  return m.text || m.file?.name || m.attachment?.name || (m.cover ? "[图片]" : "");
}

export function receive(room: ChatRoom, event: ChatEvent, active: boolean): ChatRoom {
  if (event.type === "agent") return { ...room, agent: event.agent };
  if (event.type === "message") {
    const m = event.message;
    const messages = room.messages.slice();
    const index = messages.findIndex((old) => old.id === m.id);
    if (index < 0) messages.push(m);
    else messages[index] = m;
    const unread = index < 0 && !active && !m.mine && !m.note ? (room.unread ?? 0) + 1 : room.unread;
    return { ...room, messages, unread };
  }
  const messages = room.messages.map((m) => {
    if (event.type === "read")
      return m.id === event.messageId && !m.note ? { ...m, read: event.count ?? true } : m;
    if (m.id === event.messageId)
      return { id: m.id, author: "", time: m.time, note: true, text: event.text };
    if (m.quote?.id === event.messageId) return { ...m, quote: { ...m.quote, text: "原消息已撤回" } };
    return m;
  });
  return { ...room, messages };
}
