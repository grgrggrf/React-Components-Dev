import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./FloatingActionButton.module.css";
import { FloatingIcon, type FloatingIconName, type FloatingIconStyle } from "./FloatingIcon";
import { FloatingMenu, type FloatingMenuDirection } from "./FloatingMenu";
import { CloseOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";

export interface FloatingPosition {
  /** 在可移动范围内的比例，0 为左 / 上，1 为右 / 下。 */
  x: number;
  y: number;
}

export interface FloatingActionButtonProps {
  label?: string;
  icon?: ReactNode;
  iconName?: FloatingIconName;
  iconStyle?: FloatingIconStyle;
  secondaryColor?: string;
  appearance?: "default" | "primary" | "custom";
  mode?: "lock" | "menu" | "backTop";
  menuDirection?: FloatingMenuDirection;
  menuDuration?: number;
  defaultMenuFlipped?: boolean;
  menuFlipped?: boolean;
  onMenuFlip?: (flipped: boolean) => void;
  scrollTarget?: () => HTMLElement | Window | null;
  badgeCount?: number;
  badgeColor?: string;
  content?: "icon" | "text" | "both";
  shape?: "circle" | "rounded" | "pill";
  size?: number;
  backgroundColor?: string;
  color?: string;
  scope?: "viewport" | "container";
  inset?: number;
  zIndex?: number;
  snapToEdge?: boolean;
  defaultPosition?: FloatingPosition;
  defaultLocked?: boolean;
  locked?: boolean;
  onPositionChange?: (position: FloatingPosition) => void;
  onLockChange?: (locked: boolean) => void;
  /** 传入后由调用方接管轻点，拖动结束不会触发。 */
  onClick?: () => void;
  /** 显示独立关闭徽记，是否继续渲染由调用方决定。 */
  onClose?: () => void;
  tooltip?: string;
}

function fraction(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1;
}

function moveControl(area: HTMLDivElement | null, position: FloatingPosition) {
  area?.style.setProperty("--fab-x", position.x * 100 + "%");
  area?.style.setProperty("--fab-y", position.y * 100 + "%");
}

function badgeInk(color: string) {
  const match = /^#([a-f\d]{6})$/i.exec(color);
  if (!match) return "#fff";
  const [r, g, b] = match[1].match(/../g)!.map(pair => {
    const v = parseInt(pair, 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b > .179 ? "#000" : "#fff";
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  origin: FloatingPosition;
  width: number;
  height: number;
  threshold: number;
  moved: boolean;
}

export function FloatingActionButton({
  label = "悬浮按钮", icon, content = "icon", shape = "circle", size = 52,
  appearance = "default", iconName, iconStyle, secondaryColor, mode: builtInMode = "lock",
  menuDirection = "auto", menuDuration = 180, defaultMenuFlipped = false, menuFlipped, onMenuFlip,
  scrollTarget, badgeCount, badgeColor = "#d93657",
  color = appearance === "primary" ? "#fff" : "var(--app-text, #20324b)",
  backgroundColor = appearance === "primary" ? "var(--app-primary, #1677ff)" : "var(--app-surface, #fff)",
  scope = "viewport", inset = 10, zIndex = 100, snapToEdge = false,
  defaultPosition = { x: 1, y: 1 }, defaultLocked = false, locked: controlledLock, onPositionChange, onLockChange,
  onClick, onClose, tooltip,
}: FloatingActionButtonProps) {
  const mode = onClick ? "custom" : builtInMode;
  const [innerLocked, setLocked] = useState(defaultLocked);
  const locked = controlledLock ?? innerLocked;
  const [position, setPosition] = useState(() => ({ x: fraction(defaultPosition.x), y: fraction(defaultPosition.y) }));
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [innerFlipped, setInnerFlipped] = useState(defaultMenuFlipped);
  const flipped = menuFlipped ?? innerFlipped;
  const reposition = useRef<(() => void) | null>(null);
  const registerLayout = useCallback((layout: (() => void) | null) => { reposition.current = layout; }, []);
  const close = useCallback(() => setOpen(false), []);
  useLayoutEffect(() => { reposition.current?.(); }, [position]);

  function toggleLock() {
    setLocked(!locked);
    onLockChange?.(!locked);
  }
  function scroll(bottom: boolean) {
    const target = scrollTarget ? scrollTarget() : window;
    if (!target) return;
    const height = "document" in target ? target.document.documentElement.scrollHeight : target.scrollHeight;
    target.scrollTo({ top: bottom ? height : 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  useLayoutEffect(() => {
    const button = buttonRef.current;
    const area = areaRef.current;
    return () => {
      const drag = gesture.current;
      if (!drag || !button) return;
      gesture.current = null;
      delete button.dataset.dragging;
      moveControl(area, drag.origin);
      if (button.hasPointerCapture(drag.id)) button.releasePointerCapture(drag.id);
    };
  }, [scope]);

  // 离开菜单模式时重置展开状态，切回菜单时从收起状态开始。
  if (mode !== "menu" && open) setOpen(false);

  function commit(next: FloatingPosition) {
    setPosition(next);
    onPositionChange?.(next);
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    const button = event.currentTarget;
    const area = areaRef.current;
    if (!area) return;
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
      origin: position, width: area.clientWidth - button.offsetWidth, height: area.clientHeight - button.offsetHeight,
      threshold: event.pointerType === "touch" ? 4 : 2, moved: false };
    button.setPointerCapture(event.pointerId);
  }

  // 拖动中只改按钮位置，参数面板与复制代码在松手时才更新。
  function track(event: PointerEvent<HTMLButtonElement>, drag: Gesture) {
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < drag.threshold) return;
    drag.moved = true;
    if (locked) return;
    const next = {
      x: drag.width > 0 ? fraction(drag.origin.x + dx / drag.width) : drag.origin.x,
      y: drag.height > 0 ? fraction(drag.origin.y + dy / drag.height) : drag.origin.y,
    };
    const button = event.currentTarget;
    button.dataset.dragging = "true";
    moveControl(areaRef.current, next);
    reposition.current?.();
    return next;
  }

  function finish(event: PointerEvent<HTMLButtonElement>, cancel = false) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const button = event.currentTarget;
    const next = cancel ? undefined : track(event, drag);
    gesture.current = null;
    suppressClick.current = cancel || drag.moved;
    delete button.dataset.dragging;
    if (next) {
      if (snapToEdge) next.x = next.x < 0.5 ? 0 : 1;
      commit(next);
    }
    // React 可能跳过同值样式，因此取消或吸边时也需显式同步。
    moveControl(areaRef.current, next ?? position);
    reposition.current?.();
  }

  function nudge(event: KeyboardEvent<HTMLButtonElement>) {
    const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = directions[event.key];
    if (locked || gesture.current || !delta) return;
    event.preventDefault();
    const button = event.currentTarget;
    const area = areaRef.current;
    if (!area) return;
    commit({
      x: fraction(position.x + delta[0] * 4 / Math.max(1, area.clientWidth - button.offsetWidth)),
      y: fraction(position.y + delta[1] * 4 / Math.max(1, area.clientHeight - button.offsetHeight)),
    });
  }

  const count = Number.isFinite(badgeCount) ? Math.max(0, Math.floor(badgeCount!)) : undefined;
  const accessibleAction = mode === "custom" ? undefined : mode === "menu" ? "快捷菜单" : mode === "backTop" ? "回到顶部" : "锁定位置";
  const builtInIcon = iconName ?? (mode === "backTop" ? "top" : mode === "menu" ? "message" : undefined);
  const trigger = <button ref={buttonRef} type="button" className={styles.button} data-shape={shape} data-content={content}
        aria-label={[label, accessibleAction, count !== undefined && "徽标 " + count].filter(Boolean).join("，")}
        aria-pressed={mode === "lock" ? locked : undefined} aria-controls={mode === "menu" ? menuId : undefined}
        aria-expanded={mode === "menu" ? open : undefined}
        style={{ backgroundColor, color }}
        onPointerDown={start} onPointerMove={event => {
          const drag = gesture.current;
          if (drag?.id === event.pointerId) track(event, drag);
        }} onPointerUp={event => finish(event)} onPointerCancel={event => finish(event, true)}
        onLostPointerCapture={event => finish(event, true)} onContextMenu={event => event.preventDefault()}
        onKeyDown={nudge} onClick={event => {
          if (event.detail !== 0 && suppressClick.current) return;
          if (onClick) onClick();
          else if (mode === "menu") setOpen(value => !value);
          else if (mode === "backTop") scroll(false);
          else toggleLock();
        }}>
        {content !== "text" && <span aria-hidden="true" className={styles.icon}>{icon ?? (builtInIcon
          ? <FloatingIcon name={builtInIcon} variant={iconStyle} secondaryColor={secondaryColor} /> : "↓")}</span>}
        {content !== "icon" && <span className={styles.text}>{label || "悬浮按钮"}</span>}
        {count !== undefined && <span aria-hidden="true" className={styles.count}
          style={{ backgroundColor: badgeColor, color: badgeInk(badgeColor), width: count > 99 ? 26 : 22 }}>{count > 99 ? "99+" : count}</span>}
        {locked && <span aria-hidden="true" className={styles.badge} data-with-count={count !== undefined || !!onClose}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M5 7V5a3 3 0 0 1 6 0v2" /><rect x="3" y="7" width="10" height="7" rx="2" />
          </svg>
        </span>}
      </button>;
  const ui = <div className={styles.layer} data-scope={scope}
    style={{ "--fab-gap": Math.max(0, inset) + "px", zIndex } as CSSProperties}>
    <div ref={areaRef} className={styles.area} style={{ "--fab-size": Math.max(1, size) + "px",
      "--fab-x": position.x * 100 + "%", "--fab-y": position.y * 100 + "%" } as CSSProperties}>
      <div className={styles.control} data-shape={shape}>
        {tooltip ? <Tooltip title={tooltip} placement={position.x < 0.5 ? "right" : "left"}
          trigger={["hover", "focus"]}>{trigger}</Tooltip> : trigger}
        {onClose && <button type="button" className={styles.dismiss} aria-label={"关闭" + label}
          style={{ backgroundColor: badgeColor, color: badgeInk(badgeColor) }} onClick={onClose}>
          <CloseOutlined aria-hidden="true" />
        </button>}
      </div>
      {mode === "menu" && <FloatingMenu id={menuId} open={open} anchor={buttonRef} registerLayout={registerLayout}
        locked={locked} flipped={flipped} preferred={menuDirection} duration={Math.max(0, menuDuration)}
        onFlip={() => { setInnerFlipped(!flipped); onMenuFlip?.(!flipped); }}
        onClose={close} onLock={toggleLock} onScroll={scroll} />}
    </div>
  </div>;
  if (scope === "container") return ui;
  return typeof document === "undefined" ? null : createPortal(ui, document.body);
}
