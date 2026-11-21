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
export function CommonIcon({ name, level, visualStyle = "business", size = 24, color, backgroundColor,
  outlineColor = "#354052", selected = true, unselectedOpacity,
  strokeWidth, nonScalingStroke = false,
  animated = false, label, className = "", websitePalette }: CommonIconProps) {
  const sizes = typeof size === "number" ? { mobile: size, tablet: size, desktop: size } : size;
  const mobile = validSize(sizes.mobile, 24);
  const tablet = validSize(sizes.tablet, mobile);
  const desktop = validSize(sizes.desktop, tablet);
  const entry = commonIconCatalog.find(icon => icon.name === name);
  const character = entry !== undefined && "unselectedSrc" in entry;
  const defaultOpacity = character ? 1 : 0.4;
  const palette = entry && "palette" in entry ? entry.palette : undefined;
  // 不传或传入无效线宽时沿用图稿；0 是合法值，表示隐藏描边。
  const hasStrokeWidth = typeof strokeWidth === "number" && Number.isFinite(strokeWidth) && strokeWidth >= 0;
  const variables = {
    ...(palette && {
      "--ci-site-light-outline": websitePalette?.lightOutline ?? color ?? palette.lightOutline,
      "--ci-site-dark-outline": websitePalette?.darkOutline ?? color ?? palette.darkOutline,
      "--ci-site-light-accent": websitePalette?.lightAccent ?? palette.lightAccent,
      "--ci-site-dark-accent": websitePalette?.darkAccent ?? palette.darkAccent,
      "--ci-site-light-detail": websitePalette?.lightDetail ?? palette.lightDetail,
      "--ci-site-dark-detail": websitePalette?.darkDetail ?? palette.darkDetail,
    }),
    "--ci-mobile": `${mobile}px`, "--ci-tablet": `${tablet}px`, "--ci-desktop": `${desktop}px`,
    "--ci-outline": outlineColor,
    "--ci-stroke-width": hasStrokeWidth ? strokeWidth : undefined,
    color: color ?? (visualStyle === "cartoon" ? entry?.color : "inherit"),
    backgroundColor,
    opacity: selected ? 1 : typeof unselectedOpacity === "number" && Number.isFinite(unselectedOpacity)
      ? Math.min(1, Math.max(0, unselectedOpacity)) : defaultOpacity,
  } as CSSProperties;
  return <span className={`${styles.icon} ${className}`} style={variables}
    data-name={name} data-selected={selected} data-animated={animated} data-character={character || undefined}
    data-custom-stroke={hasStrokeWidth} data-non-scaling-stroke={nonScalingStroke}>
    <svg viewBox="0 0 24 24" fill="none" focusable="false"
      role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      {entry && <CommonIconArtwork entry={entry} selected={selected} level={level} visualStyle={visualStyle} />}
    </svg>
  </span>;
}
