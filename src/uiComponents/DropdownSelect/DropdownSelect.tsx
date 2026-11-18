import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { ConfigProvider, Select, theme } from "antd";
import { createSearchIndex } from "../../utils/search/createSearchIndex";
import styles from "./DropdownSelect.module.css";

export type DropdownValue = string | number;
export type DropdownAnimation = "none" | "fade" | "slide" | "roll";

export interface DropdownOption<T extends DropdownValue = DropdownValue> {
  value: T;
  label: string;
  icon?: ReactNode;
  aliases?: readonly string[];
  disabled?: boolean;
}

export interface DropdownSelectProps<T extends DropdownValue = DropdownValue> {
  options: DropdownOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T | undefined) => void;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  "aria-label"?: string;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  searchable?: boolean;
  emptyText?: string;
  width?: CSSProperties["width"];
  /** 滚动时将下拉框吸附在最近滚动容器顶部，默认关闭。 */
  sticky?: boolean;
  /** 开启吸顶时与容器顶部的间距，单位 px。 */
  stickyOffset?: number;
  fontSize?: number;
  textColor?: string;
  backgroundColor?: string;
  popupTextColor?: string;
  popupBackgroundColor?: string;
  selectedColor?: string;
  selectedBackgroundColor?: string;
  radius?: number;
  optionHeight?: number;
  listHeight?: number;
  placement?: "bottomLeft" | "bottomRight" | "topLeft" | "topRight";
  mask?: boolean;
  maskColor?: string;
  maskOpacity?: number;
  zIndex?: number;
  animation?: DropdownAnimation;
  animationDuration?: number;
}

// 遮罩在 body 内绘制，为触发框留出可点击区域，即使其祖先创建了独立层叠上下文也能操作。
function Backdrop({ anchor, color, opacity, zIndex, close }: {
  anchor: RefObject<HTMLDivElement | null>; color: string; opacity: number; zIndex: number; close: () => void;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = anchor.current;
    if (!element) return;
    function position() {
      if (!element || !overlay.current) return;
      const { left, top, right, bottom } = element.getBoundingClientRect();
      overlay.current.style.clipPath = `polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,${left}px ${top}px,${right}px ${top}px,${right}px ${bottom}px,${left}px ${bottom}px,${left}px ${top}px)`;
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(element);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [anchor]);
  return createPortal(<div ref={overlay} aria-hidden="true" className={styles.mask}
    style={{ backgroundColor: color, opacity, zIndex }}
    onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}
    onClick={event => { event.stopPropagation(); close(); }} />, document.body);
}

function optionLabel(option: DropdownOption) {
  return <span className={styles.label}>
    {option.icon && <span aria-hidden="true" className={styles.icon}>{option.icon}</span>}
    <span className={styles.text}>{option.label}</span>
  </span>;
}

export function DropdownSelect<T extends DropdownValue>(props: DropdownSelectProps<T>) {
  const {
    options, value, defaultValue, onChange, onOpenChange, id, "aria-label": ariaLabel,
    placeholder = "请选择", disabled = false, allowClear = false, searchable = false,
    emptyText = "没有匹配的选项", width = "100%", sticky = false, stickyOffset = 0, fontSize, textColor, backgroundColor,
    popupTextColor, popupBackgroundColor, selectedColor, selectedBackgroundColor,
    radius, optionHeight = 36, listHeight = 256, placement = "bottomLeft",
    mask = false, maskColor = "#12221c", maskOpacity = 0.28, zIndex,
    animation = "slide", animationDuration = 160,
  } = props;
  const { token } = theme.useToken();
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
      setQuery("");
      onOpenChange?.(false);
    }
  }, [disabled, open, onOpenChange]);
  const index = useMemo(() => searchable ? createSearchIndex(options, {
    getText: option => option.label,
    getAliases: option => [String(option.value), ...(option.aliases ?? [])],
  }) : undefined, [options, searchable]);
  const matches = useMemo(() => query && index
    ? new Set(index.search(query, Infinity).map(option => option.value)) : undefined, [index, query]);
  const popupLayer = zIndex ?? token.zIndexPopupBase + 50;
  const duration = Math.max(0, animationDuration);
  const itemHeight = Math.max(optionHeight, Math.ceil((fontSize ?? token.fontSize) * 1.5) + 8);
  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
    onOpenChange?.(next);
  }
  const popupStyle = {
    "--dropdown-animation-duration": `${duration}ms`,
    "--dropdown-roll-radius": `${radius ?? token.borderRadiusLG}px`,
    backgroundColor: popupBackgroundColor ?? backgroundColor, borderRadius: radius,
    zIndex: mask || zIndex !== undefined ? popupLayer : undefined,
  } as CSSProperties;

  return <div ref={anchor} className={styles.root} data-sticky={sticky || undefined}
    style={{ width, top: sticky ? stickyOffset : undefined }}>
    {mask && open && !disabled && <Backdrop anchor={anchor} color={maskColor}
      opacity={Math.min(1, Math.max(0, maskOpacity))} zIndex={popupLayer - 1} close={() => changeOpen(false)} />}
    <ConfigProvider theme={{ components: { Select: {
      optionHeight: itemHeight, optionFontSize: fontSize ?? token.fontSize,
      ...(radius !== undefined && { borderRadius: radius }),
      ...(backgroundColor && { selectorBg: backgroundColor }),
      ...((popupTextColor ?? textColor) && { colorText: popupTextColor ?? textColor }),
      ...(selectedColor && { optionSelectedColor: selectedColor }),
      ...(selectedBackgroundColor && { optionSelectedBg: selectedBackgroundColor, controlItemBgActiveHover: selectedBackgroundColor }),
    } } }}>
      <Select<T, DropdownOption<T>> id={id} aria-label={ariaLabel}
        value={"value" in props ? value ?? null : undefined} defaultValue={defaultValue}
        onChange={onChange} options={options} open={open && !disabled} onOpenChange={changeOpen}
        disabled={disabled} allowClear={allowClear} placeholder={placeholder} notFoundContent={emptyText}
        showSearch={searchable && { searchValue: query, onSearch: setQuery,
          filterOption: (_, option) => !!option && (!matches || matches.has(option.value)) }}
        placement={placement} listHeight={listHeight} listItemHeight={itemHeight}
        getPopupContainer={mask ? trigger => trigger.ownerDocument.body : undefined}
        optionRender={({ data }) => optionLabel(data)}
        labelRender={({ value: selected, label }) => {
          const option = options.find(item => item.value === selected);
          return option ? optionLabel(option) : label ?? selected;
        }}
        menuItemSelectedIcon={<span aria-hidden="true">✓</span>}
        transitionName={animation === "none" || duration === 0 ? "" : "workbench-select-" + animation}
        styles={{ root: { width: "100%", fontSize, color: disabled ? undefined : textColor ?? token.colorText,
            minHeight: fontSize ? Math.ceil(fontSize * 1.5) + 12 : undefined },
          content: { color: disabled ? undefined : textColor ?? token.colorText },
          popup: { root: popupStyle } }}
        classNames={{ popup: { root: styles.popup } }}
      />
    </ConfigProvider>
  </div>;
}
