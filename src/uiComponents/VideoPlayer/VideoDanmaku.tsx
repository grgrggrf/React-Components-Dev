import { useRequest } from "../../shared/network/context";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { mockBlockedWordsApi, normalizeDanmakuText } from "./blockedWords";
import { DanmakuLayer, type TimedComment } from "./DanmakuLayer";
import { DanmakuAreaPicker } from "./DanmakuAreaPicker";
import { RepeatDanmaku } from "./RepeatDanmaku";
import { useCommentActions } from "./useCommentActions";
import type { BlockedWord, BlockedWordsApi, DanmakuArea, VideoComment, VideoPlayerProps } from "./types";
import styles from "./VideoDanmaku.module.css";

interface Props {
  videoId: string;
  fullscreen: boolean;
  area: DanmakuArea;
  onAreaChange: (area: DanmakuArea) => void;
  allowLikes: boolean;
  allowBlocking: boolean;
  showRepeatDanmaku: boolean;
  repeatWindow: number;
  repeatThreshold: number;
  onAction: VideoPlayerProps["onDanmakuAction"];
  video: HTMLVideoElement | null;
  portalTarget: HTMLElement | null;
  comments: readonly VideoComment[];
  rulesApi?: BlockedWordsApi;
  opacity: number;
  fontSize: number;
  onSend?: VideoPlayerProps["onSend"];
  onPictureClick: () => void;
}


export function VideoDanmaku({ video, comments, rulesApi = mockBlockedWordsApi, opacity, showRepeatDanmaku, repeatWindow, repeatThreshold,
  fontSize, onSend, onPictureClick, portalTarget, videoId, fullscreen, onAction, area, onAreaChange, allowLikes, allowBlocking }: Props) {
  const run = useRequest();
  const pendingComment = useRef<VideoComment | null>(null);
  const actions = useCommentActions(videoId, onAction);
  const [enabled, setEnabled] = useState(true);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<VideoComment[]>([]);
  const [sending, setSending] = useState(false);
  const [sendNote, setSendNote] = useState("");
  const [word, setWord] = useState("");
  const [rules, setRules] = useState<readonly BlockedWord[] | null>(null);
  const [loadedApi, setLoadedApi] = useState<BlockedWordsApi | null>(null);
  const [retry, setRetry] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ruleNote, setRuleNote] = useState("正在读取屏蔽词…");
  const revision = useRef(0);
  const ready = loadedApi === rulesApi && rules !== null;

  const [previous, setPrevious] = useState({ rulesApi, retry });
  if (previous.rulesApi !== rulesApi || previous.retry !== retry) {
    setPrevious({ rulesApi, retry });
    setRules(null);
    setBusy(false);
    setLoadFailed(false);
    setRuleNote("正在读取屏蔽词…");
  }
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const rows = await run("读取屏蔽词", () => rulesApi.list(), { read:true, signal:controller.signal });
        if (controller.signal.aborted) return;
        setRules(rows);
        setLoadedApi(rulesApi);
        setRuleNote("含屏蔽词的弹幕只对你隐藏。");
      } catch {
        if (controller.signal.aborted) return;
        setLoadFailed(true);
        setRuleNote("屏蔽词读取失败，请重新读取。");
      }
    }
    void load();
    return () => { controller.abort(); revision.current++; };
  }, [rulesApi, retry, run]);

  const blocked = useMemo(() => (rules ?? []).map(row => normalizeDanmakuText(row.text)).filter(Boolean), [rules]);
  const all = useMemo(() => {
    const unique = new Map<string, TimedComment>();
    for (const row of comments) unique.set(row.id, { ...row, own: false });
    for (const row of sent) unique.set(row.id, { ...(unique.get(row.id) ?? row), own: true });
    return unique;
  }, [comments, sent]);
  const hidden = useMemo(() => {
    const result = new Map<string, VideoComment>();
    for (const row of all.values()) if (row.hidden) result.set(row.id, row);
    for (const [id, value] of actions.visibility) {
      if (value.hidden === true) result.set(id, all.get(id) ?? { id, text: value.text, time: value.time });
      if (value.hidden === false) result.delete(id);
    }
    return result;
  }, [all, actions.visibility]);
  const undo = actions.undoId ? hidden.get(actions.undoId) : undefined;
  const entries = useMemo(() => {
    return Array.from(all.values()).filter(row => {
      if (hidden.has(row.id)) return false;
      if (!Number.isFinite(row.time) || row.time < 0 || !row.text.trim()) return false;
      const text = normalizeDanmakuText(row.text);
      return !blocked.some(term => text.includes(term));
    }).sort((left, right) => left.time - right.time);
  }, [all, hidden, blocked]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !video || sending) return;
    const comment = pendingComment.current ?? { id: globalThis.crypto?.randomUUID?.() ?? `comment-${Date.now()}-${Math.random()}`, time: video.currentTime, text };
    pendingComment.current = comment;
    setSending(true);
    setSendNote("");
    try {
      const saved = await run("发送弹幕", s => onSend?.(comment, videoId, s));
      pendingComment.current = null;
      const row = saved || comment;
      const normalized = normalizeDanmakuText(row.text);
      setSent(previous => [...previous, row]);
      setEnabled(true);
      setDraft("");
      setSendNote(blocked.some(term => normalized.includes(term)) ? "已发送，对你隐藏（命中屏蔽词）。" : "已发送弹幕。");
    } catch {
      setSendNote("弹幕发送失败，请重试。");
    } finally {
      setSending(false);
    }
  }

  async function changeRule(removing?: BlockedWord) {
    if (!ready || busy) return;
    const current = revision.current;
    const text = word.trim();
    if (!removing && (!text || blocked.includes(normalizeDanmakuText(text)))) {
      setRuleNote(text ? "这个词已在屏蔽列表中。" : "请输入屏蔽词。");
      return;
    }
    setBusy(true);
    try {
      if (removing) {
        await run("保存屏蔽词", () => rulesApi.remove(removing.id));
        if (current !== revision.current) return;
        setRules(previous => previous?.filter(row => row.id !== removing.id) ?? []);
        setRuleNote(`已移除「${removing.text}」。`);
      } else {
        const saved = await run("保存屏蔽词", () => rulesApi.add(text));
        if (current !== revision.current) return;
        setRules(previous => [...(previous ?? []).filter(row => row.id !== saved.id), saved]);
        setWord("");
        setRuleNote(`已屏蔽「${saved.text}」。`);
      }
    } catch {
      if (current === revision.current) setRuleNote("保存失败，请重试。");
    } finally {
      if (current === revision.current) setBusy(false);
    }
  }

  const undoNotice = undo && <div className={fullscreen ? styles.fullscreenUndo : styles.undo} role="status">这条弹幕已对你隐藏。
    <button type="button" disabled={actions.busy} onClick={() => void actions.change(undo, "hide", false)}>撤销</button>
    {fullscreen && <button type="button" aria-label="关闭屏蔽提示" onClick={actions.dismissUndo}>×</button>}
    {fullscreen && actions.error && <small>{actions.error}</small>}
  </div>;
  return <>
    {portalTarget && video && enabled && ready && opacity > 0 && createPortal(
      <><DanmakuLayer video={video} entries={entries} fontSize={fontSize} opacity={opacity} onPictureClick={onPictureClick}
        area={area} allowLikes={allowLikes} allowBlocking={allowBlocking} busy={actions.busy}
        reaction={actions.reaction} onAction={actions.change} actionError={actions.error} />
        {showRepeatDanmaku && <RepeatDanmaku video={video} entries={entries} windowSeconds={repeatWindow}
          threshold={repeatThreshold} opacity={opacity} fontSize={fontSize} />}
      </>, portalTarget,
    )}
    <form className={styles.sender} onSubmit={send}>
      <button type="button" aria-label="显示弹幕" aria-pressed={enabled} onClick={() => setEnabled(value => !value)}>
        <MediaIcon name="danmaku" size={17} /> 弹幕 {enabled ? "开" : "关"}
      </button>
      <input aria-label="弹幕内容" readOnly={sending} maxLength={48} placeholder="发一条弹幕…" value={draft}
        onChange={event => { pendingComment.current = null; setDraft(event.target.value); setSendNote(""); }} />
      <button type="submit" disabled={sending || !video || !draft.trim()}>{sending ? "发送中" : "发送"}</button>
    </form>
    <div className={styles.sendNote} role="status">{sendNote}</div>
    <DanmakuAreaPicker area={area} onChange={onAreaChange}/>
    {allowBlocking && <>
      {fullscreen && portalTarget ? createPortal(undoNotice, portalTarget) : undoNotice}
      <details className={styles.rules}><summary>已屏蔽的弹幕 <span>{hidden.size} 条</span></summary>
        {hidden.size === 0 && <p>还没有屏蔽单条弹幕。</p>}
        {Array.from(hidden.values(), row => <div className={styles.hiddenRow} key={row.id}>
          <span>{row.text}</span><button type="button" disabled={actions.busy} onClick={() => void actions.change(row, "hide", false)}>恢复</button>
        </div>)}
      </details>
    </>}
    {actions.error && <div role="alert" className={styles.sendNote}>{actions.error}</div>}
    <details className={styles.rules}>
      <summary>弹幕屏蔽 <span>{ready ? `${rules.length} 个词` : loadFailed ? "读取失败" : "读取中…"}</span></summary>
      <form onSubmit={event => { event.preventDefault(); void changeRule(); }}>
        <input aria-label="屏蔽词" placeholder="输入要屏蔽的词，例如「恶心」" maxLength={48}
          disabled={!ready || busy} value={word} onChange={event => setWord(event.target.value)} />
        <button type="submit" disabled={!ready || busy}>添加</button>
      </form>
      {ready && (rules.length > 0
        ? <div className={styles.words} role="group" aria-label="我的屏蔽词">
          {rules.map(row => <button key={row.id} type="button" disabled={busy}
            aria-label={`删除屏蔽词「${row.text}」`} onClick={() => void changeRule(row)}>
            {row.text} <span aria-hidden="true">×</span>
          </button>)}
        </div>
        : <p>还没有屏蔽词。</p>)}
      <small role="status">{ruleNote}</small>
      {loadFailed && <button type="button" onClick={() => setRetry(value => value + 1)}>重新读取</button>}
    </details>
  </>;
}
