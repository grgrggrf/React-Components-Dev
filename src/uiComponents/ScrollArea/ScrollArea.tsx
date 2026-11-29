import { useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import styles from "./ScrollArea.module.css";

export interface ScrollAreaProps {
  children: ReactNode;
  label?: string;
  heading?: ReactNode;
  height?: CSSProperties["height"];
  axis?: "vertical" | "horizontal";
  policy?: "always" | "hover" | "scroll";
  showToggle?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  variant?: "icon" | "bar";
  shape?: "pill" | "rounded" | "square";
  thickness?: number;
  minThumbLength?: number;
  thumbColor?: string;
  trackColor?: string;
  icon?: CommonIconName;
  iconSize?: number;
  pressedColor?: string;
  pressedShape?: "circle" | "rounded" | "diamond";
  pressedIcon?: CommonIconName;
  onPressedChange?: (pressed: boolean) => void;
  onProgressChange?: (percent: number) => void;
}

export function ScrollArea({ children, label = "滚动内容", heading, height = 248, axis = "vertical", policy = "always",
  showToggle = true, defaultVisible = true, variant = "icon", shape = "pill", thickness = 8, minThumbLength = 36,
  thumbColor = "#428a85", trackColor = "var(--app-divider, #dce8e7)", icon = "star", iconSize = 24,
  pressedColor, pressedShape, pressedIcon, onProgressChange, onPressedChange, onVisibleChange }: ScrollAreaProps) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null), viewport = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null), thumb = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(defaultVisible);
  const [pressed, setPressed] = useState(false);
  const notifyPress = useEffectEvent((value: boolean) => { setPressed(value); onPressedChange?.(value); });
  const notifyProgress = useEffectEvent((value: number) => onProgressChange?.(value));
  const enabled = !showToggle || visible;
  const horizontal = axis === "horizontal";

  useLayoutEffect(() => {
    const panel = frame.current!, view = viewport.current!, rail = track.current!, handle = thumb.current!;
    let drag: { id: number; offset: number; onIcon: boolean } | undefined;
    let timer: number | undefined;
    let previousPercent = -1;
    function measure() {
      const total = horizontal ? view.scrollWidth : view.scrollHeight;
      const available = horizontal ? view.clientWidth : view.clientHeight;
      const length = horizontal ? rail.clientWidth : rail.clientHeight;
      const range = Math.max(0, total - available);
      const size = Math.min(length, variant === "icon" ? 44 : Math.max(minThumbLength, length * available / Math.max(total, 1)));
      const position = horizontal ? view.scrollLeft : view.scrollTop;
      return { range, size, travel: length - size, fraction: range ? Math.min(1, Math.max(0, position / range)) : 0 };
    }
    function sync() {
      const { size, fraction, range, travel } = measure();
      panel.dataset.overflow = String(range > 0);
      handle.style.setProperty("--length", size + "px");
      handle.style.transform = `translate${horizontal ? "X" : "Y"}(${fraction * travel}px)`;
      const percent = Math.round(fraction * 100);
      if (percent !== previousPercent) { previousPercent = percent; notifyProgress(percent); }
    }
    function scrolling() {
      sync();
      if (policy === "always") return;
      panel.dataset.scrolling = "true";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { delete panel.dataset.scrolling; }, 850);
    }
    function coordinate(e: PointerEvent) {
      const rect = rail.getBoundingClientRect();
      return horizontal ? e.clientX - rect.left : e.clientY - rect.top;
    }
    // 轨道覆盖在视口旁边，滚轮停在它上面时也要推动同一份内容。
    function wheel(e: WheelEvent) {
      if (e.ctrlKey) return;
      const delta = horizontal ? e.deltaX || e.deltaY : e.deltaY;
      if (!delta) return;
      const page = horizontal ? view.clientWidth : view.clientHeight;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? page : 1;
      e.preventDefault();
      if (horizontal) view.scrollLeft += delta * unit; else view.scrollTop += delta * unit;
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const { travel, range } = measure();
      if (travel <= 0) return;
      const target = Math.max(0, Math.min(1, (coordinate(e) - drag.offset) / travel)) * range;
      if (horizontal) view.scrollLeft = target; else view.scrollTop = target;
      sync();
    }
    function start(e: PointerEvent) {
      if (drag || e.button !== 0 || !enabled) return;
      e.preventDefault();
      const { travel, size, fraction } = measure();
      const hit = handle.contains(e.target as Node);
      drag = { id: e.pointerId, offset: hit ? coordinate(e) - fraction * travel : size / 2, onIcon: hit && variant === "icon" };
      rail.setPointerCapture(e.pointerId);
      panel.dataset.dragging = "true";
      if (drag.onIcon) notifyPress(true);
      if (!hit) move(e);
    }
    function end(e?: PointerEvent) {
      if (!drag || (e && drag.id !== e.pointerId)) return;
      const { id: pointerId, onIcon } = drag;
      drag = undefined;
      delete panel.dataset.dragging;
      if (rail.hasPointerCapture(pointerId)) rail.releasePointerCapture(pointerId);
      if (onIcon) notifyPress(false);
    }
    const blur = () => end();
    const observer = new ResizeObserver(sync);
    observer.observe(view); observer.observe(content.current!); observer.observe(rail);
    view.addEventListener("scroll", scrolling, { passive: true });
    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("pointerdown", start); rail.addEventListener("pointermove", move);
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const) rail.addEventListener(event, end);
    window.addEventListener("blur", blur);
    sync();
    return () => {
      end(); observer.disconnect(); window.clearTimeout(timer); delete panel.dataset.scrolling;
      view.removeEventListener("scroll", scrolling); window.removeEventListener("blur", blur);
      rail.removeEventListener("wheel", wheel);
      rail.removeEventListener("pointerdown", start); rail.removeEventListener("pointermove", move);
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const) rail.removeEventListener(event, end);
    };
  }, [horizontal, variant, minThumbLength, enabled, policy]);

  const css = {
    "--thickness": Math.max(4, Math.min(20, thickness)) + "px",
    "--thumb": pressed && pressedColor ? pressedColor : thumbColor, "--track": trackColor,
    "--radius": { pill: "999px", rounded: "3px", square: "0" }[shape],
  } as CSSProperties;
  return <div className={styles.root} style={css}>
    {(heading || showToggle) && <div className={styles.header}>{heading}
      {showToggle && <button type="button" aria-controls={id} onClick={() => {
        setVisible(!visible); onVisibleChange?.(!visible);
      }}>{visible ? "隐藏滚动条" : "显示滚动条"}</button>}
    </div>}
    <div ref={frame} className={styles.frame} data-axis={axis} data-kind={variant} data-policy={policy} data-enabled={enabled}>
      <div id={id} ref={viewport} className={styles.viewport} style={{ height }} tabIndex={0} role="region" aria-label={label}>
        <div ref={content} className={styles.content}>{children}</div>
      </div>
      <div ref={track} className={styles.rail} aria-hidden="true"><div ref={thumb} className={styles.thumb}>
        {variant === "icon" && <span className={styles.glyph} data-plate={pressed ? pressedShape : undefined}>
          <IconGlyph name={pressed && pressedIcon ? pressedIcon : icon} size={Math.max(14, Math.min(32, iconSize))} />
        </span>}
      </div></div>
    </div>
  </div>;
}
