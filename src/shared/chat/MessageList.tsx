import { memo, useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { copyText } from "../../utils/copyText/copyText";
import { Attachment, Face, IconButton } from "./Controls";
import { summary } from "./model";
import type { ChatMessage } from "./types";
import type { ComposerHandle } from "./Composer";
import type { useChat } from "./useChat";
import type { PanelProps } from "./ChatPanel";

interface Props {
  config: PanelProps;
  chat: ReturnType<typeof useChat>;
  composer: RefObject<ComposerHandle | null>;
}
type Operation = "edit" | "reply" | "recall" | "copy" | "up" | "down" | "retry";
interface RowProps {
  m: ChatMessage;
  config: PanelProps;
  pending: boolean;
  last: boolean;
  action: (op: Operation, m: ChatMessage) => void;
}
const Row = memo(function Row({ m, config: c, pending, last, action }: RowProps) {
  if (m.note) return <div className="chat-note">{m.text}</div>;
  const ai = c.kind === "ai";
  const mine = m.mine;
  const author = !mine && (ai || c.kind !== "direct");
  const displayName = (mine ? c.userName : ai ? c.assistantName : undefined)?.trim() || m.author;
  return (
    <article className={"chat-msg" + (mine ? " is-mine" : "")}>
      {c.showAvatar !== false && (!ai || !mine) && (
        <Face
          name={displayName}
          icon={ai ? "waves" : c.kind === "support" && !mine ? "customer-service" : undefined}
        />
      )}
      <div className="chat-bubble">
        {(author || (!ai && c.showTime !== false)) && (
          <div className="chat-meta">
            {author && <b className="chat-cut">{displayName}</b>}
            {c.showTime !== false && <time>{m.time}</time>}
            {m.stopped && <small>已停止</small>}
          </div>
        )}
        {m.quote && (
          <div className="chat-quote chat-cut">
            {m.quote.author} · {m.quote.text}
          </div>
        )}
        {(m.text || pending) && <div className="chat-text">{m.text || "正在输入…"}</div>}
        {(m.attachment || m.file || m.cover) && <Attachment item={m} />}
        {c.service?.showOrder &&
          m.tracking?.map((line) => (
            <div key={line} className="chat-track">
              {line}
            </div>
          ))}
        {m.failed ? (
          <button type="button" className="chat-failed" onClick={() => action("retry", m)}>
            发送失败，点击重试
          </button>
        ) : (
          mine &&
          c.readReceipts && (
            <div className="chat-read">
              {m.read ? (typeof m.read === "number" ? m.read + " 人已读" : "已读") : "已发送"}
            </div>
          )
        )}
        {ai && !mine && c.showActions !== false && !pending && (
          <div className="chat-msg-actions">
            <IconButton name="copy" label="复制回复" onClick={() => action("copy", m)} />
            <IconButton name="reply" label="引用回复" onClick={() => action("reply", m)} />
            <IconButton
              name="thumbs-up"
              label="有帮助"
              aria-pressed={m.vote === 1}
              onClick={() => action("up", m)}
            />
            <IconButton
              name="thumbs-down"
              label="没帮助"
              aria-pressed={m.vote === -1}
              onClick={() => action("down", m)}
            />
            {last && <IconButton name="refresh" label="重新生成" onClick={() => action("retry", m)} />}
          </div>
        )}
      </div>
      {(!ai || (mine && c.showActions !== false)) && (
        <div className="chat-hover">
          {ai ? (
            <IconButton name="edit" label="编辑消息" onClick={() => action("edit", m)} />
          ) : mine && c.allowRecall ? (
            <IconButton name="recall" label="撤回消息" onClick={() => action("recall", m)} />
          ) : (
            <IconButton name="reply" label="引用回复" onClick={() => action("reply", m)} />
          )}
        </div>
      )}
    </article>
  );
});

export function MessageList({ config: c, chat, composer }: Props) {
  const room = chat.room!;
  const ai = c.kind === "ai";
  const view = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const [jump, setJump] = useState(false);
  const last = room.messages.at(-1);
  const parent = room.messages.at(-2);
  function bottom() {
    if (view.current) view.current.scrollTop = view.current.scrollHeight;
    follow.current = true;
    setJump(false);
  }
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (follow.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = view.current;
    if (el && (follow.current || last?.mine || (ai && parent?.mine && !last?.text))) {
      el.scrollTop = el.scrollHeight;
    }
  }, [last, ai, parent]);
  function action(op: Operation, m: ChatMessage) {
    switch (op) {
      case "edit":
        if (chat.busy) chat.notify("请先停止当前回复");
        else composer.current?.edit(m);
        break;
      case "reply":
        composer.current?.quote(m);
        break;
      case "recall":
        void chat.recall(m);
        break;
      case "copy":
        void copyText(summary(m)).then((ok) => chat.notify(ok ? "已复制" : "无法访问剪贴板，请手动复制"));
        break;
      case "up":
      case "down":
        void chat.vote(m, op === "up" ? 1 : -1);
        break;
      case "retry": {
        const question = ai ? parent : m;
        if (question?.mine && chat.send({ text: question.text }, c.replyStyle ?? "balanced", question))
          bottom();
        break;
      }
    }
  }
  const latest = useRef(action);
  useLayoutEffect(() => {
    latest.current = action;
  });
  const dispatch = useCallback((op: Operation, m: ChatMessage) => latest.current(op, m), []);
  return (
    <>
      <div
        className="chat-stream"
        ref={view}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 45;
          setJump(!follow.current);
        }}
      >
        <div
          className="chat-feed"
          role="log"
          aria-label="对话消息"
          aria-live="polite"
          aria-busy={ai && chat.busy}
        >
          {!room.messages.length && (
            <div className="chat-empty">
              {ai && c.showAvatar !== false && <Face name={c.assistantName ?? "AI"} icon="waves" />}
              <strong>{c.emptyText?.trim() || (ai ? "今天想聊点什么？" : "还没有消息")}</strong>
              {ai &&
                ["帮我写一段片头文案", "设计一张海报", "整理本周工作"].map((s) => (
                  <button type="button" key={s} onClick={() => composer.current?.suggest(s)}>
                    {s}
                  </button>
                ))}
            </div>
          )}
          {room.messages.map((m) => (
            <Row
              key={m.id}
              m={m}
              config={c}
              pending={ai && chat.busy && last === m}
              last={m === last && !!parent?.mine}
              action={dispatch}
            />
          ))}
          {chat.queue && <div className="chat-note">正在转接人工客服，聊天记录将一并保留</div>}
        </div>
      </div>
      {jump && (
        <div className="chat-jump">
          <IconButton name="arrow-down" label="回到最新消息" onClick={bottom} />
        </div>
      )}
    </>
  );
}
