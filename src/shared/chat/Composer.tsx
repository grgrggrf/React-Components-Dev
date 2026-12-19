import { useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { IconGlyph } from "../icons/IconGlyph";
import { summary } from "./model";
import { IconButton } from "./Controls";
import type { ChatDraft, ChatMessage, ChatRoom, ReplyStyle } from "./types";

export interface ComposerHandle {
  quote(message: ChatMessage): void;
  edit(message: ChatMessage): void;
  suggest(text: string): void;
  focus(): void;
}

interface ComposerProps {
  ref: Ref<ComposerHandle>;
  room: ChatRoom;
  ai: boolean;
  userName: string;
  assistantName?: string;
  support: boolean;
  group: boolean;
  emoji: boolean;
  files: boolean;
  style: ReplyStyle;
  setStyle(value: ReplyStyle): void;
  ctrl: boolean;
  send(draft: ChatDraft): boolean;
  stop(): void;
  generating: boolean;
  disabled: boolean;
  maxFileMB?: number;
  notify(value: string): void;
}
const emojiList = [
  "😊",
  "😂",
  "😄",
  "🥹",
  "😉",
  "🤔",
  "😅",
  "😎",
  "🤝",
  "🥳",
  "👍",
  "👏",
  "🙌",
  "❤️",
  "✨",
];
interface Draft extends ChatDraft {
  backup?: ChatDraft;
}

/** 输入只更新本编辑器，避免每次按键都让历史消息和示例代码重新渲染。 */
export function Composer({
  ref,
  room,
  ai,
  userName,
  assistantName,
  support,
  group,
  emoji,
  files,
  style,
  setStyle,
  ctrl,
  send,
  stop,
  generating,
  disabled,
  maxFileMB,
  notify,
}: ComposerProps) {
  const [drafts, setDrafts] = useState<Map<string, Draft>>(new Map());
  const [menu, setMenu] = useState<"emoji" | "mention" | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const draft: Draft = drafts.get(room.id) ?? { text: "" };
  const { text, quote, editId } = draft;
  function write(value: Draft) {
    setDrafts((old) => new Map(old).set(room.id, value));
  }
  function focus() {
    input.current?.focus({ preventScroll: true });
  }
  useImperativeHandle(ref, () => ({
    quote(m) {
      write({
        ...(draft.backup ?? draft),
        quote: { id: m.id, author: m.mine ? userName : (assistantName ?? m.author), text: summary(m) },
      });
      focus();
    },
    edit(m) {
      write({ text: m.text, file: m.file, quote: m.quote, editId: m.id, backup: draft.backup ?? draft });
      focus();
    },
    suggest(value) {
      write({ ...draft, text: value });
      focus();
    },
    focus,
  }));
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(Math.max(35, el.scrollHeight), 112) + "px";
  }, [text, room.id]);
  function clearEdit() {
    write(draft.backup ?? { ...draft, quote: undefined });
    focus();
  }
  function submit() {
    if (disabled || generating) return;
    const original = quote && room.messages.find((m) => m.id === quote.id);
    if (
      send({
        text: text.trim(),
        file: files ? draft.file : undefined,
        editId,
        quote: original && !original.note ? quote : undefined,
      })
    ) {
      setDrafts((old) => {
        const next = new Map(old);
        next.delete(room.id);
        return next;
      });
      setMenu(null);
      focus();
    }
  }
  function insert(value: string) {
    const el = input.current;
    if (!el) return;
    const start = el.selectionStart;
    const next = text.slice(0, start) + value + text.slice(el.selectionEnd);
    if (next.length > 3000) {
      notify("消息最多 3000 个字符");
      return;
    }
    write({ ...draft, text: next });
    setMenu(null);
    focus();
    requestAnimationFrame(() => {
      if (input.current === el && el.value === next)
        el.setSelectionRange(start + value.length, start + value.length);
    });
  }
  const options =
    menu === "emoji" && emoji
      ? emojiList
      : menu === "mention" && group
        ? room.members?.map((v) => "@" + v + " ")
        : undefined;
  return (
    <div
      className="chat-composer"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.nativeEvent.isComposing) {
          if (menu) setMenu(null);
          else clearEdit();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
      }}
    >
      {(quote || editId) && (
        <div className="chat-context">
          <span>
            {editId
              ? "编辑并重新发送，将替换此后的对话"
              : room.messages.some((m) => m.id === quote?.id && m.note)
                ? "原消息已撤回"
                : quote?.author + " · " + quote?.text}
          </span>
          <IconButton name="close" label="取消" onClick={clearEdit} />
        </div>
      )}
      {files && draft.file && (
        <div className="chat-context">
          <span>{draft.file.name}</span>
          <IconButton name="close" label="移除附件" onClick={() => write({ ...draft, file: undefined })} />
        </div>
      )}
      <textarea
        ref={input}
        rows={1}
        aria-label="消息正文"
        maxLength={3000}
        value={text}
        placeholder={
          editId
            ? "修改后重新发送…"
            : ai
              ? "给" + (assistantName ?? "AI 助手") + "发消息…"
              : support
                ? "请描述你的问题…"
                : "输入消息…"
        }
        onFocus={() => setMenu(null)}
        onChange={(e) => write({ ...draft, text: e.currentTarget.value })}
        onKeyDown={(e) => {
          if (
            e.nativeEvent.isComposing ||
            e.keyCode === 229 ||
            e.key !== "Enter" ||
            e.shiftKey ||
            e.altKey ||
            (ctrl && !(e.ctrlKey || e.metaKey))
          )
            return;
          e.preventDefault();
          submit();
        }}
      />
      <div className="chat-tools">
        {files && (
          <>
            <input
              hidden
              ref={file}
              type="file"
              aria-label="选择附件"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (!f) return;
                if (maxFileMB && maxFileMB > 0 && f.size > maxFileMB * 1024 * 1024) {
                  notify("附件不能超过 " + maxFileMB + " MB");
                  return;
                }
                write({ ...draft, file: f });
                focus();
              }}
            />
            <IconButton
              name={ai ? "plus" : "paperclip"}
              label="添加附件"
              onClick={() => file.current?.click()}
            />
          </>
        )}
        {emoji && (
          <IconButton
            name="smile"
            label="表情"
            aria-expanded={menu === "emoji"}
            onClick={() => setMenu(menu === "emoji" ? null : "emoji")}
          />
        )}
        {group && !!room.members?.length && (
          <button
            type="button"
            className="chat-icon"
            aria-label="提及成员"
            aria-expanded={menu === "mention"}
            onClick={() => setMenu(menu === "mention" ? null : "mention")}
          >
            @
          </button>
        )}
        {options && (
          <div className={"chat-pop " + (menu === "emoji" ? "chat-emoji" : "chat-mentions")}>
            {options.map((v) => (
              <button type="button" key={v} onClick={() => insert(v)}>
                {v}
              </button>
            ))}
          </div>
        )}
        <span className="chat-grow" />
        {ai ? (
          <select
            aria-label="回复风格"
            value={style}
            onChange={(e) => setStyle(e.currentTarget.value as ReplyStyle)}
          >
            <option value="balanced">标准回复</option>
            <option value="brief">简短回复</option>
            <option value="detailed">详细回复</option>
          </select>
        ) : (
          <small>{ctrl ? "Ctrl / ⌘ + Enter 发送" : "Shift + Enter 换行"}</small>
        )}
        <button
          type="button"
          className="chat-submit"
          aria-label={generating ? "停止生成" : "发送"}
          disabled={!generating && (disabled || (!text.trim() && !(files && draft.file)))}
          onClick={generating ? stop : submit}
        >
          {!ai && "发送"}
          <IconGlyph name={generating ? "stop" : ai ? "arrow-up" : "send"} size={ai ? 20 : 16} />
        </button>
      </div>
    </div>
  );
}
