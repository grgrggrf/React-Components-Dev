import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { getDanmakuTracks } from "./DanmakuAreaPicker";
import type { DanmakuArea, VideoComment } from "./types";
import styles from "./VideoDanmaku.module.css";

export interface TimedComment extends VideoComment { own: boolean }
interface Moving {
  node: HTMLButtonElement;
  index: number;
  held: number | null;
  delay: number;
}
interface Props {
  video: HTMLVideoElement;
  entries: readonly TimedComment[];
  fontSize: number;
  opacity: number;
  area: DanmakuArea;
  allowLikes: boolean;
  allowBlocking: boolean;
  busy: boolean;
  actionError: string;
  reaction: (row: VideoComment) => { liked: boolean; count: number };
  onAction: (comment: VideoComment, action: "like" | "hide", enabled: boolean) => void;
  onPictureClick: () => void;
}

const travel = 12;
function firstAtOrAfter(rows: readonly TimedComment[], time: number) {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (rows[mid].time < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function DanmakuLayer(p: Props) {
  const { video, entries, area, fontSize } = p;
  const layerRef = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const timeline = useRef(entries);
  const sync = useRef<() => void>(undefined);
  const geometry = useRef({ area, fontSize });
  const reflow = useRef<() => void>(undefined);
  const likes = useRef({ enabled: p.allowLikes, read: p.reaction });
  const syncLikes = useRef<() => void>(undefined);
  const release = useRef<() => void>(undefined);
  const leave = useRef<() => void>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const interactive = p.allowLikes || p.allowBlocking;
  const selected = anchor ? entries.find(row => row.id === anchor.dataset.id) : undefined;
  const reaction = selected ? p.reaction(selected) : undefined;

  useLayoutEffect(() => {
    likes.current = { enabled: p.allowLikes, read: p.reaction };
    syncLikes.current?.();
  }, [p.allowLikes, p.reaction]);
  useLayoutEffect(() => {
    timeline.current = entries;
    sync.current?.();
  }, [entries]);
  useLayoutEffect(() => {
    geometry.current = { area, fontSize };
    reflow.current?.();
  }, [area, fontSize]);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const active = new Map<string, Moving>();
    let byId = new Map<string, TimedComment>();
    let held: Moving | undefined;
    let width = layer.clientWidth, frame = 0;
    let tracks = [0];

    function close() {
      clearTimeout(timer.current);
      if (!held) return;
      held.delay += video.currentTime - (held.held ?? video.currentTime);
      held.held = null;
      delete held.node.dataset.held;
      held.node.setAttribute("aria-expanded", "false");
      held = undefined;
      setAnchor(null);
    }
    function open(item: Moving) {
      clearTimeout(timer.current);
      if (held === item) return;
      close();
      held = item;
      item.held = video.currentTime;
      item.node.dataset.held = "";
      item.node.setAttribute("aria-expanded", "true");
      setAnchor(item.node);
    }
    function closeSoon() {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!menu.current?.querySelector(":focus-visible")) close();
      }, 220);
    }
    release.current = close;
    leave.current = closeSoon;
    function markLike(node: HTMLElement, row: TimedComment) {
      node.toggleAttribute("data-liked", likes.current.enabled && likes.current.read(row).liked);
    }
    function create(row: TimedComment, index: number) {
      const node = document.createElement("button");
      node.type = "button";
      node.className = styles.item;
      node.textContent = row.text;
      markLike(node, row);
      node.dataset.id = row.id;
      const item: Moving = { node, index, held: null, delay: 0 };
      node.style.top = tracks[index % tracks.length] + "px";
      if (interactive) {
        node.setAttribute("aria-expanded", "false");
        node.onpointerenter = e => { if (e.pointerType === "mouse") open(item); };
        node.onpointerleave = e => { if (e.pointerType === "mouse") closeSoon(); };
        node.onfocus = () => open(item);
        node.onclick = () => open(item);
        node.onkeydown = e => {
          if (e.key === "Escape") close();
          else if (["ArrowDown", "Enter", " "].includes(e.key)) {
            e.preventDefault(); open(item);
            menu.current?.querySelector("button")?.focus();
          }
        };
      } else {
        node.tabIndex = -1;
        // 点击沿用画面播放操作，鼠标悬停仍可暂停单条。
        node.onpointerenter = e => { if (e.pointerType === "mouse") item.held = video.currentTime; };
        node.onpointerleave = () => {
          if (item.held !== null) item.delay += video.currentTime - item.held;
          item.held = null;
        };
      }
      layer!.append(node);
      active.set(row.id, item);
    }
    function draw() {
      const now = video.currentTime, rows = timeline.current;
      for (let i = firstAtOrAfter(rows, now - travel); i < rows.length && rows[i].time <= now; i++) {
        if (now - rows[i].time < travel && !active.has(rows[i].id)) create(rows[i], i);
      }
      for (const [id, item] of active) {
        const row = byId.get(id);
        const elapsed = (item.held ?? now) - item.delay - (row?.time ?? 0);
        if (!row || elapsed < 0 || elapsed >= travel) {
          if (held === item) close();
          item.node.remove(); active.delete(id);
          continue;
        }
        const initial = row.own ? 0.25 : 0;
        const progress = initial + (1 - initial) * elapsed / travel;
        item.node.style.transform = `translate3d(calc(${width * (1 - progress)}px - ${progress * 100}%), 0, 0)`;
      }
    }
    function tick() {
      draw();
      if (active.size && !video.paused && !video.ended && !video.seeking) frame = requestAnimationFrame(tick);
    }
    function update() { cancelAnimationFrame(frame); tick(); }
    function reset() { close(); layer!.replaceChildren(); active.clear(); update(); }
    function applyEntries() {
      byId = new Map(timeline.current.map(row => [row.id, row]));
      for (const [id, item] of active) {
        const row = byId.get(id);
        if (row) {
          if (row.text !== item.node.textContent) item.node.textContent = row.text;
          markLike(item.node, row);
        }
      }
      update();
    }
    sync.current = applyEntries;
    syncLikes.current = () => {
      for (const [id, item] of active) {
        const row = byId.get(id);
        if (row) markLike(item.node, row);
      }
    };
    function layout() {
      if (!layer) return;
      width = layer.clientWidth;
      const { area, fontSize } = geometry.current;
      tracks = getDanmakuTracks(area, layer.clientHeight, Math.ceil(fontSize * 1.45) + 4);
      for (const item of active.values()) item.node.style.top = tracks[item.index % tracks.length] + "px";
      close(); update();
    }
    reflow.current = layout;
    applyEntries();
    layout();
    const resize = new ResizeObserver(layout);
    resize.observe(layer);
    function outside(e: Event) {
      const el = e.target as Node;
      if (held && !held.node.contains(el) && !menu.current?.contains(el)) close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    const events = ["playing","pause","timeupdate","ratechange","seeked","ended"];
    for (const name of events) video.addEventListener(name, update);
    video.addEventListener("seeking", reset); video.addEventListener("emptied", reset);
    return () => {
      close(); clearTimeout(timer.current); cancelAnimationFrame(frame); resize.disconnect();
      document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside);
      for (const name of events) video.removeEventListener(name, update);
      video.removeEventListener("seeking", reset); video.removeEventListener("emptied", reset);
      layer.replaceChildren(); sync.current = undefined; reflow.current = undefined; syncLikes.current = undefined;
    };
  }, [video, interactive]);

  useLayoutEffect(() => {
    const popup = menu.current, layer = layerRef.current;
    if (!popup || !anchor || !layer) return;
    const r = anchor.getBoundingClientRect(), b = layer.getBoundingClientRect();
    const turned = getComputedStyle(layer).getPropertyValue("--vp-turned").trim() === "1";
    const left = turned ? r.top - b.top : r.left - b.left;
    const top = turned ? b.right - r.right : r.top - b.top;
    const x = Math.max(0, Math.min(left, layer.clientWidth - popup.offsetWidth));
    const below = top + anchor.offsetHeight + 3;
    const y = below + popup.offsetHeight <= layer.clientHeight ? below : Math.max(0, top - popup.offsetHeight - 3);
    popup.style.left = x + "px"; popup.style.top = y + "px";
  }, [anchor, selected, reaction?.count, p.busy, p.actionError, p.allowLikes, p.allowBlocking]);

  return <div className={styles.safe}>
    <div ref={layerRef} className={styles.layer} role="group" aria-label="画面弹幕"
      onClick={interactive ? undefined : p.onPictureClick} style={{ fontSize, opacity: p.opacity / 100 } as CSSProperties}/>
    {selected && <div ref={menu} className={styles.actions} role="group" aria-label={"弹幕操作：" + selected.text}
      onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={e => { if (e.pointerType === "mouse") leave.current?.(); }}
      onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); anchor?.focus(); release.current?.(); } }}>
      {p.allowLikes && reaction && <button type="button" aria-pressed={reaction.liked} disabled={p.busy}
        onClick={() => p.onAction(selected, "like", !reaction.liked)}><MediaIcon name="thumbs-up" size={15}/>{reaction.liked ? "已赞" : "点赞"} {reaction.count}</button>}
      {p.allowBlocking && <button type="button" disabled={p.busy}
        onClick={() => p.onAction(selected, "hide", true)}><MediaIcon name="eye-off" size={15}/>屏蔽这条</button>}
      {p.actionError && <small role="alert">{p.actionError}</small>}
    </div>}
  </div>;
}

