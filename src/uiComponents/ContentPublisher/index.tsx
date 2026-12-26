import { createRecordId } from "../../shared/records/createRecordId";
import { useState } from "react";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface ContentPublisherItem {
  id: string;
  text: string;
  topic?: string;
  files?: File[];
}
export interface ContentPublisherProps extends EditableProps<ContentPublisherItem> {
  limit?: number;
  media?: boolean;
  button?: string;
}
export function ContentPublisher(props: ContentPublisherProps) {
  return <ContentPublisherView key={useRecordScopeKey(props)} {...props} />;
}

function ContentPublisherView(props: ContentPublisherProps) {
  const {
    limit = 500,
    media = true,
    button = "发布动态",
    emptyText = "暂无发布内容，写下你的第一篇动态吧！",
  } = props;
  const [text, set] = useState("");
  const [topic, tag] = useState("");
  const [files, attach] = useState<File[]>([]);
  const [message, notify] = useState("");
  const [draft, store] = useState<ContentPublisherItem>();
  return (
    <Panel<ContentPublisherItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.text === "string" &&
        (!item.topic || typeof item.topic === "string") &&
        (!item.files || Array.isArray(item.files))
      }
      allowEmpty
    >
      {({ rows, commit }) => (
        <>
          <textarea
            aria-label="发布内容"
            placeholder="分享新鲜事…"
            rows={5}
            maxLength={limit}
            value={text}
            onChange={(e) => set(e.target.value)}
          />
          <div className="rc-row">
            <input placeholder="添加话题" value={topic} onChange={(e) => tag(e.target.value)} />
            <small>
              {text.length} / {limit}
            </small>
            {media && (
              <input
                type="file"
                multiple
                accept="image/*,video/*,.pdf,.txt"
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (
                    picked.length + files.length > 9 ||
                    picked.some((f) => f.size > 50 * 1024 ** 2 || !f.size)
                  ) {
                    notify("最多 9 个附件，单个非空文件不超过 50 MB");
                    return;
                  }
                  attach([...files, ...picked]);
                  notify("");
                }}
              />
            )}
          </div>
          {media &&
            files.map((file, i) => (
              <button type="button" key={i} onClick={() => attach(files.filter((v) => v !== file))}>
                {file.name} ×
              </button>
            ))}
          <div className="rc-row">
            <button
              type="button"
              onClick={() => {
                store({ text, topic, files, id: "draft" });
                notify("已保存本页草稿");
              }}
            >
              保存草稿
            </button>
            {draft && (
              <button
                type="button"
                onClick={() => {
                  set(draft.text);
                  tag(draft.topic ?? "");
                  attach(draft.files ?? []);
                }}
              >
                恢复草稿
              </button>
            )}
            <button
              type="button"
              className="rc-primary"
              disabled={(!text.trim() && !(media && files.length)) || text.length > limit}
              onClick={() =>
                commit(
                  [{ id: createRecordId(), text: text.trim(), topic, files: media ? files : [] }, ...rows],
                  () => {
                    set("");
                    tag("");
                    attach([]);
                    store(undefined);
                    notify("已发布");
                  },
                )
              }
            >
              {button}
            </button>
          </div>
          <span role="status">{message}</span>
          {rows.map((r) => (
            <article key={r.id} className="rc-box rc-stack">
              {r.topic && <b>#{r.topic}</b>}
              <p style={{ whiteSpace: "pre-wrap" }}>{r.text}</p>
              {r.files?.map((file, i) => (
                <small key={i}>{file.name}</small>
              ))}
            </article>
          ))}
        </>
      )}
    </Panel>
  );
}
