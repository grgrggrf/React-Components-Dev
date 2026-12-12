import { useEffect, useRef, type CSSProperties } from "react";
import { message } from "antd";
import { BubbleMessage, bubblePresets } from "./BubbleMessage";
import type { BubbleKind, BubbleMessageProps } from "./BubbleMessage";
import { clampFinite } from "../../utils/clampFinite/clampFinite";

export type BubbleAnimation = "fade" | "slide-up" | "slide-down" | "scale";

export interface BubbleOptions {
  duration?: number;
  placement?: "top" | "bottom";
  merge?: boolean;
  closable?: boolean;
  pauseOnHover?: boolean;
  /** 是否播放自定义气泡动画。省略时沿用 Ant Design 默认动效，设为 false 时关闭。 */
  animated?: boolean;
  /** 出现与消失动画的样式。 */
  animation?: BubbleAnimation;
  /** 动画时长，0–1000 ms。 */
  animationDuration?: number;
  /** 传入定位容器时在其中弹出，否则使用视口。 */
  getContainer?: () => HTMLElement;
}

interface Entry {
  kind: BubbleKind;
  fingerprint: string;
  count: number;
  closable: boolean;
  timer?: number;
  remaining: number;
  started: number;
  hovered: boolean;
}

export function useBubbleMessage({
  duration = 3,
  placement = "top",
  merge = true,
  closable = true,
  pauseOnHover = false,
  animated,
  animation = "fade",
  animationDuration = 180,
  getContainer,
}: BubbleOptions = {}) {
  const offset = getContainer ? 8 : "max(12px, env(safe-area-inset-" + placement + "))";
  const motionDuration = clampFinite(animationDuration, 0, 1000, 180);
  const transitionName = animated === false || (animated === true && motionDuration === 0)
    ? ""
    : animated === true
      ? "bubble-message-" + animation
      : undefined;
  const [api, holder] = message.useMessage({
    getContainer,
    stack: false,
    maxCount: 3,
    pauseOnHover: false,
    transitionName,
    classNames: {
      list: "bubble-message-list",
    },
    styles: {
      list: {
        position: getContainer ? "absolute" : "fixed",
        width: "100%",
        height: "auto",
        maxWidth: "100%",
        padding: "8px",
        pointerEvents: "none",
        top: placement === "top" ? offset : "auto",
        bottom: placement === "bottom" ? offset : "auto",
        "--bubble-message-animation-duration": motionDuration + "ms",
      } as CSSProperties,
    },
  });
  const entries = useRef(new Map<number, Entry>());
  const serial = useRef(0);
  function close(key: number) {
    clearTimeout(entries.current.get(key)?.timer);
    entries.current.delete(key);
    api.destroy(key);
  }
  function clear() {
    for (const entry of entries.current.values()) clearTimeout(entry.timer);
    entries.current.clear();
    api.destroy();
  }
  // 清理未到期的计时器，包括切换工作台路由隐藏当前页面时。
  const currentApi = useRef(api);
  const clearOnResume = useRef(false);
  useEffect(() => {
    currentApi.current = api;
  }, [api]);
  useEffect(() => {
    const records = entries.current;
    if (clearOnResume.current) {
      currentApi.current.destroy();
      clearOnResume.current = false;
    }
    return () => {
      clearOnResume.current = records.size > 0;
      for (const entry of records.values()) clearTimeout(entry.timer);
      records.clear();
    };
  }, []);
  function resume(key: number, entry: Entry) {
    if (!entries.current.has(key) || entry.remaining <= 0 || (pauseOnHover && entry.hovered)) return;
    entry.started = performance.now();
    entry.timer = window.setTimeout(() => close(key), entry.remaining);
  }
  function renderNotice(key: number, props: BubbleMessageProps, entry: Entry) {
    const notice = {
      key,
      duration: 0,
      role: props.kind === "error" ? "alert" : "status",
      content: (
        <span style={{ display: "inline-flex", maxWidth: "100%", pointerEvents: "auto" }}
          onMouseEnter={() => {
            entry.hovered = true;
            if (!pauseOnHover || entry.timer === undefined) return;
            clearTimeout(entry.timer);
            entry.remaining = Math.max(1, entry.remaining - (performance.now() - entry.started));
            entry.timer = undefined;
          }}
          onMouseLeave={() => {
            entry.hovered = false;
            if (entry.timer === undefined) resume(key, entry);
          }}>
        <BubbleMessage
          {...props}
          count={entry.count}
          onClose={entry.closable ? () => close(key) : undefined}
        /></span>
      ),
      style: { padding: 0, maxWidth: "100%", background: "transparent", borderRadius: 10 },
      styles: { title: { maxWidth: "100%" }, wrapper: { display: "block", maxWidth: "100%" } },
    } as const;
    api.open(notice);
  }
  // 刷新对应消息的样式，保留其已运行的倒计时与合并次数。
  function refresh(props: BubbleMessageProps) {
    const text = (props.text ?? bubblePresets[props.kind].text).trim();
    const fingerprint = JSON.stringify([props.kind, text, props.description?.trim() ?? ""]);
    for (const [key, entry] of entries.current) {
      const sameCustomMessage = props.kind === "custom" && entry.kind === "custom";
      if (entry.fingerprint === fingerprint || sameCustomMessage) {
        entry.fingerprint = fingerprint;
        renderNotice(key, { ...props, text }, entry);
      }
    }
  }
  function show(props: BubbleMessageProps) {
    const text = (props.text ?? bubblePresets[props.kind].text).trim();
    if (!text && !props.description?.trim()) return;
    const fingerprint = JSON.stringify([props.kind, text, props.description?.trim() ?? ""]);
    const match = merge
      ? Array.from(entries.current).find(([, item]) => item.fingerprint === fingerprint)
      : undefined;
    const key = match?.[0] ?? ++serial.current;
    const entry: Entry = match?.[1] ?? { kind: props.kind, fingerprint, count: 0, closable, remaining: 0, started: 0, hovered: false };
    if (!match && entries.current.size >= 3) {
      const oldest = entries.current.keys().next();
      if (!oldest.done) close(oldest.value);
    }
    clearTimeout(entry.timer);
    entry.timer = undefined;
    entry.count++;
    entries.current.set(key, entry);
    const seconds = clampFinite(duration, 0, 10, 3);
    // 同 key 更新外观与次数，自行重置本条倒计时；关闭 Ant 的逐帧进度计时。
    entry.closable = closable || seconds === 0;
    renderNotice(key, { ...props, text }, entry);
    entry.remaining = seconds * 1000;
    resume(key, entry);
    return key;
  }
  return { holder, show, refresh, close, clear };
}
