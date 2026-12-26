import { useState } from "react";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface NotificationCenterItem {
  id: string;
  category: string;
  title: string;
  read: boolean;
  url?: string;
}
export interface NotificationCenterProps extends EditableProps<NotificationCenterItem> {
  unread?: boolean;
  remove?: boolean;
  onOpen?: (message: NotificationCenterItem) => void;
}
export function NotificationCenter(props: NotificationCenterProps) {
  return <NotificationCenterView key={useRecordScopeKey(props)} {...props} />;
}

function NotificationCenterView(props: NotificationCenterProps) {
  const { unread = false, remove = true, emptyText = "暂时没有新消息" } = props;
  const [category, pick] = useState("");
  return (
    <Panel<NotificationCenterItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.title === "string" && typeof item.read === "boolean" && typeof item.category === "string"
      }
    >
      {({ rows, commit }) => {
        const filtered = rows.filter((r) => (!category || category === r.category) && (!unread || !r.read));
        const count = rows.filter((v) => !v.read).length;
        return (
          <>
            <div className="rc-row">
              <h2>未读 {count}</h2>
              <button
                type="button"
                disabled={!count}
                onClick={() => commit(rows.map((r) => ({ ...r, read: true })))}
              >
                全部已读
              </button>
            </div>
            <div className="rc-row">
              {["", ...new Set(rows.map((r) => r.category))].map((v) => (
                <button key={v} type="button" aria-pressed={v === category} onClick={() => pick(v)}>
                  {v || "全部"}
                </button>
              ))}
            </div>
            {!filtered.length && <p>当前分类没有匹配的消息</p>}
            {filtered.map((item) => (
              <div key={item.id} className="rc-box rc-row">
                <span className="rc-tag">{item.category}</span>
                <strong style={{ flex: "1 1 190px" }}>
                  {!item.read && "● "}
                  {item.title}
                </strong>
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => commit(rows.map((r) => (r === item ? { ...r, read: true } : r)))}
                  >
                    标为已读
                  </button>
                )}
                {resolveHttpUrl(item.url) && (
                  <a
                    href={item.url}
                    onClick={
                      props.onOpen
                        ? (e) => {
                            e.preventDefault();
                            props.onOpen?.(item);
                          }
                        : undefined
                    }
                  >
                    查看 ↗
                  </a>
                )}
                {remove && (
                  <button type="button" onClick={() => commit(rows.filter((r) => r !== item))}>
                    删除
                  </button>
                )}
              </div>
            ))}
          </>
        );
      }}
    </Panel>
  );
}
