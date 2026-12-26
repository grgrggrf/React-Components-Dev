import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import styles from "./VideoPlayer.module.css";

export type PlayerMenu = "quality" | "rate" | "volume" | "download" | "settings" | null;
interface Props {
  name: Exclude<PlayerMenu, null>;
  label: string;
  trigger: ReactNode;
  active: PlayerMenu;
  setActive: (menu: PlayerMenu) => void;
  hover?: boolean;
  disabled?: boolean;
  keepMounted?: boolean;
  onExpandedClick?: () => void;
  children: ReactNode;
}
export function ControlMenu({ name, label, trigger, active, setActive, hover, disabled, keepMounted, onExpandedClick, children }: Props) {
  const group = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dragging = useRef(false);
  const open = active === name && !disabled;
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!group.current?.contains(event.target as Node)) setActive(null);
    }
    function released(event: PointerEvent) {
      if (!dragging.current) return;
      dragging.current = false;
      if (event.pointerType === "mouse" && !group.current?.contains(document.elementFromPoint(event.clientX, event.clientY))) setActive(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("pointerup", released);
    document.addEventListener("pointercancel", released);
    return () => {
      clearTimeout(closeTimer.current);
      dragging.current = false;
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("pointerup", released);
      document.removeEventListener("pointercancel", released);
    };
  }, [open, setActive]);
  return <div ref={group} className={styles.menu} data-menu={name}
    onPointerEnter={e => {
      clearTimeout(closeTimer.current);
      if (hover && !disabled && e.pointerType === "mouse" && !e.buttons) setActive(name);
    }}
    onPointerLeave={e => {
      if (hover && open && e.pointerType === "mouse" && !dragging.current)
        closeTimer.current = setTimeout(() => setActive(null), 180);
    }}
    onBlur={e => { if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setActive(null); }}
    onKeyDown={e => {
      if (e.key === "Escape" && open) {
        e.stopPropagation(); setActive(null); group.current?.querySelector("button")?.focus();
      }
    }}>
    <button type="button" disabled={disabled} aria-label={label} aria-expanded={open}
      onClick={e => {
        if (open && onExpandedClick) onExpandedClick();
        else if (open && hover && e.detail && matchMedia("(hover:hover)").matches) setActive(name);
        else setActive(open ? null : name);
      }}>{trigger}</button>
    {(open || keepMounted) && <div hidden={!open} role="group" aria-label={label} className={styles.popover}
      onPointerDown={e => { dragging.current = e.target instanceof HTMLInputElement && e.target.type === "range"; }}
    >{children}</div>}
  </div>;
}
