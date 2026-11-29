import { useEffect, useRef } from "react";
import { message } from "antd";
import { BubbleMessage, bubblePresets } from "./BubbleMessage";
import type { BubbleMessageProps } from "./BubbleMessage";
import { clampFinite } from "../../utils/clampFinite/clampFinite";

export interface BubbleOptions {
  duration?: number;
  placement?: "top" | "bottom";
  merge?: boolean;
  closable?: boolean;
  /** 传入定位容器时在其中弹出，否则使用视口。 */
  getContainer?: () => HTMLElement;
}

interface Entry {
  fingerprint: string;
  count: number;
  closable: boolean;
  timer?: number;
}

export function useBubbleMessage({
  duration = 3,
  placement = "top",
  merge = true,
  closable = true,
  getContainer,
}: BubbleOptions = {}) {
  const offset = getContainer ? 8 : "max(12px, env(safe-area-inset-" + placement + "))";
  const [api, holder] = message.useMessage({
    getContainer,
    stack: false,
    maxCount: 3,
    pauseOnHover: false,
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
      },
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
  function renderNotice(key: number, props: BubbleMessageProps, entry: Entry) {
    const notice = {
      key,
      duration: 0,
      role: props.kind === "error" ? "alert" : "status",
      content: (
        <BubbleMessage
          {...props}
          count={entry.count}
          onClose={entry.closable ? () => close(key) : undefined}
        />
      ),
      style: { padding: 0, maxWidth: "100%", background: "transparent", borderRadius: 10 },
      styles: { title: { maxWidth: "100%" }, wrapper: { display: "block", maxWidth: "100%" } },
    } as const;
    api.open(notice);
  }
  // 刷新对应消息的样式，保留其已运行的倒计时与合并次数。
  function refresh(props: BubbleMessageProps) {
    const text = (props.text ?? bubblePresets[props.kind].text).trim();
    const fingerprint = JSON.stringify([props.kind, text]);
    for (const [key, entry] of entries.current) {
      if (entry.fingerprint === fingerprint) renderNotice(key, { ...props, text }, entry);
    }
  }
  function show(props: BubbleMessageProps) {
    const text = (props.text ?? bubblePresets[props.kind].text).trim();
    if (!text) return;
    const fingerprint = JSON.stringify([props.kind, text]);
    const match = merge
      ? Array.from(entries.current).find(([, item]) => item.fingerprint === fingerprint)
      : undefined;
    const key = match?.[0] ?? ++serial.current;
    const entry: Entry = match?.[1] ?? { fingerprint, count: 0, closable };
    if (!match && entries.current.size >= 3) {
      const oldest = entries.current.keys().next();
      if (!oldest.done) close(oldest.value);
    }
    clearTimeout(entry.timer);
    entry.count++;
    entries.current.set(key, entry);
    const seconds = clampFinite(duration, 0, 10, 3);
    // 同 key 更新外观与次数，自行重置本条倒计时；关闭 Ant 的逐帧进度计时。
    entry.closable = closable || seconds === 0;
    renderNotice(key, { ...props, text }, entry);
    if (seconds > 0) entry.timer = window.setTimeout(() => close(key), seconds * 1000);
    return key;
  }
  return { holder, show, refresh, close, clear };
}
