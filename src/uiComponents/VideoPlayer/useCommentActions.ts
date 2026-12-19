import { useRequest } from "../../shared/network/context";
import { useCallback, useEffect, useRef, useState } from "react";
import { readStoredJson } from "../../utils/readStoredJson/readStoredJson";
import type { DanmakuAction, VideoComment, VideoPlayerProps } from "./types";

interface Changes { liked?: boolean; hidden?: boolean; text: string; time: number }
type ChangesById = Map<string, Changes>;

function readChanges(key: string): ChangesById {
  const saved = readStoredJson(key, { fallback: [] });
  const result: ChangesById = new Map();
  if (!Array.isArray(saved)) return result;
  for (const pair of saved) {
    if (Array.isArray(pair) && typeof pair[0] === "string" && typeof pair[1]?.text === "string" && Number.isFinite(pair[1].time)
      && [pair[1].liked, pair[1].hidden].every(v => v === undefined || typeof v === "boolean"))
      result.set(pair[0], pair[1]);
  }
  return result;
}

export function useCommentActions(videoId: string, onAction: VideoPlayerProps["onDanmakuAction"]) {
  const key = "video-player:comment-actions:v1:" + videoId;
  const [changes, setChanges] = useState<ChangesById>(() => onAction ? new Map() : readChanges(key));
  const latest = useRef(changes);
  const [visibility, setVisibility] = useState(changes);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [undoId, setUndoId] = useState<string | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const reaction = useCallback((row: VideoComment) => {
    const liked = changes.get(row.id)?.liked ?? !!row.liked;
    const base = Number.isSafeInteger(row.likeCount) ? row.likeCount! : 0;
    return { liked, count: Math.max(Number(liked), base + Number(liked) - Number(!!row.liked)) };
  }, [changes]);

  const run = useRequest();
  async function change(comment: VideoComment, action: DanmakuAction["action"], enabled: boolean) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {
      await run("弹幕操作", () => onAction?.({ videoId, comment, action, enabled }));
      if (!mounted.current) return;
      const next = new Map(latest.current);
      const previous = next.get(comment.id);
      next.set(comment.id, { ...previous, text: comment.text, time: comment.time, [action === "like" ? "liked" : "hidden"]: enabled });
      if (!onAction) {
        try {
          const stored = readChanges(key);
          stored.set(comment.id, { ...stored.get(comment.id), text: comment.text, time: comment.time,
            [action === "like" ? "liked" : "hidden"]: enabled });
          localStorage.setItem(key, JSON.stringify(Array.from(stored)));
        } catch { /* 存储不可用时在本页内保留。 */ }
      }
      latest.current = next;
      setChanges(next);
      if (action === "hide") { setVisibility(next); setUndoId(enabled ? comment.id : null); }
    } catch {
      if (mounted.current) setError("操作未保存，请重试。");
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return { visibility, reaction, change, error, busy, undoId, dismissUndo: () => setUndoId(null) };
}
