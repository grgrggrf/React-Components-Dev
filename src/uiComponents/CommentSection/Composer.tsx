import { useEffect, useRef, useState } from "react";
import SmileOutlined from "@ant-design/icons/SmileOutlined";
import PictureOutlined from "@ant-design/icons/PictureOutlined";
import { compressImage } from "../../utils/compressImage/compressImage";
import { inspectImage } from "../../utils/compressImage/imageFormat";
import type {
  CommentBody,
  CommentImageRules,
  CommentMedia,
  CommentSectionProps,
} from "./types";
import s from "./comment.module.css";
import { commentId } from "./identifier";

export interface Draft extends CommentBody {
  token: string;
}
export function newDraft(body?: CommentBody): Draft {
  return {
    text: "",
    images: [],
    spoiler: false,
    ...body,
    token: commentId(),
  };
}
const emojiGroups: Record<string, string[]> = {
  日常: ["😂", "❤️", "😊", "🤣", "🥰", "😭", "🙏", "😘"],
  追更: ["🍉", "🐶", "🙌", "🤩", "🥹", "🫣", "🤯", "🍿"],
  社区: ["👍", "👎", "👀", "🎉", "🚀", "😕", "🤔", "👏"],
  购物: ["⭐", "💯", "👌", "🎁", "📦", "😞", "🤝", "😍"],
};
const messages = {
  format: "图片格式不符合或文件损坏，请重试",
  size: "图片压缩后仍超过 {maxMB} MB，请重试",
  animation: "动图超过 {maxMB} MB，请更换较小的动图",
};
interface Props {
  options: CommentSectionProps;
  rules: CommentImageRules;
  initial: () => Draft;
  label?: string;
  cancel: () => void;
  disabled: boolean;
  wait: number;
  save: (d: Draft) => void;
  send: (d: Draft) => Promise<boolean>;
  guard: () => boolean;
  notify: (v: string) => void;
  upload: (f: File) => Promise<CommentMedia>;
}
export function Composer({
  options,
  rules,
  initial,
  label,
  cancel,
  disabled,
  wait,
  save,
  send,
  guard,
  notify,
  upload,
}: Props) {
  const [draft, setDraft] = useState(initial),
    [retryToken, setRetryToken] = useState(""),
    [sending, setSending] = useState(false),
    [uploading, setUploading] = useState(false),
    [picker, setPicker] = useState(false),
    [group, setGroup] = useState("全部");
  const latest = useRef(draft),
    alive = useRef(true),
    busy = useRef(false),
    failed = useRef<File[]>([]),
    file = useRef<HTMLInputElement>(null),
    area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const limit = options.maxLength ?? 300,
    maxCount = rules.maxCount ?? 6,
    maxMB = rules.maxMB ?? 5;
  function change(patch: Partial<CommentBody>) {
    const next = { ...latest.current, ...patch, token: commentId() };
    latest.current = next;
    save(next);
    setDraft(next);
  }
  function warning(kind: keyof typeof messages) {
    return (options.uploadMessages?.[kind] ?? messages[kind]).replaceAll(
      "{maxMB}",
      String(maxMB),
    );
  }
  async function add(files: File[]) {
    if (!guard() || busy.current) return;
    busy.current = true;
    setUploading(true);
    failed.current = [];
    try {
      for (const item of files) {
        if (!alive.current) break;
        if (latest.current.images.length >= maxCount) {
          notify("最多可添加 " + maxCount + " 张图片");
          break;
        }
        let prepared: File;
        try {
          const format = await inspectImage(item),
            animated = format === "animated" || format === "gif";
          if (
            animated
              ? rules.gif === false
              : rules.images === false ||
                !["image/jpeg", "image/png", "image/webp"].includes(format)
          )
            throw Error();
          const url = URL.createObjectURL(item);
          try {
            const image = new Image();
            image.src = url;
            await image.decode();
          } finally {
            URL.revokeObjectURL(url);
          }
          const cap = Math.max(1, Math.floor(maxMB * 1024 * 1024));
          if (animated && item.size > cap) {
            notify(warning("animation"));
            continue;
          }
          prepared = item;
          if (!animated && item.size > cap) {
            const result = await compressImage(item, { maxBytes: cap });
            if (!result.metTarget) {
              notify(warning("size"));
              continue;
            }
            prepared = result.file;
          }
        } catch {
          if (alive.current) notify(warning("format"));
          continue;
        }
        try {
          const image = await upload(prepared);
          if (alive.current)
            change({ images: [...latest.current.images, image] });
        } catch {
          if (alive.current) {
            failed.current.push(item);
            notify("图片上传失败，请重试或移除");
          }
        }
      }
    } finally {
      busy.current = false;
      if (alive.current) setUploading(false);
    }
  }
  async function submit() {
    if (
      !guard() ||
      busy.current ||
      (wait && retryToken !== draft.token) ||
      disabled
    )
      return;
    if (!draft.text.trim() && !draft.images.length) {
      notify("请填写评论或添加图片");
      return;
    }
    if (!draft.text.trim() && rules.imageOnly === false) {
      notify("请为图片填写文字");
      return;
    }
    if (failed.current.length) {
      notify("请重试或移除失败的图片");
      return;
    }
    busy.current = true;
    setSending(true);
    try {
      const ok = await send(draft);
      if (!ok && alive.current) setRetryToken(draft.token);
      if (ok && alive.current) {
        const next = newDraft();
        latest.current = next;
        save(next);
        setDraft(next);
        setPicker(false);
      }
    } finally {
      busy.current = false;
      if (alive.current) setSending(false);
    }
  }
  return (
    <form
      className={s.composer}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {label && (
        <div className={s.tools}>
          {label}
          <button type="button" onClick={cancel}>
            取消
          </button>
        </div>
      )}
      <textarea
        ref={area}
        aria-label="评论内容"
        placeholder="分享你的看法…"
        readOnly={disabled || sending}
        onClick={() => {
          if (disabled) guard();
        }}
        maxLength={limit}
        value={draft.text}
        onChange={(e) => change({ text: e.target.value })}
      />
      {!!draft.images.length && (
        <div className={s.images}>
          {draft.images.map((img, i) => (
            <button
              type="button"
              disabled={sending}
              key={i}
              aria-label={"移除 " + img.name}
              onClick={() =>
                change({ images: draft.images.filter((_, n) => i !== n) })
              }
            >
              <img src={img.url} alt={img.name} /> ×
            </button>
          ))}
        </div>
      )}
      <div className={s.tools}>
        {options.emoji !== false && (
          <button
            type="button"
            disabled={sending}
            aria-expanded={picker}
            onClick={() => {
              if (guard()) setPicker(!picker);
            }}
          >
            <SmileOutlined /> 表情
          </button>
        )}
        {(rules.images !== false || rules.gif !== false) && (
          <button
            type="button"
            disabled={sending || uploading}
            onClick={() => {
              if (guard()) file.current?.click();
            }}
          >
            <PictureOutlined /> {uploading ? "上传中" : "图片"}
          </button>
        )}
        <input
          hidden
          ref={file}
          type="file"
          multiple
          accept={[
            ...(rules.images === false
              ? []
              : ["image/jpeg", "image/png", "image/webp"]),
            ...(rules.gif === false ? [] : ["image/gif"]),
          ].join(",")}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void add(files);
          }}
        />
        {options.spoilers && (
          <label>
            <input
              type="checkbox"
              disabled={disabled || sending}
              checked={draft.spoiler}
              onChange={(e) => change({ spoiler: e.target.checked })}
            />{" "}
            含剧透
          </label>
        )}
        <small>
          {draft.text.length} / {limit}
        </small>
        <button
          className={s.primary}
          disabled={
            (!!wait && retryToken !== draft.token) || sending || uploading
          }
          aria-disabled={disabled || (!!wait && retryToken !== draft.token)}
          type="submit"
        >
          {sending
            ? "发送中"
            : retryToken === draft.token
              ? "重试发送"
              : wait
                ? "还需 " + wait + " 秒"
                : label?.startsWith("编辑")
                  ? "提交修改"
                  : label
                    ? "发布回复"
                    : "发表评论"}
        </button>
      </div>
      {failed.current.length > 0 && (
        <div>
          <button type="button" onClick={() => void add([...failed.current])}>
            重试上传
          </button>
          <button
            type="button"
            onClick={() => {
              failed.current = [];
              setDraft({ ...draft });
            }}
          >
            移除失败图片
          </button>
        </div>
      )}
      {picker && (
        <div className={s.pop}>
          <div className={s.tools}>
            {["全部", ...Object.keys(emojiGroups)].map((g) => (
              <button
                type="button"
                key={g}
                aria-pressed={g === group}
                onClick={() => setGroup(g)}
              >
                {g}
              </button>
            ))}
          </div>
          {(group === "全部"
            ? Object.values(emojiGroups).flat()
            : emojiGroups[group]
          ).map((g) => (
            <button
              type="button"
              key={g}
              onClick={() => {
                if (!guard()) return;
                const input = area.current!,
                  i = input.selectionStart,
                  text =
                    draft.text.slice(0, i) +
                    g +
                    draft.text.slice(input.selectionEnd);
                if (text.length > limit) {
                  notify("已达到字数上限");
                  return;
                }
                change({ text });
                setPicker(false);
                requestAnimationFrame(() => {
                  input.focus();
                  input.setSelectionRange(i + g.length, i + g.length);
                });
              }}
            >
              {g}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
