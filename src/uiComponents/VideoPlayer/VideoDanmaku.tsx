import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { mockBlockedWordsApi, normalizeDanmakuText } from "./blockedWords";
import type { BlockedWord, BlockedWordsApi, VideoComment } from "./types";
import styles from "./VideoDanmaku.module.css";

interface Props {
  video: HTMLVideoElement | null;
  portalTarget: HTMLElement | null;
  comments: readonly VideoComment[];
  rulesApi?: BlockedWordsApi;
  opacity: number;
  fontSize: number;
  onSend?: (comment: VideoComment) => void;
  onPictureClick: () => void;
}

interface TimedComment extends VideoComment {
  own: boolean;
}

interface MovingComment {
  node: HTMLSpanElement;
  heldAt: number | null;
  delay: number;
}

const travelSeconds = 12;

/** 跳播时直接定位到可能仍在画面内的第一条，避免遍历整集历史弹幕。 */
function firstAtOrAfter(comments: readonly TimedComment[], time: number) {
  let lo = 0;
  let hi = comments.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (comments[mid].time < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function DanmakuLayer({ video, entries, fontSize, opacity, onPictureClick }: {
  video: HTMLVideoElement;
  entries: readonly TimedComment[];
  fontSize: number;
  opacity: number;
  onPictureClick: () => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const timeline = useRef(entries);
  const syncEntries = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    timeline.current = entries;
    syncEntries.current?.();
  }, [entries]);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    let width = layer.clientWidth;
    let frame = 0;
    const active = new Map<string, MovingComment>();
    let byId = new Map<string, TimedComment>();

    function createItem(item: TimedComment, index: number) {
      const node = document.createElement("span");
      node.className = styles.item;
      node.style.top = `${index % 4 * 1.65}em`;
      node.textContent = item.text;
      const entry: MovingComment = { node, heldAt: null, delay: 0 };
      node.onpointerenter = event => {
        if (event.pointerType !== "mouse" || entry.heldAt !== null) return;
        entry.heldAt = video.currentTime;
        node.dataset.held = "";
      };
      node.onpointerleave = () => {
        if (entry.heldAt === null) return;
        entry.delay += video.currentTime - entry.heldAt;
        entry.heldAt = null;
        delete node.dataset.held;
      };
      layer!.append(node);
      active.set(item.id, entry);
    }

    function draw() {
      const now = video.currentTime;
      const rows = timeline.current;
      const start = firstAtOrAfter(rows, now - travelSeconds);
      for (let i = start; i < rows.length && rows[i].time <= now; i++) {
        const row = rows[i];
        if (now - row.time < travelSeconds && !active.has(row.id)) createItem(row, i);
      }
      for (const [id, entry] of active) {
        const row = byId.get(id);
        const elapsed = row ? (entry.heldAt ?? now) - entry.delay - row.time : -1;
        if (!row || elapsed < 0 || elapsed >= travelSeconds) {
          entry.node.remove();
          active.delete(id);
          continue;
        }
        // 自己刚发的文字直接出现在可见区，包括视频暂停时。
        const initialProgress = row.own ? 0.25 : 0;
        const progress = initialProgress + (1 - initialProgress) * elapsed / travelSeconds;
        entry.node.style.transform = `translate3d(calc(${width * (1 - progress)}px - ${progress * 100}%), 0, 0)`;
      }
    }

    function tick() {
      frame = 0;
      draw();
      // 没有在场弹幕时，交给原生 timeupdate 唤醒下一批。
      if (active.size && !video.paused && !video.ended && !video.seeking) {
        frame = requestAnimationFrame(tick);
      }
    }
    function update() {
      cancelAnimationFrame(frame);
      tick();
    }
    function reset() {
      layer!.replaceChildren();
      active.clear();
      update();
    }
    function updateEntries() {
      byId = new Map(timeline.current.map(row => [row.id, row]));
      for (const [id, entry] of active) {
        const row = byId.get(id);
        if (row && row.text !== entry.node.textContent) entry.node.textContent = row.text;
      }
      update();
    }
    syncEntries.current = updateEntries;
    updateEntries();
    const resize = new ResizeObserver(() => {
      width = layer.clientWidth;
      update();
    });
    resize.observe(layer);
    const events = ["playing", "pause", "timeupdate", "ratechange", "seeked", "ended"];
    for (const event of events) video.addEventListener(event, update);
    video.addEventListener("seeking", reset);
    video.addEventListener("emptied", reset);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      syncEntries.current = null;
      for (const event of events) video.removeEventListener(event, update);
      video.removeEventListener("seeking", reset);
      video.removeEventListener("emptied", reset);
      layer.replaceChildren();
    };
  }, [video]);

  return <div ref={layerRef} className={styles.layer} aria-hidden="true" onClick={onPictureClick}
    style={{ fontSize, opacity: opacity / 100 }} />;
}

export function VideoDanmaku({ video, comments, rulesApi = mockBlockedWordsApi, opacity,
  fontSize, onSend, onPictureClick, portalTarget }: Props) {
  const [enabled, setEnabled] = useState(true);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<VideoComment[]>([]);
  const [sendNote, setSendNote] = useState("");
  const [word, setWord] = useState("");
  const [rules, setRules] = useState<readonly BlockedWord[] | null>(null);
  const [loadedApi, setLoadedApi] = useState<BlockedWordsApi | null>(null);
  const [retry, setRetry] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ruleNote, setRuleNote] = useState("");
  const revision = useRef(0);
  const ready = loadedApi === rulesApi && rules !== null;

  useEffect(() => {
    const current = ++revision.current;
    setRules(null);
    setBusy(false);
    setLoadFailed(false);
    setRuleNote("正在读取屏蔽词…");
    async function load() {
      try {
        const rows = await rulesApi.list();
        if (current !== revision.current) return;
        setRules(rows);
        setLoadedApi(rulesApi);
        setRuleNote("含屏蔽词的弹幕只对你隐藏。");
      } catch {
        if (current !== revision.current) return;
        setLoadFailed(true);
        setRuleNote("屏蔽词读取失败，请重新读取。");
      }
    }
    void load();
    return () => { revision.current++; };
  }, [rulesApi, retry]);

  const blocked = useMemo(() => (rules ?? []).map(row => normalizeDanmakuText(row.text)).filter(Boolean), [rules]);
  const entries = useMemo(() => {
    const unique = new Map<string, TimedComment>();
    for (const row of comments) unique.set(row.id, { ...row, own: false });
    for (const row of sent) unique.set(row.id, { ...(unique.get(row.id) ?? row), own: true });
    return Array.from(unique.values()).filter(row => {
      if (!Number.isFinite(row.time) || row.time < 0 || !row.text.trim()) return false;
      const text = normalizeDanmakuText(row.text);
      return !blocked.some(term => text.includes(term));
    }).sort((left, right) => left.time - right.time);
  }, [comments, sent, blocked]);

  function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !video) return;
    const comment = { id: globalThis.crypto?.randomUUID?.() ?? `comment-${Date.now()}-${Math.random()}`, time: video.currentTime, text };
    setSent(previous => [...previous, comment]);
    setEnabled(true);
    setDraft("");
    const normalized = normalizeDanmakuText(text);
    setSendNote(blocked.some(term => normalized.includes(term)) ? "已发送，对你隐藏（命中屏蔽词）。" : "已发送弹幕。");
    onSend?.(comment);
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
        await rulesApi.remove(removing.id);
        if (current !== revision.current) return;
        setRules(previous => previous?.filter(row => row.id !== removing.id) ?? []);
        setRuleNote(`已移除「${removing.text}」。`);
      } else {
        const saved = await rulesApi.add(text);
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

  return <>
    {portalTarget && video && enabled && ready && opacity > 0 && createPortal(
      <DanmakuLayer video={video} entries={entries} fontSize={fontSize} opacity={opacity} onPictureClick={onPictureClick} />, portalTarget,
    )}
    <form className={styles.sender} onSubmit={send}>
      <button type="button" aria-label="显示弹幕" aria-pressed={enabled} onClick={() => setEnabled(value => !value)}>
        <IconGlyph name="danmaku" size={17} /> 弹幕 {enabled ? "开" : "关"}
      </button>
      <input aria-label="弹幕内容" maxLength={48} placeholder="发一条弹幕…" value={draft}
        onChange={event => { setDraft(event.target.value); setSendNote(""); }} />
      <button type="submit" disabled={!video || !draft.trim()}>发送</button>
    </form>
    <div className={styles.sendNote} role="status">{sendNote}</div>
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
