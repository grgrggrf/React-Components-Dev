import { useState } from "react";
import { Segmented } from "antd";
import type { CSSProperties } from "react";
import type { ThemeMode, ThemeToggleProps } from "./Theme.types";
import { defaultThemeSettings } from "./themeSettings";
import styles from "./ThemeToggle.module.css";
import { DayNightIcon, Horizon, Origami } from "./ThemeToggleArt";

const modeOptions = (["light", "dark"] as const).map(value => ({
  value, label: <><DayNightIcon mode={value} /><span className={styles.srOnly}>{value === "light" ? "白天" : "黑夜"}</span></>,
}));

export function ThemeToggle({ mode, defaultMode = "light", onChange, disabled = false, className = "", style,
  variant = "sky", size = 108, duration = 500, animated = true, showLabel = true,
  dayTrack = defaultThemeSettings.toggle.dayTrack, nightTrack = defaultThemeSettings.toggle.nightTrack,
  sun = defaultThemeSettings.toggle.sun, moon = defaultThemeSettings.toggle.moon,
  cloud = defaultThemeSettings.toggle.cloud, stars = defaultThemeSettings.toggle.stars,
}: ThemeToggleProps) {
  const [innerMode, setInnerMode] = useState<ThemeMode>(defaultMode);
  const current = mode ?? innerMode;
  const width = Number.isFinite(size) ? Math.max(64, Math.min(160, size)) : 108;
  const milliseconds = animated && Number.isFinite(duration) ? Math.max(0, Math.min(2000, duration)) : 0;
  const variables = {
    "--tt-width": `${width}px`, "--tt-duration": `${milliseconds}ms`,
    "--tt-track": current === "dark" ? nightTrack : dayTrack,
    "--tt-sun": sun, "--tt-moon": moon, "--tt-cloud": cloud, "--tt-stars": stars,
    ...style,
  } as CSSProperties;
  const night = current === "dark";
  const nextLabel = night ? "切换到白天" : "切换到黑夜";
  function select(next: ThemeMode) {
    if (mode === undefined) setInnerMode(next);
    onChange?.(next);
  }
  return <span className={`${styles.wrapper} ${className}`} data-mode={current} style={variables}>
    {variant === "segmented" ? <Segmented<ThemeMode> aria-label="主题模式" shape="round" options={modeOptions}
      className={styles.segmented} classNames={{ item: styles.segmentItem, label: styles.segmentLabel }}
      value={current} disabled={disabled} onChange={select} /> :
    <button type="button" className={styles.toggle} data-mode={current} data-variant={variant}
      role={variant === "text" ? undefined : "switch"} aria-checked={variant === "text" ? undefined : night}
      aria-label={variant === "text" ? nextLabel : "黑夜模式"} disabled={disabled} onClick={() => select(night ? "light" : "dark")}>
      {variant === "sky" && <>
      <span className={styles.halo} aria-hidden="true" />
      <span className={styles.clouds} aria-hidden="true" />
      <span className={styles.stars} aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <span className={styles.orb} aria-hidden="true"><i /><i /><i /></span>
      </>}
      {variant === "switch" && <span className={styles.thumb} />}
      {(variant === "text" || variant === "icon") && <DayNightIcon mode={current} />}
      {variant === "text" && nextLabel}
      {variant === "origami" && <Origami mode={current} />}
      {variant === "horizon" && <Horizon mode={current} />}
    </button>}
    {showLabel && <span className={styles.label}>{night ? "黑夜" : "白天"}</span>}
  </span>;
}
