import { useEffect, useEffectEvent, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { labels, type Source } from "./studioModel";
import type { Studio } from "./useStudio";

type Target = { area: string; index: number };
interface Drag {
  pointer: number;
  origin: HTMLElement;
  x: number;
  y: number;
  source: Source;
  active: boolean;
  highlight?: HTMLElement;
  target?: Target;
}

/** 拖动过程只移动浮标和插入线，松手后才修改一次页面配置。 */
export function useLandingDrag(studio: Studio) {
  const work = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const current = useRef<Drag | null>(null);
  const swallowUntil = useRef(0);
  const frame = useRef(0);

  function start(e: ReactPointerEvent<HTMLElement>, source: Source) {
    if (studio.preview || !e.isPrimary || e.button !== 0 || current.current) return;
    const origin = (e.target as Element).closest<HTMLElement>("[data-landing-id]") ?? e.currentTarget;
    current.current = { pointer: e.pointerId, origin, source, x: e.clientX, y: e.clientY, active: false };
  }
  const move = useEffectEvent((e: PointerEvent) => {
    const d = current.current;
    if (!d || d.pointer !== e.pointerId) return;
    const x = e.clientX, y = e.clientY;
    if (!d.active) {
      if (Math.hypot(x - d.x, y - d.y) < 5) return;
      d.active = true;
      if (e.buttons && d.origin.isConnected && !d.origin.hasPointerCapture(e.pointerId)) d.origin.setPointerCapture(e.pointerId);
      const kind = "kind" in d.source ? d.source.kind : d.origin.dataset.kind as keyof typeof labels;
      ghost.current!.textContent = labels[kind];
      ghost.current!.hidden = false;
    }
    ghost.current!.style.transform = "translate3d(" + (x + 12) + "px," + (y + 14) + "px,0)";
    const selector = "[data-landing-zone], [data-landing-container], [data-destination]";
    let hit = document.elementFromPoint(x, y)?.closest<HTMLElement>(selector);
    // 容器边缘留作同级插入，内部留给子组件。
    if (hit?.dataset.landingContainer) {
      const box = hit.getBoundingClientRect();
      const edge = Math.min(x - box.left, box.right - x, y - box.top, box.bottom - y);
      if (edge < 6 || ("id" in d.source && hit.dataset.landingContainer === d.source.id))
        hit = hit.parentElement?.closest<HTMLElement>(selector);
    }
    const area = hit?.dataset.landingZone ?? hit?.dataset.landingContainer ?? hit?.dataset.destination;
    const target = area && studio.tree.zones.get(area);
    const zone = hit?.dataset.destination && area
      ? work.current?.querySelector<HTMLElement>('[data-landing-zone="' + CSS.escape(area) + '"], [data-landing-container="' + CSS.escape(area) + '"]')
      : hit;
    if (d.highlight !== zone) d.highlight?.removeAttribute("data-over");
    d.highlight = undefined;
    d.target = undefined;
    const mark = guide.current!;
    mark.hidden = true;
    if (!hit || !area || !work.current?.contains(hit) || !zone || !target || !studio.tree.accepts(d.source, target)) return;
    d.highlight = zone;
    zone.dataset.over = "true";
    const items = Array.from(zone.querySelectorAll<HTMLElement>(":scope > [data-landing-id]"));
    d.target = { area, index: target.zone.items.length };
    if (hit !== zone || !items.length) return;
    const flow = target.zone.flow;
    // 先完成这一帧的尺寸读取，再一次性绘制插入线。
    const { node, r } = items.map(node => {
      const r = node.getBoundingClientRect();
      const distance = Math.max(0, r.left - x, x - r.right) ** 2 + Math.max(0, r.top - y, y - r.bottom) ** 2;
      return { node, r, distance };
    }).reduce((a, b) => b.distance < a.distance ? b : a);
    const vertical = flow === "stack" || (node.dataset.width === "full" && flow === "row");
    const after = vertical ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
    const index = studio.tree.layers.get(node.dataset.landingId!)!.index;
    d.target = { area, index: index + Number(after) };
    const edge = vertical ? (after ? r.bottom : r.top) : (after ? r.right : r.left);
    const aligned = studio.snap && !e.altKey && Math.abs((vertical ? y : x) - edge) <= 6;
    mark.toggleAttribute("data-snap", aligned);
    if (aligned) ghost.current!.style.transform = "translate3d(" + ((vertical ? x : edge) + 12) + "px," + ((vertical ? edge : y) + 14) + "px,0)";
    Object.assign(mark.style, {
      left: (vertical ? r.left : after ? r.right + 2 : r.left - 3) + "px",
      top: (!vertical ? r.top : after ? r.bottom + 2 : r.top - 3) + "px",
      width: vertical ? r.width + "px" : "3px", height: vertical ? "3px" : r.height + "px",
    });
    mark.hidden = false;
  });
  const finish = useEffectEvent((event?: PointerEvent) => {
    const d = current.current;
    if (!d || (event && d.pointer !== event.pointerId)) return;
    cancelAnimationFrame(frame.current);
    if (event && (d.active || Math.hypot(event.clientX - d.x, event.clientY - d.y) >= 5)) move(event);
    current.current = null;
    d.highlight?.removeAttribute("data-over");
    if (d.origin.hasPointerCapture(d.pointer)) d.origin.releasePointerCapture(d.pointer);
    if (ghost.current) ghost.current.hidden = true;
    if (guide.current) guide.current.hidden = true;
    if (!d.active) return;
    swallowUntil.current = performance.now() + 200;
    if (event && d.target) studio.place(d.source, d.target.area, d.target.index);
  });
  useEffect(() => {
    const schedule = (event: PointerEvent) => {
      if (event.pointerId !== current.current?.pointer) return;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => move(event));
    };
    const end = (event: PointerEvent) => finish(event);
    const cancel = () => finish();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") cancel(); };
    window.addEventListener("pointermove", schedule);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame.current);
      window.removeEventListener("pointermove", schedule);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return { work, ghost, guide, start, skipClick: () => performance.now() < swallowUntil.current };
}
export type LandingDrag = ReturnType<typeof useLandingDrag>;
