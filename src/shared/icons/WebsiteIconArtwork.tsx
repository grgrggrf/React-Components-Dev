import type { WebsiteIconName } from "./commonIconCatalog";
import styles from "./CommonIcon.module.css";

const accent = "var(--ci-site-accent)";
const main = "var(--ci-site-outline)";
const detail = "var(--ci-site-detail)";
const marks = {
  "site-fold": <g stroke="none" transform="scale(0.66666667)">
    <path fill={main} d="M6 6h26l-6 9H14l-7 9V9q0-2 1-3Z" />
    <path fill={detail} d="m14 15 14 8-5 7-14-8Z" />
    <path fill={accent} d="M13 23h17l-7 10H4Z" />
  </g>,
  "site-fox": <g stroke="none" transform="scale(0.66666667)">
    <path fill={main} d="M4 8.5 10.5 13l5-6 1.2 8 4 4.6-6.2 6.1C10 25.4 7 22.5 6 19l-3.4-3.5L5 14Z" />
    <path fill={accent} d="M9 26c7.6 3.6 14.8-1.5 13.7-8.1-.8-5.1 1.4-10.6 8.9-14.4-1.6 4 .7 7.3 1.4 11.3 2.3 13.8-12.4 24.1-24 11.2Z" />
    <path fill={main} d="M23.8 11c1.3-2.8 4-5.5 7.8-7.5-1.4 3.5.1 6.5 1 9.6l-4-2.1-1.7 2.1Z" />
    <circle cx="9.2" cy="17.4" r="1.2" fill={detail} />
  </g>,
  "site-arches": <g stroke="none" transform="scale(0.66666667)">
    <path fill={main} d="M3 30V17C3 8.5 7.4 4 14.4 4c7 0 11.1 5 11.1 12.6V30h-6.7V16.8c0-4.4-1.5-6.6-4.6-6.6-3.1 0-4.7 2.4-4.7 6.7V30Zm-1 1h24v2H2Z" />
    <path fill={accent} d="M27 13.5c4 .8 6.5 4.5 6.5 10.5v6h-5.7v-6.4c0-2.9-.3-4-.8-4.8ZM27 31h7v2h-7Z" />
  </g>,
  "site-whale": <g stroke="none" transform="scale(0.66666667)">
    <path fill={main} d="M3.2 18c2.8.1 4.6 1.5 5.4 3.1C11.1 14.8 16 12 22 12c7.4 0 11.4 4.5 11.5 10.1-1.1 5.5-6.8 9.2-14.5 9.2-6.9 0-11.2-2.5-13.5-6.6C3.8 23.3 2.9 20.8 3.2 18Z" />
    <path fill={accent} d="M8.2 23.6c-4.5-.2-6.7-3.4-6.5-7.4 2.8.8 4.2 1.8 5 3.4.6-2.9 2.6-4.8 5.5-5.4.3 4.7-1 7.2-4 9.4Zm9.8-14c-3-1.2-4.5-3.3-3.3-5.2C16.4 2 19 5.1 18 9.6Zm2.5.7c-.2-3 1.5-5.1 3.4-4.4 2.4 1.3-.1 4-3.4 4.4Z" />
    <circle cx="26.1" cy="20" r="1.55" fill={detail} />
  </g>,
  "site-sprout": <g stroke="none" transform="scale(0.66666667)">
    <path fill={accent} d="M16.7 14C11 13.6 8.1 9.8 8.1 5.8c5.3-.6 9.7 1.1 10.5 6.1C19.2 5.7 23.1 2.8 29 3c-.4 6.9-5.1 10.3-10.3 10.6Z" />
    <path fill={main} d="M18 12c8.5 0 13 5.9 13 12.8 0 3.6-1.8 5.1-4.9 5.9.5 1.6-.4 2.7-2.4 2.7-1.9 0-2.9-.7-3.3-2.1h-5.2c-.8 1.6-2 2.3-3.9 2-1.7-.3-2.2-1.3-1.7-2.7C6.4 30 5 28.2 5 25c0-7.6 4.7-13 13-13Z" />
    <g fill={detail}>
      <ellipse cx="13" cy="22.5" rx="1.45" ry="2.25" />
      <ellipse cx="23" cy="22.5" rx="1.45" ry="2.25" />
    </g>
  </g>,
  "site-podcast": <g stroke="none" transform="scale(0.66666667)">
    <g fill="none" strokeLinecap="round" strokeWidth="4.2">
      <path stroke={main} d="M9.1 28.8A14 14 0 1 1 30.7 12" />
      <path stroke={accent} d="M31.6 19.5a14 14 0 0 1-14.8 12.3" />
      <path stroke={accent} d="M10 20a8.4 8.4 0 0 1 11.8-9.2" />
    </g>
    <path fill={main} d="M15.8 14c0-.9.7-1.2 1.4-.8l7 4.1c.7.4.7 1.1 0 1.5l-7 4.2c-.7.4-1.4 0-1.4-.8Z" />
  </g>,
  "site-workbench": <>
    <rect x="3" y="4" width="7" height="7" rx="1.6" />
    <rect x="3" y="14" width="7" height="7" rx="1.6" />
    <rect x="13" y="14" width="7" height="7" rx="1.6" />
    <rect x="13.8" y="3.2" width="6.8" height="6.8" rx="1.45" transform="rotate(12 17.2 6.6)" fill={accent} stroke="none" />
  </>,
  "site-docs": <>
    <path d="M12 7C9.5 5.3 6.2 4.6 3 5v14c3.2-.4 6.5.3 9 2 2.5-1.7 5.8-2.4 9-2V5c-3.2-.4-6.5.3-9 2Zm0 0v14" />
    <path d="M15 4.4 18.8 3.5v7.9l-1.9-1.1-1.9 2Z" fill={accent} stroke="none" />
  </>,
  "site-tools": <>
    <rect x="2.5" y="4" width="19" height="16" rx="3" />
    <path d="m7 9 3.4 3L7 15" />
    <path d="M13.2 15.3h4" stroke={accent} />
  </>,
  "site-portfolio": <>
    <path d="M11.5 5.5H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V13" />
    <path d="m5.5 17.5 5-8 3.8 5 1.7-2.3 3.2 5.3Z" fill="var(--ci-site-outline)" stroke="none" />
    <circle cx="18.2" cy="6.4" r="3.3" fill={accent} stroke="none" />
  </>,
};

export function WebsiteIconArtwork({ name }: { name: WebsiteIconName }) {
  return <g className={styles.motion} fill="none" stroke="var(--ci-site-outline)" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round">{marks[name]}</g>;
}
