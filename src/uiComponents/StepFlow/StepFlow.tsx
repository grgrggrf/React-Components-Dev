import { useState, type CSSProperties, type ReactNode } from "react";
import { Steps } from "antd";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import styles from "./StepFlow.module.css";

export type StepFlowStatus = "wait" | "process" | "finish" | "error" | "disabled" | "skipped";
export type StepFlowShape = "circle" | "rounded" | "square" | "pill";
export type StepFlowDirection = "horizontal" | "vertical" | "auto";
export type StepFlowMode = "default" | "navigation" | "compact";
export type StepFlowLineStyle = "solid" | "dashed" | "gradient";

export interface StepFlowItem {
  key?: string | number;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  status?: StepFlowStatus;
  disabled?: boolean;
}

export interface StepFlowProps {
  items: readonly StepFlowItem[];
  emptyText?: string;
  /** 受控的当前步骤，从 0 开始。 */
  current?: number;
  /** 非受控模式的初始步骤，从 0 开始。 */
  defaultCurrent?: number;
  onChange?: (current: number) => void;
  mode?: StepFlowMode;
  direction?: StepFlowDirection;
  shape?: StepFlowShape;
  size?: number;
  lineStyle?: StepFlowLineStyle;
  color?: string;
  completedColor?: string;
  waitingColor?: string;
  errorColor?: string;
  lineColor?: string;
  /** 是否允许点击步骤，默认开启。 */
  clickable?: boolean;
  /** 开启后只能前往当前项、已完成项和下一项。 */
  linear?: boolean;
  /** 显示上一项、下一项按钮。紧凑模式默认显示。 */
  showControls?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  /** 关闭时会移除颜色和尺寸变化的过渡动画。 */
  animated?: boolean;
  ariaLabel?: string;
  children?: ReactNode;
  className?: string;
}

function clampCurrent(value: number | undefined, count: number) {
  if (!count) return 0;
  const safe = Number.isInteger(value) ? value as number : 0;
  return Math.min(count - 1, Math.max(0, safe));
}

function clampSize(value: number | undefined) {
  if (!Number.isFinite(value)) return 34;
  return Math.min(64, Math.max(24, value as number));
}

function statusForSteps(status: StepFlowStatus | undefined) {
  if (status === "disabled" || status === "skipped") return "wait";
  return status;
}

export function StepFlow({
  items,
  current,
  defaultCurrent = 0,
  onChange,
  mode = "default",
  direction = "auto",
  shape = "circle",
  size,
  lineStyle = "solid",
  color = "#2563eb",
  completedColor = "#159669",
  waitingColor = "#94a3b8",
  errorColor = "#d44d5c",
  lineColor = "#dbe5f2",
  clickable = true,
  linear = false,
  showControls = mode === "compact",
  previousLabel = "上一步",
  nextLabel = "下一步",
  animated = true,
  ariaLabel = "步骤流程",
  emptyText = "暂无步骤",
  children,
  className,
}: StepFlowProps) {
  const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);
  if (!items.length) return <div role="status" className={className}>{emptyText}</div>;
  const active = clampCurrent(current ?? internalCurrent, items.length);
  const controlled = current !== undefined;
  const orientation = direction === "auto" ? "horizontal" : direction;
  const displaySize = clampSize(size);
  const itemDisabled = (index: number) => {
    const item = items[index];
    return !item || item.disabled || item.status === "disabled" || (linear && index > active + 1);
  };
  const canChange = (index: number) => clickable && index >= 0 && index < items.length && !itemDisabled(index);
  function change(next: number) {
    if (!canChange(next) || next === active) return;
    if (!controlled) setInternalCurrent(next);
    onChange?.(next);
  }

  const variables = {
    "--step-flow-size": `${displaySize}px`,
    "--step-flow-current": color,
    "--step-flow-complete": completedColor,
    "--step-flow-wait": waitingColor,
    "--step-flow-error": errorColor,
    "--step-flow-line": lineColor,
  } as CSSProperties;
  const steps = items.map((item, index) => ({
    key: item.key ?? index,
    title: <span className={styles.title}>{item.title}{item.badge && <span className={styles.badge}>{item.badge}</span>}</span>,
    content: item.description,
    icon: item.icon ?? (item.status === "skipped" ? <IconGlyph name="skip-forward" size={Math.max(14, displaySize * .52)} color="currentColor" /> : undefined),
    status: statusForSteps(item.status),
    disabled: itemDisabled(index),
  }));
  const previousAvailable = canChange(active - 1);
  const nextAvailable = canChange(active + 1);

  if (mode === "compact") {
    const item = items[active];
    const percent = Math.round((active + 1) / items.length * 100);
    return <nav className={[styles.root, styles.compact, className].filter(Boolean).join(" ")}
      aria-label={ariaLabel} style={variables} data-animated={animated}>
      <div className={styles.compactRow}>
        {showControls && <button type="button" onClick={() => change(active - 1)} disabled={!previousAvailable}>
          <IconGlyph name="arrow-left" size={16} />{previousLabel}
        </button>}
        <div className={styles.compactCurrent}><strong>{active + 1} / {items.length}</strong><span>{item?.title}</span>{item?.description && <small>{item.description}</small>}</div>
        {showControls && <button type="button" onClick={() => change(active + 1)} disabled={!nextAvailable}>
          {nextLabel}<IconGlyph name="arrow-right" size={16} />
        </button>}
      </div>
      <div className={styles.compactTrack} role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={active + 1}>
        <span style={{ width: `${percent}%` }} />
      </div>
      {children && <div className={styles.content}>{children}</div>}
    </nav>;
  }

  return <nav className={[styles.root, className].filter(Boolean).join(" ")} aria-label={ariaLabel} style={variables}
    data-shape={shape} data-line-style={lineStyle} data-direction={direction} data-animated={animated}>
    <Steps className={styles.steps} current={active} items={steps} onChange={change}
      type={mode === "navigation" ? "navigation" : "default"}
      orientation={orientation} responsive={direction === "auto"} titlePlacement="vertical" />
    {showControls && <div className={styles.controls}>
      <button type="button" onClick={() => change(active - 1)} disabled={!previousAvailable}><IconGlyph name="arrow-left" size={16} />{previousLabel}</button>
      <span>第 {active + 1} / {items.length} 步</span>
      <button type="button" onClick={() => change(active + 1)} disabled={!nextAvailable}>{nextLabel}<IconGlyph name="arrow-right" size={16} /></button>
    </div>}
    {children && <div className={styles.content}>{children}</div>}
  </nav>;
}
