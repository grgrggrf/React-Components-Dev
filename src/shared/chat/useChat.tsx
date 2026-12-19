import { useRequest } from "../network/context";
import { useEffect, useRef, useState } from "react";
import { message, nextId, receive, summary } from "./model";
import type {
  ChatAction,
  ChatDraft,
  ChatEvent,
  ChatMessage,
  ChatProps,
  ChatRoom,
  ChatSource,
  ChatVote,
  ReplyStyle,
  SupportMode,
} from "./types";

interface Session {
  source?: ChatSource;
  rooms: ChatRoom[];
  active: string;
  loading?: boolean;
  error?: string;
}
const initial: Session = { rooms: [], active: "", loading: true };

function update(state: Session, id: string, change: (room: ChatRoom) => ChatRoom) {
  return { ...state, rooms: state.rooms.map((r) => (r.id === id ? change(r) : r)) };
}

/** 一个请求只更新所属会话。切换会话保留进行中的回复，卸载、切换数据源或停止生成时取消。 */
export function useChat(
  source: ChatSource,
  ai: boolean,
  onError: ChatProps["onError"],
  defaultAgent?: SupportMode,
) {
  const request = useRequest();
  const [disconnected, disconnect] = useState(false);
  const [generation, reconnect] = useState(0);
  const [loaded, set] = useState<Session>(initial);
  // 数据源切换时立即卸载上一套输入框和会话，防止同名房间复用旧草稿。
  const state = loaded.source === source ? loaded : initial;
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [notice, notify] = useState("");
  const [queue, setQueue] = useState("");
  const pending = useRef(new Map<string, AbortController>());
  const life = useRef<AbortController | null>(null);
  const report = useRef(onError);
  useEffect(() => {
    report.current = onError;
  }, [onError]);

  function emit(event: ChatEvent) {
    set((s) => update(s, event.roomId, (room) => receive(room, event, s.active === room.id)));
  }
  useEffect(() => {
    const controller = new AbortController();
    life.current = controller;
    const jobs = pending.current;
    const { signal } = controller;
    async function load() {
      try {
        const rooms = await request("读取会话", s => source.load(s), {signal, read:true});
        if (signal.aborted) return;
        set({ source, rooms, active: rooms[0]?.id ?? "" });
        setBusy({});
        setQueue("");
        disconnect(false);
      } catch (error) {
        if (signal.aborted) return;
        set({ source, rooms: [], active: "", error: "会话加载失败" });
        report.current?.(error);
      }
    }
    void load();
    return () => {
      controller.abort();
      jobs.forEach((job) => job.abort());
      jobs.clear();
    };
  }, [source, reload, request]);

  const connectedSource = state.source && !state.error ? source : undefined;
  useEffect(() => {
    if (!connectedSource?.subscribe) return;
    const controller = new AbortController();
    const { signal } = controller;
    let unsubscribe: (() => void) | undefined;
    let timer: number | undefined;
    let attempts = 0;
    let revision = 0;
    function lost() {
      if (signal.aborted || timer !== undefined) return;
      revision++;
      disconnect(true);
      if (attempts < 3) timer = window.setTimeout(connect, 1000 * 2 ** attempts++);
    }
    function connect() {
      clearTimeout(timer);
      timer = undefined;
      if (navigator.onLine === false) { lost(); return; }
      const version = ++revision;
      const active = () => version === revision && !signal.aborted;
      const receive = (event: ChatEvent) => { if (active()) emit(event); };
      unsubscribe?.();
      try {
        unsubscribe = connectedSource?.subscribe?.(receive, () => { if (active()) lost(); });
        if (!active()) return;
        if (connectedSource?.resume && (attempts || generation || version > 1)) {
          void request("同步消息", s => connectedSource.resume?.(receive, s), {signal, read:true}).then(
            () => { if (active()) disconnect(false); },
            error => { if (active()) { report.current?.(error); lost(); } });
        } else disconnect(false);
      } catch (error) {
        report.current?.(error);
        lost();
      }
    }
    const online = () => { attempts = 0; connect(); };
    connect();
    window.addEventListener("online", online);
    window.addEventListener("offline", lost);
    return () => {
      controller.abort();
      clearTimeout(timer);
      unsubscribe?.();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", lost);
    };
  }, [connectedSource, generation, request]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => notify(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const room = state.rooms.find((r) => r.id === state.active);
  function select(id: string) {
    set((s) => update({ ...s, active: id }, id, (r) => ({ ...r, unread: 0 })));
  }
  async function act(id: string, action: ChatAction) {
    const signal = life.current?.signal;
    if (!signal || signal.aborted) return false;
    try {
      if (!source.action) {
        notify("当前数据源未提供此操作");
        return false;
      }
      await request("聊天操作", s => source.action?.(id, action, s), {signal});
      return !signal.aborted;
    } catch (error) {
      if (!signal.aborted) {
        notify("操作未完成，请重试");
        report.current?.(error);
      }
      return false;
    }
  }

  function send(draft: ChatDraft, style: ReplyStyle, retry?: ChatMessage, handoffRequested = false) {
    if (!room || (!draft.text.trim() && !draft.file && !retry)) return false;
    const id = room.id;
    if (disconnected) { notify("连接已断开，请重连后发送"); return false; }
    if (ai && pending.current.has(id)) return false;
    const question =
      retry ?? message("我", draft.text.trim(), undefined, { file: draft.file, quote: draft.quote });
    const replyId = ai ? nextId() : "reply-" + question.id;
    const key = ai ? id : question.id;
    const controller = new AbortController();
    const { signal } = controller;
    pending.current.set(key, controller);
    setBusy((b) => ({ ...b, [key]: id }));
    const replaceFrom = retry ? (ai ? room.messages.at(-1)?.id : retry.id) : draft.editId;
    const placeholder = ai ? message("AI 助手", "", undefined, { id: replyId }) : undefined;
    set((s) =>
      update(s, id, (r) => {
        const cut = ai ? r.messages.findIndex((m) => m.id === replaceFrom) : -1;
        const messages =
          !ai && retry
            ? r.messages.map((m) => (m.id === retry.id ? { ...m, failed: false } : m))
            : r.messages.slice(0, cut < 0 ? undefined : cut);
        if (!retry) messages.push(question);
        if (placeholder) messages.push(placeholder);
        const name =
          ai && !r.messages.length && r.name === "新对话" ? summary(question).slice(0, 24) : r.name;
        return { ...r, name, messages, group: "今天" };
      }),
    );
    async function run(r: ChatRoom) {
      try {
        await request("发送消息", s => source.send(
          {
            roomId: id,
            name: r.name,
            members: r.members,
            message: question,
            agent: r.agent ?? defaultAgent,
            replyId,
            style,
            replaceFrom,
            regenerate: !!retry,
            handoffRequested,
          },
          (event) => {
            if (!s.aborted) emit(event);
          },
          s,
        ), { signal, timeoutMs:ai ? 120000 : 30000 });
      } catch (error) {
        if (!signal.aborted) {
          if (ai)
            set(state => update(state, id, item => ({
              ...item, messages:item.messages.map(m => m.id === replyId ?
                {...m, text:m.text ? m.text + "\n[回复中断，可重新生成]" : "回复失败，请重新生成。"} : m),
            })));
          else
            set((s) =>
              update(s, id, (item) => ({
                ...item,
                messages: item.messages.map((m) => (m.id === question.id ? { ...m, failed: true } : m)),
              })),
            );
          notify("发送失败，请重试");
          report.current?.(error);
        }
      } finally {
        if (pending.current.get(key) === controller) {
          pending.current.delete(key);
          setBusy((b) => {
            const next = { ...b };
            delete next[key];
            return next;
          });
        }
      }
    }
    void run(room);
    return true;
  }

  function stop() {
    if (!room) return;
    pending.current.get(room.id)?.abort();
    pending.current.delete(room.id);
    setBusy((b) => {
      const next = { ...b };
      delete next[room.id];
      return next;
    });
    set((s) =>
      update(s, room.id, (r) => ({
        ...r,
        messages: r.messages.map((m, i) =>
          i === r.messages.length - 1 && !m.mine
            ? { ...m, stopped: true, text: m.text || "已停止生成" }
            : m,
        ),
      })),
    );
  }

  async function recall(m: ChatMessage) {
    if (!room || !m.mine) return;
    if (!m.failed && !(await act(room.id, { type: "recall", messageId: m.id }))) return;
    pending.current.get(m.id)?.abort();
    emit({ type: "recalled", roomId: room.id, messageId: m.id, text: "你撤回了一条消息" });
  }
  async function vote(m: ChatMessage, value: ChatVote) {
    const vote = m.vote === value ? 0 : value;
    if (!room || !(await act(room.id, { type: "vote", messageId: m.id, vote }))) return;
    set((s) =>
      update(s, room.id, (r) => ({
        ...r,
        messages: r.messages.map((old) => (old.id === m.id ? { ...old, vote } : old)),
      })),
    );
  }
  async function create() {
    const blank = state.rooms.find((r) => !r.messages.length && r.name === "新对话");
    if (blank) {
      select(blank.id);
      return;
    }
    const id = nextId(),
      name = "新对话";
    if (await act(id, { type: "create", name })) {
      set((s) => ({ ...s, active: id, rooms: [{ id, name, messages: [], group: "今天" }, ...s.rooms] }));
    }
  }
  async function changeRoom(action: Extract<ChatAction, { type: "pin" } | { name: string }>) {
    if (room && (await act(room.id, action)))
      set((s) =>
        update(s, room.id, (r) =>
          action.type === "pin" ? { ...r, pinned: action.pinned } : { ...r, name: action.name },
        ),
      );
  }
  function changeAgent(agent: SupportMode, text: string) {
    if (!room) return;
    emit({ type: "agent", roomId: room.id, agent });
    emit({ type: "message", roomId: room.id, message: message("", text, undefined, { note: true }) });
  }
  async function handoff(welcome?: string) {
    if (!room || queue || room.agent === "human") return;
    const id = room.id;
    const signal = life.current?.signal;
    setQueue(id);
    if (await act(id, { type: "handoff" })) {
      if (welcome) pending.current.forEach((job) => job.abort());
      changeAgent("human", "人工客服已接入，聊天记录已保留");
      if (welcome)
        emit({
          type: "message",
          roomId: id,
          message: message(welcome, "您好，我已看到之前的聊天记录。请问还需要帮您处理什么？"),
        });
    }
    if (!signal?.aborted) setQueue("");
  }
  return {
    ...state,
    room,
    select,
    send,
    stop,
    recall,
    vote,
    create,
    changeRoom,
    handoff,
    changeAgent,
    busy: Object.values(busy).includes(state.active),
    queue: !!queue,
    notice,
    notify,
    disconnected,
    reconnect: () => reconnect(n => n+1),
    retryLoad() {
      set(initial);
      setReload((n) => n + 1);
    },
  };
}
