import { useRequest } from "../../shared/network/context";
import { useState } from "react";
import { HeartFilled, HeartOutlined, MessageOutlined, ShareAltOutlined, StarFilled, StarOutlined } from "@ant-design/icons";
import type { VideoPlayerProps } from "./types";
import styles from "./VideoPlayer.module.css";

interface Props {
  visible: boolean;
  mediaId: string;
  title: string;
  onError: (message: string) => void;
  data?: VideoPlayerProps["portraitSocial"];
}
export function PortraitActions({ visible, mediaId, title, data, onError }: Props) {
  const run = useRequest();
  const [reactions, setReactions] = useState(new Map<string, { favorite?: boolean; liked?: boolean }>());
  const [pending, setPending] = useState(new Set<string>());
  const [panel, setPanel] = useState<{ id: string; kind: "comments" | "share" } | null>(null);
  const [copyNote, setCopyNote] = useState("");
  if (!visible) return null;
  const own = reactions.get(mediaId);
  const favorite = data?.favorite ?? own?.favorite ?? false;
  const liked = data?.liked ?? own?.liked ?? false;
  const comments = data?.comments ?? [];
  const shareText = [title, data?.shareUrl].filter(Boolean).join(" ");
  async function toggle(kind: "favorite" | "liked", selected: boolean) {
    if (pending.has(mediaId)) return;
    setPending(prev => new Set(prev).add(mediaId));
    try {
      await run("视频互动", () => data?.onReactionChange?.(kind, selected, mediaId));
      setReactions(prev => new Map(prev).set(mediaId, { ...prev.get(mediaId), [kind]: selected }));
    } catch {
      onError((kind === "favorite" ? "收藏" : "点赞") + "操作失败，请重试。");
    } finally {
      setPending(prev => {
        const next = new Set(prev);
        next.delete(mediaId);
        return next;
      });
    }
  }
  return <>
    <aside className={styles.rail} aria-label="本集互动">
      <button type="button" aria-label="收藏" disabled={pending.has(mediaId)} aria-pressed={favorite} onClick={() => void toggle("favorite", !favorite)}>
        {favorite ? <StarFilled/> : <StarOutlined/>}{(data?.favoriteCount ?? 0) + Number(data?.favorite === undefined && favorite)}</button>
      <button type="button" aria-label="本集评论" onClick={() => setPanel({ id: mediaId, kind: "comments" })}><MessageOutlined/>{comments.length}</button>
      <button type="button" aria-label="点赞" disabled={pending.has(mediaId)} aria-pressed={liked} onClick={() => void toggle("liked", !liked)}>
        {liked ? <HeartFilled/> : <HeartOutlined/>}{(data?.likeCount ?? 0) + Number(data?.liked === undefined && liked)}</button>
      <button type="button" aria-label="分享本集" onClick={() => { setCopyNote(""); setPanel({ id: mediaId, kind: "share" }); }}><ShareAltOutlined/>分享</button>
    </aside>
    {panel?.id === mediaId && <div className={styles.sheetMask} onClick={() => setPanel(null)}>
      <section role="dialog" aria-label={panel.kind === "share" ? "分享本集" : "本集评论"} className={styles.sheet} onClick={e => e.stopPropagation()}>
        <button type="button" onClick={() => setPanel(null)}>关闭</button>
        <strong>{panel.kind === "comments" ? "本集评论" : "分享本集"}</strong>
        {panel.kind === "comments" ? (comments.length ? comments.map((row, i) => <p key={i}>{row.author} · {row.text}</p>) : <p>暂无评论</p>) :
          <><p>{shareText}</p><button type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(shareText); setCopyNote("已复制"); }
            catch { setCopyNote("请长按上方文字复制"); }
          }}>{copyNote || "复制分享文字"}</button></>}
      </section>
    </div>}
  </>;
}
