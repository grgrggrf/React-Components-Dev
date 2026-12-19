import { useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties, RefObject } from "react";
import { ArrowDownOutlined, LockOutlined, SwapOutlined, UnlockOutlined, VerticalAlignTopOutlined } from "@ant-design/icons";
import styles from "./FloatingActionButton.module.css";

const directions = ["right", "down", "left", "up"] as const;
type Direction = typeof directions[number];
export type FloatingMenuDirection = "auto" | Direction;
const directionNames = { right: "右", down: "下", left: "左", up: "上" };
const alternates: Record<Direction, Direction[]> = {
  right: ["down", "up", "left"], left: ["down", "up", "right"],
  down: ["right", "left", "up"], up: ["right", "left", "down"],
};
const folds = { right: "inset(0 100% 0 0 round 24px)", left: "inset(0 0 0 100% round 24px)",
  down: "inset(0 0 100% 0 round 24px)", up: "inset(100% 0 0 0 round 24px)" };

interface MenuProps {
  id: string; open: boolean; locked: boolean; flipped: boolean; preferred: FloatingMenuDirection; duration: number;
  anchor: RefObject<HTMLButtonElement | null>; registerLayout: (layout: (() => void) | null) => void;
  onFlip: () => void; onClose: () => void; onLock: () => void; onScroll: (bottom: boolean) => void;
}

export function FloatingMenu({ id, open, locked, flipped, preferred, duration, anchor, registerLayout,
  onFlip, onClose, onLock, onScroll }: MenuProps) {
  const menu = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLButtonElement>(null);
  const transition = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const panel = menu.current, button = anchor.current, area = panel?.parentElement, toggle = turn.current;
    if (!open || !panel || !button || !area || !toggle) return;
    function layout() {
      if (!panel || !button || !area || !toggle) return;
      const origin = area.getBoundingClientRect(), box = button.getBoundingClientRect();
      const x = box.left - origin.left, y = box.top - origin.top;
      const room = { left: x, up: y, right: origin.width - x - box.width, down: origin.height - y - box.height };
      // 四个 44px 操作项。短边可用双列排列，最窄空间以内滚动保留全部操作。
      const longest = directions.reduce((a, b) => room[a] >= room[b] ? a : b);
      const candidates = directions.filter(d => room[d] >= 208 ||
        (room[d] >= 110 && Math.min(origin.width, origin.height) >= 101));
      if (!candidates.length) candidates.push(longest);
      const auto = candidates.includes("right") && y < origin.height * .2 ? "right" : longest;
      const base = preferred !== "auto" && candidates.includes(preferred) ? preferred : auto;
      const alt = alternates[base].find(d => candidates.includes(d));
      const direction = flipped && alt ? alt : base;
      const next = flipped ? base : alt;
      toggle.dataset.axis = next === "up" || next === "down" ? "vertical" : "horizontal";
      const vertical = direction === "up" || direction === "down";
      const available = Math.max(1, room[direction] - 9);
      const compact = available < 199 && available >= 101;
      const width = Math.min(origin.width, compact ? 101 : vertical ? 52 : Math.min(199, available));
      const height = Math.min(origin.height, compact ? 101 : vertical ? Math.min(199, available) : 52);
      let left = x + (box.width - width) / 2, top = y + (box.height - height) / 2;
      if (direction === "left") left = x - width - 9;
      if (direction === "right") left = x + box.width + 9;
      if (direction === "up") top = y - height - 9;
      if (direction === "down") top = y + box.height + 9;
      Object.assign(panel.style, {
        width: width + "px", height: height + "px",
        left: Math.max(0, Math.min(origin.width - width, left)) + "px",
        top: Math.max(0, Math.min(origin.height - height, top)) + "px",
        gridTemplateColumns: "repeat(" + (compact ? 2 : vertical ? 1 : 4) + ",44px)",
      });
      panel.style.setProperty("--fold", folds[direction]);
      const previous = panel.dataset.direction;
      panel.dataset.direction = direction;
      toggle.disabled = !alt;
      toggle.title = next && alt ? "切换为向" + directionNames[next] + "展开" : "当前位置仅能向" + directionNames[direction] + "展开";
      toggle.setAttribute("aria-label", toggle.title);
      if (previous !== direction && !button.dataset.dragging && duration > 0 &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        transition.current?.cancel();
        transition.current = panel.animate([{ clipPath: folds[direction] }, { clipPath: "inset(0 round 24px)" }],
          { duration, easing: "ease-out" });
      }
    }
    layout();
    registerLayout(layout);
    const observer = new ResizeObserver(layout);
    observer.observe(area); observer.observe(button);
    return () => { registerLayout(null); observer.disconnect(); transition.current?.cancel(); };
  }, [open, anchor, registerLayout, preferred, flipped, duration]);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && !anchor.current?.contains(event.target)) onClose();
    }
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") { onClose(); anchor.current?.focus({ preventScroll: true }); }
    }
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, anchor, onClose]);

  function select(action: () => void) { action(); onClose(); anchor.current?.focus({ preventScroll: true }); }
  return <div id={id} ref={menu} className={styles.menu} data-open={open} inert={!open} role="group"
    aria-label="快捷操作" style={{ "--duration": duration + "ms" } as CSSProperties}>
    <button ref={turn} type="button" onClick={onFlip} aria-label="切换菜单方向"><SwapOutlined /></button>
    <button type="button" title="回到顶部" aria-label="回到顶部" onClick={() => select(() => onScroll(false))}><VerticalAlignTopOutlined /></button>
    <button type="button" title="跳到最新" aria-label="跳到最新" onClick={() => select(() => onScroll(true))}><ArrowDownOutlined /></button>
    <button type="button" title={locked ? "解锁位置" : "锁定位置"} aria-label={locked ? "解锁位置" : "锁定位置"}
      onClick={() => select(onLock)}>{locked ? <UnlockOutlined /> : <LockOutlined />}</button>
  </div>;
}
