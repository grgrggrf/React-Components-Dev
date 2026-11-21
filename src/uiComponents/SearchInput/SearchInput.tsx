import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { AutoComplete, Button, ConfigProvider, Input, Modal, theme } from "antd";
import type { SearchInputProps } from "./SearchInput.types";
import styles from "./SearchInput.module.css";

// 同页有多个快捷搜索框时优先响应当前输入框，其次是最后启用的可见实例。
const shortcutTargets = new Map<HTMLElement, () => void>();
function focusPopupInput(node: HTMLDivElement | null) {
  node?.querySelector("input")?.focus();
}

function isSearchShortcut(event: KeyboardEvent) {
  return !event.isComposing && event.keyCode !== 229 && !event.altKey && !event.shiftKey &&
    event.ctrlKey !== event.metaKey && event.key.toLowerCase() === "k";
}

function handleShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || !isSearchShortcut(event)) return;
  const focused = document.activeElement;
  const dialog = focused?.closest('[role="dialog"], [aria-modal="true"]');
  const available = [...shortcutTargets.keys()].filter(node =>
    !node.closest("[inert], [hidden]") && node.getClientRects().length && (!dialog || dialog.contains(node)));
  const target = available.find(node => node.contains(focused)) ?? available.at(-1);
  if (!target) return;
  event.preventDefault();
  if (!event.repeat) shortcutTargets.get(target)?.();
}

/** 搜索框统一处理输入、清空和提交；位置和显示开关独立，业务请求放在页面。 */
export function SearchInput({
  variant = "basic", value, defaultValue = "", onChange, onSearch,
  placeholder = "输入关键词", ariaLabel = "搜索", enableShortcut = false, onShortcutOpen, size = "middle", color,
  shortcutBackgroundColor, shortcutTextColor,
  allowClear = true, showIcon = true, iconPosition = "left",
  showButton = variant === "button", buttonPosition = "right", buttonText = "搜索",
  disabled = false, loading = false, suggestions = [], filterSuggestions = true, className = "",
}: SearchInputProps) {
  const { token } = theme.useToken();
  const [innerValue, setInnerValue] = useState(defaultValue);
  const composing = useRef(false);
  const selectedDuringEnter = useRef(false);
  const text = value ?? innerValue;
  const blocked = disabled || loading;
  const anchor = useRef<HTMLDivElement>(null);
  const shortcutTrigger = useRef<HTMLElement | null>(null);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  if (shortcutOpen && (!enableShortcut || blocked || onShortcutOpen)) setShortcutOpen(false);
  const openSearch = useEffectEvent(() => {
    if (onShortcutOpen) {
      anchor.current?.querySelector("input")?.focus();
      onShortcutOpen();
    } else {
      shortcutTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setShortcutOpen(true);
    }
  });
  useEffect(() => {
    const node = anchor.current;
    if (!enableShortcut || blocked || !node) return;
    shortcutTargets.set(node, () => openSearch());
    document.addEventListener("keydown", handleShortcut);
    return () => {
      shortcutTargets.delete(node);
      if (!shortcutTargets.size) document.removeEventListener("keydown", handleShortcut);
    };
  }, [enableShortcut, blocked]);
  /** 新输入开始时释放上一次候选选择，让本次回车和候选列表重新响应。 */
  function resetSuggestionState() {
    selectedDuringEnter.current = false;
  }
  function change(next: string) {
    resetSuggestionState();
    if (value === undefined) setInnerValue(next);
    onChange?.(next);
  }
  function submit(next: string) {
    if (!blocked && !composing.current) {
      setShortcutOpen(false);
      onSearch?.(next.trim());
    }
  }
  const icon = showIcon ? (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" />
    </svg>
  ) : null;
  const input = (
    <Input aria-label={ariaLabel} aria-keyshortcuts={enableShortcut ? "Control+k Meta+k" : undefined} autoComplete="off" placeholder={placeholder}
      size={size} disabled={blocked} allowClear={allowClear}
      // 联想型由 AutoComplete 注入 value/onChange，必须省略这两个属性。
      // 显式传 undefined 会覆盖注入的事件，造成输入已清空但候选仍按旧词筛选。
      {...(variant === "suggest" ? {} : {
        value: text,
        onChange: (event: ChangeEvent<HTMLInputElement>) => change(event.target.value),
      })}
      prefix={iconPosition === "left" ? icon : undefined}
      suffix={enableShortcut ? <>
        {iconPosition === "right" && icon}
        <kbd aria-hidden="true" className={styles.shortcutKey} style={{
          backgroundColor: shortcutBackgroundColor ?? token.colorFillSecondary,
          color: shortcutTextColor ?? token.colorTextSecondary,
          borderColor: token.colorBorderSecondary,
        }}>{typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "⌘K" : "Ctrl+K"}</kbd>
      </> : iconPosition === "right" ? icon : undefined}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }}
      onKeyDownCapture={event => {
        if (event.key === "Enter") selectedDuringEnter.current = false;
      }}
      onPressEnter={event => {
        if (event.nativeEvent.isComposing || event.keyCode === 229 || composing.current) return;
        event.preventDefault();
        // 等候候选项处理完本次键盘事件，再提交自由输入的文字，避免重复搜索。
        queueMicrotask(() => {
          if (!selectedDuringEnter.current) submit(text);
        });
      }}
    />
  );
  const button = showButton && (
    <Button type="primary" size={size} disabled={disabled} loading={loading}
      className={styles.button} onClick={() => submit(text)}>
      {buttonText.trim() || "搜索"}
    </Button>
  );
  const field = (
      <div className={`${styles.root} ${className}`} data-variant={variant} aria-busy={loading}>
        {buttonPosition === "left" && button}
        <div className={styles.field}>
          {variant === "suggest" ? (
            <AutoComplete<string> value={text} onChange={change} disabled={blocked}
              showSearch={{ filterOption: false }}
              style={{ width: "100%" }} defaultActiveFirstOption={false}
              options={suggestions.filter(item => !filterSuggestions || item.value.toLowerCase().includes(text.trim().toLowerCase())).map(item => ({
                value: item.value,
                label: <span className={styles.option}><span>{item.value}</span><small style={{ color: token.colorTextSecondary }}>{item.description}</small></span>,
              }))}
              onSelect={next => {
                selectedDuringEnter.current = true;
                submit(next);
              }}
            >{input}</AutoComplete>
          ) : input}
        </div>
        {buttonPosition === "right" && button}
      </div>
  );
  return (
    <ConfigProvider theme={{
      token: { ...(color ? { colorPrimary: color } : {}), ...(variant === "pill" ? { borderRadius: 24, borderRadiusSM: 24, borderRadiusLG: 24 } : {}) },
      components: color ? { Button: { colorPrimary: color, colorPrimaryHover: color, colorPrimaryActive: color } } : undefined,
    }}>
      {enableShortcut ? <div className={styles.shortcutAnchor} ref={anchor}>{field}</div> : field}
      {enableShortcut && !onShortcutOpen && (
        <Modal open={shortcutOpen} destroyOnHidden title={ariaLabel} footer={null} onCancel={() => setShortcutOpen(false)}
          afterClose={() => shortcutTrigger.current?.focus({ preventScroll: true })}>
          <div ref={focusPopupInput} onKeyDown={event => {
            if (isSearchShortcut(event.nativeEvent)) {
              event.preventDefault();
              focusPopupInput(event.currentTarget);
            }
          }}>{field}</div>
        </Modal>
      )}
    </ConfigProvider>
  );
}
