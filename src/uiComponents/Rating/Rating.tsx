import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Rate } from "antd";
import { normalizeRating } from "../../utils/normalizeRating/normalizeRating";
import styles from "./Rating.module.css";
import { RatingSummary } from "./RatingSummary";
import type { RatingSummaryOptions } from "./RatingSummary";

export type RatingShape = "star" | "heart" | "face" | "diamond" | "segment" | "number";

export interface RatingProps {
  /** 展示十分制平均分与参与人数。 */
  summary?: RatingSummaryOptions;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  shape?: RatingShape;
  count?: number;
  allowHalf?: boolean;
  allowClear?: boolean;
  activeColor?: string;
  inactiveColor?: string;
  hoverColor?: string;
  size?: number;
  gap?: number;
  showValue?: boolean;
  labels?: readonly string[];
  readOnly?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

const faces = ["很不满意", "不满意", "一般", "满意", "非常满意"];
const mouths = ["M6 17q6-9 12 0", "M7 16q5-5 10 0", "M7 15h10", "M7 14q5 7 10 0", "M6 13h12q-1 9-8 6-3-1-4-6Z"];
const paths = {
  star: "m12 1.7 3.1 6.35 7 .99-5.05 4.94 1.19 6.98L12 17.65l-6.24 3.31 1.19-6.98L1.9 9.04l7-.99Z",
  heart: "M12 21S1.5 14.5 1.5 7.9C1.5 1.7 9.1.5 12 5.5c3-5 10.5-3.8 10.5 2.4C22.5 14.5 12 21 12 21Z",
  diamond: "m12 1 11 11-11 11L1 12Z",
  segment: "M3 8h18q2 0 2 2v4q0 2-2 2H3q-2 0-2-2v-4q0-2 2-2Z",
};

function Mark({ shape, index }: { shape: RatingShape; index: number }) {
  if (shape === "number") return <span className={styles.digit}>{index + 1}</span>;
  return <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {shape === "face" ? <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="12" cy="12" r="10.5" />
      <path d="M8 9h.4m7.2 0h.4" strokeWidth="2.5" /><path d={mouths[index]} />
    </g> : <path fill="currentColor" d={paths[shape]} />}
  </svg>;
}

function finite(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function Rating(props: RatingProps) {
  if (props.summary) return <RatingSummary summary={props.summary} label={props["aria-label"]} className={props.className} style={props.style} />;
  return <RatingScale {...props} />;
}

function RatingScale({ shape = "star", count = 5, allowHalf = false, allowClear = true,
  value, defaultValue = 0, onChange, size = 24, gap = 6, activeColor, inactiveColor, hoverColor,
  showValue = false, labels, readOnly = false, disabled = false, "aria-label": name = "评分", className, style }: RatingProps) {
  const [local, setLocal] = useState(defaultValue);
  const [hover, setHover] = useState<number>();
  const clearedAt = useRef<number | undefined>(undefined);
  const discrete = shape === "number" || shape === "face";
  const total = shape === "face" ? 5 : Math.max(1, Math.min(10, Math.round(finite(count, 5))));
  const step = allowHalf && !discrete ? 0.5 : 1;
  const score = normalizeRating(value ?? local, total, step);
  const locked = disabled || readOnly;
  const shown = locked || hover === undefined ? score : normalizeRating(hover, total, step);
  const descriptions = labels ?? (shape === "face" ? faces : undefined);
  const description = Number.isInteger(shown) ? descriptions?.[shown - 1] : undefined;
  const variables = {
    "--rating-size": Math.max(1, finite(size, 24)) + "px", "--rating-gap": Math.max(0, finite(gap, 6)) + "px",
    "--rating-active": activeColor, "--rating-empty": inactiveColor, "--rating-hover": hoverColor, ...style,
  } as CSSProperties;

  function commit(next: number) {
    if (locked || next === score) return;
    if (value === undefined) setLocal(next);
    onChange?.(next);
  }

  const scoreText = `${score} / ${total}`;
  return <div className={`${styles.root} ${className ?? ""}`} style={variables} data-disabled={disabled || undefined}
    onMouseLeave={() => setHover(undefined)} onBlur={() => setHover(undefined)}>
    {discrete ? <div className={styles.choices} role={readOnly ? "img" : "group"} aria-label={readOnly ? `${name}，${scoreText}` : name}>
      {Array.from({ length: total }, (_, i) => {
        const item = i + 1;
        const art = <Mark shape={shape} index={i} />;
        const selected = shown === item;
        if (readOnly) return <span key={i} className={styles.choice} data-selected={selected} aria-hidden="true">{art}</span>;
        return <button key={i} type="button" className={styles.choice} disabled={disabled}
          data-selected={selected} data-preview={hover === item && !disabled} aria-pressed={score === item}
          aria-label={`${item} 分${descriptions?.[i] ? "，" + descriptions[i] : ""}`}
          onMouseEnter={() => !disabled && setHover(item)} onMouseLeave={() => setHover(undefined)}
          onClick={() => { setHover(undefined); commit(allowClear && score === item ? 0 : item); }}
          onKeyDown={event => {
            const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (!offset) return;
            event.preventDefault();
            const next = Math.min(total, Math.max(1, item + offset));
            event.currentTarget.parentElement?.querySelectorAll("button")[next - 1]?.focus();
            setHover(undefined); commit(next);
          }}>{art}</button>;
      })}
    </div> : <div role={readOnly ? "img" : undefined} aria-label={readOnly ? `${name}，${scoreText}` : undefined}>
      <Rate className={styles.scale} data-preview={hover !== undefined && !locked} aria-hidden={readOnly || undefined}
        aria-label={name} value={score} count={total} allowHalf={step === 0.5} allowClear={allowClear} disabled={locked}
        tooltips={descriptions ? Array.from(descriptions.slice(0, total)) : undefined}
        onHoverChange={next => {
          // Rate 清空后，指针仍在同一分值内时保留空态。
          if (next !== undefined && next === clearedAt.current) return;
          clearedAt.current = undefined;
          setHover(next);
        }}
        onChange={next => { clearedAt.current = next === 0 ? score : undefined; setHover(undefined); commit(next); }}
        onKeyDown={() => { clearedAt.current = undefined; }}
        character={({ index = 0 }) => <span className={styles.cell} aria-label={`${index + 1} 分`}><Mark shape={shape} index={index} /></span>} />
    </div>}
    {(showValue || description) && <span className={styles.caption}>
      {showValue && <b>{shown} / {total}</b>}{description && <span>{description}</span>}
    </span>}
  </div>;
}
