import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import type { LandingBlock } from "../../uiComponents/ResponsiveLayout";
import { clamp } from "../../utils/clamp/clamp";
import type { Studio } from "./useStudio";
import s from "./studio.module.css";

const handles = { x: "调整宽度", y: "调整最小高度", both: "调整宽高" };
function closest(value: number, stops: number[]) {
  let distance = 6;
  let result: number | undefined;
  for (const stop of stops) {
    const delta = Math.abs(value - stop);
    if (delta <= distance) {
      result = stop;
      distance = delta;
    }
  }
  return result;
}

/** 拖动期间只改变选中元素的临时样式。松手提交一次，取消时保持原来的响应式预设。 */
export function ResizeHandles({ studio }: { studio: Studio }) {
  const cancel = useRef<() => void>(undefined);
  const hint = useRef<HTMLOutputElement>(null);
  useEffect(() => () => cancel.current?.(), []);

  function start(e: ReactPointerEvent, axis: keyof typeof handles) {
    if (!e.isPrimary || e.button !== 0 || cancel.current) return;
    const handle = e.currentTarget;
    const node = handle.closest<HTMLElement>("[data-landing-id]")!;
    const zone = node.parentElement!;
    const output = hint.current!;
    e.preventDefault();
    e.stopPropagation();
    handle.setPointerCapture(e.pointerId);
    const { pointerId, clientX, clientY } = e;
    const initial = node.getBoundingClientRect();
    const css = getComputedStyle(zone);
    const inner = zone.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const grid = zone.dataset.flow === "grid";
    const cell = grid ? parseFloat(css.gridTemplateColumns) : inner;
    const limit = Math.max(24, Math.floor(Math.min(4096, cell || inner)));
    const gap = parseFloat(css.columnGap) || 0;
    const widths = [limit, Math.floor((limit - gap) / 2), Math.floor((limit - gap * 2) / 3)];
    const heights: number[] = [];
    for (const sibling of Array.from(zone.querySelectorAll<HTMLElement>(":scope > [data-landing-id]"))) {
      if (sibling === node) continue;
      const box = sibling.getBoundingClientRect();
      widths.push(box.width, box.right - initial.left);
      heights.push(box.height, box.bottom - initial.top);
    }
    const hero = node.dataset.kind === "hero";
    const heightNode = hero ? node.querySelector<HTMLElement>(":scope > section")! : node;
    const original = { width: node.style.width, height: heightNode.style.minHeight, preset: node.dataset.width! };
    const patch: Partial<LandingBlock> = {};
    const events = new AbortController();
    const options = { signal: events.signal };
    let frame = 0;

    function draw(event: PointerEvent) {
      const dx = event.clientX - clientX, dy = event.clientY - clientY;
      const snap = studio.snap && !event.altKey;
      const dimensions: string[] = [];
      if (axis !== "y" && (dx || patch.widthPx != null)) {
        const raw = initial.width + dx;
        const aligned = snap ? closest(raw, widths) : undefined;
        patch.widthPx = clamp(Math.round(aligned ?? raw), 24, limit);
        node.dataset.width = "fixed";
        node.style.width = patch.widthPx + "px";
        output.toggleAttribute("data-x", aligned != null && Math.round(aligned) === patch.widthPx);
        dimensions.push(patch.widthPx + " px");
      }
      if (axis !== "x" && (dy || patch.minHeight != null || patch.height != null)) {
        const raw = initial.height + dy;
        const aligned = snap ? closest(raw, heights) : undefined;
        const value = clamp(Math.round(aligned ?? raw), 0, 4096);
        if (hero) patch.height = value;
        else patch.minHeight = value;
        heightNode.style.minHeight = value + "px";
        output.toggleAttribute("data-y", aligned != null && Math.round(aligned) === value);
        dimensions.push("≥ " + value + " px");
      }
      output.hidden = !dimensions.length;
      output.value = dimensions.join(" × ");
    }
    function stop() {
      cancelAnimationFrame(frame);
      events.abort();
      cancel.current = undefined;
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      node.dataset.width = original.preset;
      node.style.width = original.width;
      heightNode.style.minHeight = original.height;
      output.hidden = true;
      output.removeAttribute("data-x");
      output.removeAttribute("data-y");
    }
    cancel.current = stop;
    window.addEventListener("pointermove", event => {
      if (event.pointerId !== pointerId) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(event));
    }, options);
    window.addEventListener("pointerup", event => {
      if (event.pointerId !== pointerId) return;
      draw(event);
      stop();
      if (Object.keys(patch).length) studio.patchItem(patch);
    }, options);
    handle.addEventListener("lostpointercapture", stop, options);
    window.addEventListener("blur", stop, options);
    window.addEventListener("pointercancel", stop, options);
    window.addEventListener("keydown", event => {
      if (event.key === "Escape") { event.stopPropagation(); stop(); }
    }, { ...options, capture: true });
  }

  return <>
    {(Object.keys(handles) as (keyof typeof handles)[]).map(axis =>
      <span key={axis} className={s.handle} data-resize={axis} title={handles[axis]}
        onPointerDown={e => start(e, axis)} />)}
    <output className={s.dimensions} hidden ref={hint} />
  </>;
}
