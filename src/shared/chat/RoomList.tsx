import { useDeferredValue, useState } from "react";
import { IconGlyph } from "../icons/IconGlyph";
import { Face, IconButton } from "./Controls";
import { summary } from "./model";
import type { ChatRoom } from "./types";

interface Props {
  rooms: ChatRoom[];
  active: string;
  ai: boolean;
  group: boolean;
  open: boolean;
  showTime: boolean;
  showAvatar: boolean;
  userName: string;
  assistantName: string;
  select(id: string): void;
  close(): void;
  create(): void;
  settings(): void;
}
export function RoomList({
  rooms,
  active,
  ai,
  group,
  open,
  showTime,
  showAvatar,
  userName,
  assistantName,
  select,
  close,
  create,
  settings,
}: Props) {
  const [filter, setFilter] = useState("");
  const text = useDeferredValue(filter).trim().toLowerCase();
  const matches = rooms.filter(
    (r) =>
      !text ||
      r.name.toLowerCase().includes(text) ||
      r.messages.some((m) => summary(m).toLowerCase().includes(text)),
  );
  const groups = ai
    ? [...new Set(["置顶", "今天", "昨天", ...matches.map((r) => r.group ?? "其他")])]
    : ["消息"];
  return (
    <>
      {open && <button type="button" aria-label="关闭会话抽屉" className="chat-mask" onClick={close} />}
      <aside className="chat-list" aria-label="会话列表">
        <div className="chat-list-head">
          {ai && showAvatar && <Face name={assistantName} icon="waves" />}
          <strong className="chat-grow chat-cut">{ai ? assistantName : "消息"}</strong>
          <IconButton name="sidebar" label="收起会话列表" onClick={close} />
        </div>
        {ai && (
          <button
            type="button"
            className="chat-new"
            onClick={() => {
              setFilter("");
              create();
            }}
          >
            <IconGlyph name="edit" size={17} />
            新建对话
          </button>
        )}
        <label className="chat-search">
          <IconGlyph name="search" size={16} />
          <input
            type="search"
            placeholder={ai ? "搜索对话" : "搜索会话"}
            aria-label="搜索会话标题或内容"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <nav aria-label="历史消息">
          {groups.map((label) => {
            const items = matches.filter((r) => !ai || (r.pinned ? "置顶" : (r.group ?? "其他")) === label);
            return (
              items.length > 0 && (
                <div key={label}>
                  {ai && <div className="chat-section">{label}</div>}
                  {items.map((r) => {
                    const last = r.messages.at(-1);
                    return (
                      <button
                        type="button"
                        key={r.id}
                        title={r.name}
                        aria-current={active === r.id}
                        className="chat-thread"
                        onClick={() => select(r.id)}
                      >
                        {ai ? (
                          <IconGlyph name={r.pinned ? "pin" : "chat"} size={15} />
                        ) : (
                          showAvatar && (
                            <Face name={r.name} online={r.online} icon={group ? "users" : undefined} />
                          )
                        )}
                        <span className="chat-grow">
                          <span className="chat-thread-line">
                            <span className="chat-cut chat-grow">{r.name}</span>
                            {!ai && showTime && <time>{last?.time}</time>}
                          </span>
                          {!ai && (
                            <span className="chat-thread-line">
                              <span className="chat-cut chat-grow">
                                {last ? summary(last) : "暂无消息"}
                              </span>
                            </span>
                          )}
                        </span>
                        {!!r.unread && (
                          <span className="chat-unread">{r.unread > 99 ? "99+" : r.unread}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )
            );
          })}
          {rooms.length > 0 && !matches.length && <div className="chat-section">没有匹配的会话</div>}
        </nav>
        <div className="chat-identity">
          {showAvatar && <Face name={userName} online={!ai} />}
          <span className="chat-grow chat-cut">{userName}</span>
          {ai && <IconButton name="settings" label="聊天设置" onClick={settings} />}
        </div>
      </aside>
    </>
  );
}
