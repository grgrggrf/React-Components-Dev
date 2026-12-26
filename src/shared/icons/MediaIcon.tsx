import styles from "./CommonIcon.module.css";

// 商务播放器图稿与图标库共享，许可见 LICENSE.lucide。
export const gear = "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915";
export const thumbUp = "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z";
export const mediaMarks = {
  lock: <><path d="M7.5 10.5v-3a4.5 4.5 0 0 1 9 0v3" /><rect x="4.5" y="10.5" width="15" height="10.5" rx="3" /></>,
  download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><g className={styles.transfer}><path d="M12 15V3m-5 7 5 5 5-5" /></g></>,
  tv: <><path d="m7 3 4 4m6-4-4 4M7 20v1m10-1v1" /><rect x="2.5" y="7" width="19" height="12.5" rx="3" /><path d="M8 12v2m8-2v2" /></>,
  "thumbs-up": <><path d={thumbUp} /><path d="M7 10v12" /></>,
  "eye-off": <><path d="m3 3 18 18M9 5.6a12 12 0 0 1 3-.4c5.8 0 9.7 6.8 9.7 6.8a18 18 0 0 1-3.1 3.8M6 6.6A19 19 0 0 0 2.3 12s3.9 6.8 9.7 6.8c2.1 0 3.8-.6 5.2-1.4M9.5 10.2a3 3 0 0 0 4.3 4.3" /></>,
  play: <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />,
  pause: <><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></>,
  "skip-forward": <><path d="M21 4v16" /><path d="M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" /></>,
  fullscreen: <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />,
  speaker: <>
    <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
    <g className={styles.waves}><path d="M16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728" /></g>
  </>,
  mute: <><path d="M3 8h4l6-5v18l-6-5H3ZM17 9l5 6M22 9l-5 6" /></>,
  settings: <><path d={gear} /><circle cx="12" cy="12" r="3" /></>,
  danmaku: <><path d="M5 3h14q3 0 3 3v10q0 3-3 3H9l-5 3v-3q-2 0-2-3V6q0-3 3-3Z" /><g className={styles.comments}><path d="M6 8h4M13 8h5M7 13h10" /></g></>,
  chapters: <path d="M11 5h10M11 12h10M11 19h10M4 4h1v5M4 9h2M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />,
};

export function MediaIcon({ name, size }: { name: keyof typeof mediaMarks; size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {mediaMarks[name]}
  </svg>;
}
