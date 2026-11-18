import type { CSSProperties } from "react";
import type { CommonIconProps } from "./CommonIcon.types";
import { commonIconCatalog } from "./commonIconCatalog";
import { CommonIconArtwork } from "./CommonIconArtwork";
import styles from "./CommonIcon.module.css";

function validSize(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * 常用图标：不管理业务、不禁用按钮；复制本目录即可使用，无需 Ant Design 或 Tailwind。
 * @example <CommonIcon name="search" visualStyle="cartoon" animated />
 * @example <CommonIcon name="settings" size={{ mobile: 24, tablet: 28, desktop: 32 }} />
 */
export function CommonIcon({ name, visualStyle = "business", size = 24, color,
  outlineColor = "#354052", selected = true, unselectedOpacity = 0.4,
  strokeWidth, nonScalingStroke = false,
  animated = false, label, className = "" }: CommonIconProps) {
  const sizes = typeof size === "number" ? { mobile: size, tablet: size, desktop: size } : size;
  const mobile = validSize(sizes.mobile, 24);
  const tablet = validSize(sizes.tablet, mobile);
  const desktop = validSize(sizes.desktop, tablet);
  const defaultColor = commonIconCatalog.find(icon => icon.name === name)?.color;
  // 不传或传入无效线宽时沿用图稿；0 是合法值，表示隐藏描边。
  const hasStrokeWidth = typeof strokeWidth === "number" && Number.isFinite(strokeWidth) && strokeWidth >= 0;
  const variables = {
    "--ci-mobile": `${mobile}px`, "--ci-tablet": `${tablet}px`, "--ci-desktop": `${desktop}px`,
    "--ci-outline": outlineColor,
    "--ci-stroke-width": hasStrokeWidth ? strokeWidth : undefined,
    color: color ?? (visualStyle === "cartoon" ? defaultColor : "inherit"),
    opacity: selected ? 1 : Number.isFinite(unselectedOpacity) ? Math.min(1, Math.max(0, unselectedOpacity)) : 0.4,
  } as CSSProperties;
  return <span className={`${styles.icon} ${className}`} style={variables}
    data-name={name} data-selected={selected} data-animated={animated}
    data-custom-stroke={hasStrokeWidth} data-non-scaling-stroke={nonScalingStroke}>
    <svg viewBox="0 0 24 24" fill="none" focusable="false"
      role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      <CommonIconArtwork name={name} visualStyle={visualStyle} />
    </svg>
  </span>;
}
