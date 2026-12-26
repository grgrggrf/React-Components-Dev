import { useState } from "react";
import { copyText } from "../../utils/copyText/copyText";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface InteractionBarItem {
  likes: number;
  dislikes: number;
  stars: number;
  liked?: boolean;
  disliked?: boolean;
  starred?: boolean;
}
export interface InteractionBarProps extends EditableProps<InteractionBarItem> {
  share?: boolean;
  link?: string;
  counts?: boolean;
}
export function InteractionBar(props: InteractionBarProps) {
  return <InteractionBarView key={useRecordScopeKey(props)} {...props} />;
}

function InteractionBarView(props: InteractionBarProps) {
  const { share = true, link = "", counts = true, emptyText = "暂无互动，来留下第一份喜欢吧！" } = props;
  const [notice, set] = useState("");
  return (
    <Panel<InteractionBarItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        [item.likes, item.dislikes, item.stars].every((n) => Number.isSafeInteger(n) && n >= 0)
      }
      allowEmpty
    >
      {({ rows, commit }) => {
        const r = rows[0] ?? { likes: 0, dislikes: 0, stars: 0 };
        function toggle(action: "liked" | "disliked" | "starred") {
          const next = { ...r, [action]: !r[action] };
          if (action === "liked") next.disliked = false;
          if (action === "disliked") next.liked = false;
          function adjust(n: number, before = false, after = false) {
            return Math.max(0, n + Number(after) - Number(before));
          }
          commit([
            {
              ...next,
              likes: adjust(r.likes, r.liked, next.liked),
              dislikes: adjust(r.dislikes, r.disliked, next.disliked),
              stars: adjust(r.stars, r.starred, next.starred),
            },
          ]);
        }
        return (
          <div className="rc-row">
            <button type="button" aria-pressed={!!r.liked} onClick={() => toggle("liked")}>
              点赞 {counts && r.likes}
            </button>
            <button type="button" aria-pressed={!!r.disliked} onClick={() => toggle("disliked")}>
              点踩 {counts && r.dislikes}
            </button>
            <button type="button" aria-pressed={!!r.starred} onClick={() => toggle("starred")}>
              收藏 {counts && r.stars}
            </button>
            {share && (
              <button
                type="button"
                onClick={async () => {
                  const target = resolveHttpUrl(link || location.href);
                  set(target && (await copyText(target)) ? "链接已复制" : "分享失败，请检查网址或剪贴板权限");
                }}
              >
                分享
              </button>
            )}
            <span role="status">{notice}</span>
          </div>
        );
      }}
    </Panel>
  );
}
