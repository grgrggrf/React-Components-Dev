import { useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { IconGlyph } from "../icons/IconGlyph";
import { Composer, type ComposerHandle } from "./Composer";
import { Face, IconButton } from "./Controls";
import { MessageList } from "./MessageList";
import { RoomList } from "./RoomList";
import { useChat } from "./useChat";
import type { ChatProps, ChatSource, ReplyStyle, SupportMode } from "./types";
import "./chat.css";
import "./poster.css";

export interface AssistantSettings {
  showAvatar?: boolean;
  showTime?: boolean;
  bothBubbles?: boolean;
  showActions?: boolean;
  theme?: ChatProps["theme"];
  replyStyle?: ReplyStyle;
  sendShortcut?: ChatProps["sendShortcut"];
}
export interface PanelProps extends ChatProps, AssistantSettings {
  source: ChatSource;
  mock: boolean;
  kind: "direct" | "group" | "support" | "ai";
  readReceipts?: boolean;
  allowRecall?: boolean;
  userBubble?: string;
  assistantName?: string;
  configure?: (changes: AssistantSettings) => void;
  service?: {
    agent: SupportMode;
    agentNames: Record<SupportMode, string>;
    allowHandoff: boolean;
    showOrder: boolean;
    title: string;
    quick: string[];
    side?: (ask: (text: string) => void) => ReactNode;
  };
}

export function ChatPanel(c: PanelProps) {
  const ai = c.kind === "ai",
    group = c.kind === "group",
    service = c.service;
  const { source, mock, mockData } = c;
  const adapter = useMemo<ChatSource>(() => {
    if (!mock || !mockData || mockData === "sample") return source;
    return {
      ...source,
      async load(signal) {
        if (mockData === "emptyRooms") return [];
        const rooms = await source.load(signal);
        return rooms.map(room => ({ ...room, messages: [], unread: 0 }));
      },
    };
  }, [source, mock, mockData]);
  const chat = useChat(adapter, ai, c.onError, service?.agent);
  const { room } = chat;
  const [folded, fold] = useState(false);
  const [open, show] = useState(false);
  const [options, menu] = useState(false);
  const [modal, setModal] = useState<"rename" | "settings">("settings");
  const box = useRef<HTMLDialogElement>(null);
  const composer = useRef<ComposerHandle>(null);
  const host = useRef<HTMLDivElement>(null);
  const agent = room?.agent ?? service?.agent;
  const assistantName = c.assistantName ?? "AI 助手";
  const userName = c.userName?.trim() || (c.mock ? "林序" : "我");
  const style = c.replyStyle ?? "balanced";
  const custom = {
    "--tint": c.accent ?? (service ? "#137f70" : "#3566da"),
    "--size": clampFinite(c.fontSize, 12, 28, 14) + "px",
    "--round": clampFinite(c.bubbleRadius, 0, 60, ai ? 18 : 15) + "px",
    "--mine": c.userBubble,
    height: c.height ?? (ai ? 686 : 650),
    colorScheme: c.theme && c.theme !== "auto" ? c.theme : undefined,
  } as CSSProperties;
  function closeList() {
    show(false);
    if ((host.current?.clientWidth ?? 0) > 650) fold(true);
  }
  function dialog(name: "settings" | "rename") {
    menu(false);
    setModal(name);
    box.current?.showModal();
  }
  function toggleTheme() {
    const scheme = host.current && getComputedStyle(host.current).colorScheme;
    const dark =
      scheme === "dark" || (scheme !== "light" && matchMedia("(prefers-color-scheme:dark)").matches);
    c.configure?.({ theme: dark ? "light" : "dark" });
  }
  function ask(text: string) {
    if (!chat.queue) chat.send({ text }, style);
  }
  const allowTransfer = service?.allowHandoff && agent !== "human";
  function transfer() {
    void chat.handoff(c.mock ? service?.agentNames.human : undefined);
  }
  const title = service?.title ?? room?.name;
  const subtitle =
    service && agent
      ? service.agentNames[agent]
      : chat.busy
        ? "正在输入…"
        : group
          ? (room?.members?.length ?? 0) + 1 + " 位成员"
          : room?.online
            ? "在线"
            : "离线";
  return (
    <div
      ref={host}
      className={[
        "lib-chat",
        ai && "is-ai",
        c.bothBubbles && "is-dual",
        folded && "is-folded",
        open && "list-open",
        c.className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={ai ? "人与 AI" : service ? "用户与客服" : group ? "群聊" : "私聊"}
      style={custom}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.nativeEvent.isComposing) {
          menu(false);
          show(false);
        }
      }}
    >
      <div className="chat-layout">
        {!service && (
          <RoomList
            rooms={chat.rooms}
            active={chat.active}
            ai={ai}
            group={group}
            open={open}
            showTime={c.showTime !== false}
            showAvatar={c.showAvatar !== false}
            userName={userName}
            assistantName={assistantName}
            select={(id) => {
              chat.select(id);
              show(false);
              menu(false);
            }}
            close={closeList}
            settings={() => dialog("settings")}
            create={() => {
              show(false);
              void chat.create().then(() => composer.current?.focus());
            }}
          />
        )}
        <div className="chat-main">
          <div className="chat-head">
            {!service && (
              <IconButton
                name="sidebar"
                label="展开会话列表"
                className="chat-open"
                onClick={() => {
                  fold(false);
                  show(true);
                }}
              />
            )}
            {service && c.showAvatar !== false && (
              <Face
                name="客服"
                icon={agent === "human" ? "customer-service" : agent === "bot" ? "ai-chat" : "sparkles"}
              />
            )}
            <div className="chat-grow">
              <strong className="chat-cut" title={title}>
                {title ?? "会话"}
              </strong>
              {room && !ai && (
                <div className={"chat-sub chat-cut" + (room.online ? " is-online" : "")}>{subtitle}</div>
              )}
            </div>
            {c.mock && <small className="chat-mock">模拟会话</small>}
            {ai && (
              <>
                <IconButton
                  name={c.theme === "dark" ? "sun" : "moon"}
                  label="切换明暗主题"
                  onClick={toggleTheme}
                />
                <div
                  className="chat-menu"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) menu(false);
                  }}
                >
                  <IconButton
                    name="ellipsis"
                    label="会话选项"
                    aria-expanded={options}
                    onClick={() => menu(!options)}
                  />
                  {options && (
                    <div className="chat-pop">
                      {room && (
                        <>
                          <button type="button" onClick={() => dialog("rename")}>
                            <IconGlyph name="edit" size={15} />
                            重命名
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void chat.changeRoom({ type: "pin", pinned: !room.pinned });
                              menu(false);
                            }}
                          >
                            <IconGlyph name="pin" size={15} />
                            {room.pinned ? "取消置顶" : "置顶对话"}
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => dialog("settings")}>
                        <IconGlyph name="settings" size={15} />
                        聊天设置
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void chat.create();
                          menu(false);
                        }}
                      >
                        <IconGlyph name="plus" size={15} />
                        新建对话
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {!ai && !service && (
              <IconButton
                name="reply"
                label="引用最新消息"
                onClick={() => {
                  const m = room?.messages.findLast((v) => !v.note);
                  if (m) composer.current?.quote(m);
                }}
              />
            )}
            {allowTransfer && (
              <button type="button" className="chat-transfer" disabled={chat.queue} onClick={transfer}>
                {chat.queue ? "排队中" : "转人工"}
              </button>
            )}
            {service && agent !== service.agent && c.mock && (
              <IconButton
                name="refresh"
                label="恢复模拟接待"
                onClick={() =>
                  chat.changeAgent(service.agent, "已恢复" + service.agentNames[service.agent] + "接待")
                }
              />
            )}
          </div>
          {room ? (
            <>
              <MessageList key={room.id} chat={chat} config={c} composer={composer} />
              <div className="chat-dock">
                {service && (
                  <div className="chat-quick">
                    {service.showOrder && (
                      <button type="button" className="chat-mobile-order" onClick={() => ask("查看物流")}>
                        查看物流
                      </button>
                    )}
                    {service.quick.map((q) => (
                      <button type="button" key={q} disabled={chat.queue} onClick={() => ask(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                <Composer
                  ref={composer}
                  room={room}
                  ai={ai}
                  group={group}
                  support={!!service}
                  files={c.files !== false}
                  emoji={c.emoji !== false}
                  userName={userName}
                  assistantName={c.assistantName}
                  maxFileMB={c.maxFileMB}
                  style={style}
                  setStyle={(replyStyle) => c.configure?.({ replyStyle })}
                  ctrl={c.sendShortcut === "Ctrl"}
                  send={(draft) => {
                    const byText = !!allowTransfer && /^(转人工|人工客服|转人工客服)$/.test(draft.text);
                    const ok = chat.send(draft, style, undefined, byText);
                    if (ok && byText) transfer();
                    return ok;
                  }}
                  stop={chat.stop}
                  generating={ai && chat.busy}
                  disabled={chat.queue}
                  notify={chat.notify}
                />
                {ai && c.mock && (
                  <div className="chat-disclaimer">仅作演示，消息和附件保留在当前预览中</div>
                )}
              </div>
            </>
          ) : (
            <div className="chat-empty" role="status">
              {chat.loading ? "正在加载…" : (chat.error ?? (c.emptyRoomsText?.trim() || "暂无会话"))}
              {chat.error ? (
                <button type="button" onClick={chat.retryLoad}>
                  重试
                </button>
              ) : (
                ai &&
                !chat.loading && (
                  <button type="button" onClick={() => void chat.create()}>
                    新建对话
                  </button>
                )
              )}
            </div>
          )}
          {chat.disconnected && <div role="alert" className="chat-notice">连接中断，消息已保留。<button type="button" onClick={chat.reconnect}>重新连接</button></div>}
          {!chat.disconnected && chat.notice && (
            <div role="status" className="chat-notice">
              {chat.notice}
            </div>
          )}
        </div>
        {service?.side?.(ask)}
      </div>
      {ai && (
        <dialog
          ref={box}
          className="chat-dialog"
          aria-label={modal === "rename" ? "重命名对话" : "聊天设置"}
          onClick={(e) => {
            if (e.target === e.currentTarget) box.current?.close();
          }}
        >
          <div className="chat-form">
            <div className="chat-form-head">
              <strong>{modal === "rename" ? "重命名对话" : "聊天设置"}</strong>
              <IconButton name="close" label="关闭" onClick={() => box.current?.close()} />
            </div>
            {modal === "rename" && room ? (
              <form
                key={room.id + room.name}
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = String(new FormData(e.currentTarget).get("title") ?? "").trim();
                  if (name) {
                    void chat.changeRoom({ type: "rename", name });
                    box.current?.close();
                  }
                }}
              >
                <input
                  aria-label="对话标题"
                  name="title"
                  maxLength={48}
                  defaultValue={room.name}
                  required
                />
                <button type="submit" className="chat-submit">
                  保存
                </button>
              </form>
            ) : (
              <>
                <label>
                  外观
                  <select
                    value={c.theme ?? "auto"}
                    onChange={(e) => c.configure?.({ theme: e.currentTarget.value as ChatProps["theme"] })}
                  >
                    <option value="auto">跟随系统</option>
                    <option value="light">白天</option>
                    <option value="dark">夜间</option>
                  </select>
                </label>
                <label>
                  发送快捷键
                  <select
                    value={c.sendShortcut ?? "Enter"}
                    onChange={(e) =>
                      c.configure?.({ sendShortcut: e.currentTarget.value === "Enter" ? "Enter" : "Ctrl" })
                    }
                  >
                    <option>Enter</option>
                    <option value="Ctrl">Ctrl / ⌘ + Enter</option>
                  </select>
                </label>
                {(
                  [
                    ["bothBubbles", "双方都显示气泡"],
                    ["showAvatar", "显示助手头像"],
                    ["showTime", "显示回复时间"],
                    ["showActions", "显示消息操作栏"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k}>
                    {label}
                    <input
                      type="checkbox"
                      checked={c[k] ?? k !== "bothBubbles"}
                      onChange={(e) => c.configure?.({ [k]: e.currentTarget.checked })}
                    />
                  </label>
                ))}
              </>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
