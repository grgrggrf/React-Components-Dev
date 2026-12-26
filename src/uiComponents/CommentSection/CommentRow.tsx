import { useState } from "react";
import LikeOutlined from "@ant-design/icons/LikeOutlined";
import DislikeOutlined from "@ant-design/icons/DislikeOutlined";
import MessageOutlined from "@ant-design/icons/MessageOutlined";
import type { CommentContext, CommentItem, CommentSectionProps } from "./types";
import { isStaff } from "./types";
import s from "./comment.module.css";

export type RowAction =
  | "like"
  | "dislike"
  | "reply"
  | "edit"
  | "report"
  | "delete"
  | "tree"
  | "mute"
  | "link"
  | "context"
  | "approve"
  | "reject"
  | "photo";
interface Props {
  row: CommentItem;
  ctx: CommentContext;
  options: CommentSectionProps;
  focus?: boolean;
  search: boolean;
  onAction: (action: RowAction, row: CommentItem, value?: string) => void;
}
export function CommentRow({
  row,
  ctx,
  options,
  focus,
  search,
  onAction,
}: Props) {
  const [reveal, setReveal] = useState(false);
  const command = (act: RowAction) => onAction(act, row);
  const staff = isStaff(ctx.viewer),
    mine = row.user.id === ctx.viewer?.id,
    owner = ctx.viewer?.id === ctx.authorId,
    approved = row.review === "approved",
    write = !ctx.readOnly;
  const edit =
    mine &&
    (row.review === "rejected" ||
      (ctx.editMinutes > 0 &&
        Date.now() < row.createdAt + ctx.editMinutes * 60000)) &&
    row.editReview !== "pending" &&
    row.review !== "pending";
  const btn = (name: string, act: RowAction) => (
    <button type="button" onClick={() => command(act)}>
      {name}
    </button>
  );
  const identity = (
    <>
      {options.avatars !== false &&
        (row.user.avatar ? (
          <img className={s.avatar} alt="" src={row.user.avatar} />
        ) : (
          <span className={s.avatar}>{row.user.name.slice(0, 1)}</span>
        ))}
      <strong>{row.user.name}</strong>
    </>
  );
  return (
    <div
      data-comment-id={row.id}
      className={[s.row, focus ? s.focus : ""].join(" ")}
    >
      {row.removed ? (
        <div className={s.tools}>
          <small>{row.removed}</small>
          {!row.parentId && staff && write && btn("移除整个讨论", "tree")}
        </div>
      ) : (
        <>
          <div className={s.meta}>
            {options.renderIdentity ? options.renderIdentity(row.user, identity) : identity}
            {row.user.id === ctx.authorId && <em>作者</em>}
            {row.pinned && <em>置顶</em>}
            <small>UID {row.user.id}</small>
            <time dateTime={new Date(row.createdAt).toISOString()}>
              {new Date(row.createdAt).toLocaleString("zh-CN", {
                month: "numeric",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
            {row.edited && <small>已编辑</small>}
          </div>
          {row.spoiler && options.spoilers && btnSpoiler()}
          {(!row.spoiler || !options.spoilers || reveal) && (
            <>
              <p>{row.text}</p>
              {!!row.images.length && (
                <div className={s.images}>
                  {row.images.map((img, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => onAction("photo", row, img.url)}
                    >
                      <img src={img.url} alt={img.name} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {!approved && (
            <small>
              {row.review === "pending" ? "待审核" : "未通过审核，可修改后重审"}
            </small>
          )}
          {row.editReview && (
            <small>
              修改稿 · {row.editReview === "pending" ? "待审核" : "未通过"}
            </small>
          )}
          {staff && row.editDraft && (
            <details>
              <summary>查看修改稿</summary>
              <p>{row.editDraft.text}</p>
              <div className={s.images}>
                {row.editDraft.images.map((img, i) => (
                  <img key={i} src={img.url} alt={img.name} />
                ))}
              </div>
            </details>
          )}
          <div className={s.tools}>
            {approved && write && (
              <>
                {options.likes !== false && (
                  <button
                    aria-label={"赞 " + row.likes}
                    aria-pressed={row.vote === 1}
                    onClick={() => command("like")}
                  >
                    <LikeOutlined /> {row.likes}
                  </button>
                )}
                <button
                  aria-label="踩"
                  aria-pressed={row.vote === -1}
                  onClick={() => command("dislike")}
                >
                  <DislikeOutlined />{" "}
                  {options.showDislikes !== false ? row.dislikes : "踩"}
                </button>
                {!row.parentId && (
                  <button aria-label="回复" onClick={() => command("reply")}>
                    <MessageOutlined aria-hidden /> 回复
                  </button>
                )}
              </>
            )}
            {staff &&
              write &&
              (row.review === "pending" || row.editReview === "pending") && (
                <>
                  {btn("审核通过", "approve")}
                  {btn("退回修改", "reject")}
                </>
              )}
            <details>
              <summary>更多</summary>
              <div className={s.tools}>
                {approved && btn("复制评论链接", "link")}
                {search && btn("查看讨论上下文", "context")}
                {edit && write && btn("编辑评论", "edit")}
                {!mine && btn("不看此人的评论", "mute")}
                {write && approved && !mine && (
                  <button
                    disabled={row.reported}
                    onClick={() => command("report")}
                  >
                    {row.reported ? "已举报" : "举报"}
                  </button>
                )}
                {write &&
                  (!owner || staff || !isStaff(row.user)) &&
                  btn("删除", "delete")}
                {write && staff && !row.parentId && btn("移除整个讨论", "tree")}
              </div>
            </details>
          </div>
        </>
      )}
    </div>
  );
  function btnSpoiler() {
    return (
      <button aria-expanded={reveal} onClick={() => setReveal(!reveal)}>
        {reveal ? "收起剧透" : "含剧透 · 点此展开"}
      </button>
    );
  }
}
