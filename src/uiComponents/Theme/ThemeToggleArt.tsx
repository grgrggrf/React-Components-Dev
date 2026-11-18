import type { ThemeMode } from "./Theme.types";
import styles from "./ThemeToggle.module.css";

export function DayNightIcon({ mode }: { mode: ThemeMode }) {
  return <svg className={styles.symbol} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {mode === "light"
      ? <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 1.5v2.2m0 16.6v2.2M1.5 12h2.2m16.6 0h2.2M4.6 4.6l1.6 1.6m11.6 11.6 1.6 1.6M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
      </g>
      : <path fill="currentColor" d="M20.8 15.2A9.4 9.4 0 0 1 8.8 3a9.6 9.6 0 1 0 12 12.2Z" />}
  </svg>;
}

export function Origami({ mode }: { mode: ThemeMode }) {
  return <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    {mode === "light" ? <g fill="var(--tt-sun)">
      <path d="m32 2 7 12 13-2-2 14 12 6-12 7 2 13-14-2-6 12-7-12-13 2 2-14L2 32l12-7-2-13 14 2Z" />
      <path fill="#fff" opacity=".45" d="m32 2 0 30-18-7 12-11Zm0 30 20-20-2 14Zm0 0 18 7-12 11Z" />
      <path fill="#733806" opacity=".32" d="M2 32h30L12 52l2-14Zm30 0v30l6-12Zm0 0 18-6 12 6Z" />
      <path fill="#fff" opacity=".22" d="m32 14 18 18-18 18-18-18Z" />
    </g> : <g fill="var(--tt-moon)">
      <path d="m45 4-13 9-8 14 3 14 13 8 15-1-11 10-17 2-16-10-7-15 3-15L19 8l15-5Z" />
      <path fill="#fff" opacity=".65" d="M7 20 19 8l13 5-8 14Zm20 21 13 8 15-1-11 10Z" />
      <path fill="#41779f" opacity=".55" d="m4 35 20-8 3 14-16 9Zm7 15 16-9v19Zm8-42 15-5 11 1-13 9Z" />
    </g>}
  </svg>;
}

export function Horizon({ mode }: { mode: ThemeMode }) {
  const night = mode === "dark";
  return <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <rect width="64" height="64" fill={night ? "var(--tt-track)" : "color-mix(in srgb, #ff9068 80%, var(--tt-track))"} />
    {night ? <>
      <g fill="var(--tt-stars)"><circle cx="12" cy="16" r="1.1" /><circle cx="24" cy="9" r=".8" /><circle cx="54" cy="29" r="1" /></g>
      <path fill="var(--tt-moon)" d="M40 9a10 10 0 0 0 12 13A10.5 10.5 0 1 1 40 9Z" />
    </> : <circle cx="32" cy="38" r="14" fill="var(--tt-sun)" />}
    <path fill={night ? "#697548" : "#bda85f"} d="M0 40q16-7 36 5l28 3v16H0Z" />
    <path fill={night ? "#384f41" : "#657044"} d="M0 56q12 1 28-9t36-6v23H0Z" />
  </svg>;
}
