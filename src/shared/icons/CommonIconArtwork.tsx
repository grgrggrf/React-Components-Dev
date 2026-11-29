import type { commonIconCatalog, CommonIconStyle } from "./commonIconCatalog";
import type { PriorityLevel } from "./CommonIcon.types";
import { isWebsiteIcon } from "./commonIconCatalog";
import { WebsiteIconArtwork } from "./WebsiteIconArtwork";
import styles from "./CommonIcon.module.css";

// 商务图形基于 Lucide SVG，来源及 ISC/MIT 许可见同目录 LICENSE.lucide。
const gear = "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915";
const bell = "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326";
const thumbUp = "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z";
const thumbDown = "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z";
const moon = "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401";
const book = "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z";
const eye = "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0";

/** 仅供本组件绘制小表情，坐标以表情中心为原点。 */
function Face({ x = 12, y = 12 }: { x?: number; y?: number }) {
  return <g transform={`translate(${x} ${y})`} fill="none" stroke="var(--ci-outline)" strokeWidth="0.8" strokeLinecap="round">
    <path d="M-2-1v.6M2-1v.6M-1.4 1q1.4 1.6 2.8 0" />
    <path d="M-3 .5h.5M2.5 .5H3" stroke="#ed8da0" />
  </g>;
}

const authMarks = {
  "eye-off": <><path d="m3 3 18 18M9 5.6a12 12 0 0 1 3-.4c5.8 0 9.7 6.8 9.7 6.8a18 18 0 0 1-3.1 3.8M6 6.6A19 19 0 0 0 2.3 12s3.9 6.8 9.7 6.8c2.1 0 3.8-.6 5.2-1.4M9.5 10.2a3 3 0 0 0 4.3 4.3" /></>,
  "log-in": <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5M3 12h12m-5-5 5 5-5 5" />,
  "user-plus": <><circle cx="9" cy="7" r="3.5" /><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2m3-14v7m-3.5-3.5h7" /></>,
  "send": <path d="m21 3-6.5 18-4.2-7.3L3 9.5 21 3Zm-10.7 10.7L21 3" />,
  "mail": <><rect x="2.5" y="4.5" width="19" height="15" rx="2.2" /><path d="m3.2 6 8.8 7 8.8-7" /></>,
  "key": <><circle cx="8" cy="8" r="4.6" /><path d="m11.3 11.3 9 9 1.2-1.2v-3h-3v-3h-3" /></>,
  "smartphone": <><rect x="5.5" y="2" width="13" height="20" rx="2.5" /><path d="M10 5h4m-3 14h2" /></>,
  "shield-check": <><path d="m12 2 8 3.5v5.8c0 4.4-2.8 8-8 10.7-5.2-2.7-8-6.3-8-10.7V5.5Z" /><path d="m8.5 11.5 2.3 2.3 4.8-5" /></>,
  "circle-alert": <><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 3v.2" /></>,
  "triangle-alert": <><path d="M10.6 3.6a1.6 1.6 0 0 1 2.8 0l8 14.7a1.6 1.6 0 0 1-1.4 2.4H4a1.6 1.6 0 0 1-1.4-2.4Z" /><path d="M12 8v5m0 3v.2" /></>,
  "mountain": <><path d="m2 20 8-15 5 9 2-4 5 10Z" /><path d="m8 9 2 2 2-2" /></>,
  "umbrella": <path d="M2 12a10 9 0 0 1 20 0c-2-1.6-3.5-1.6-5 0-1.8-1.6-3.5-1.6-5 0-1.8-1.6-3.5-1.6-5 0-1.5-1.6-3-1.6-5 0Zm10 0v6a2.5 2.5 0 0 0 5 0M12 2v1" />,
  "fish": <><path d="M2 12s3.6-6 9-6c3.4 0 5.6 2.2 7 4l4-3v10l-4-3c-1.4 1.8-3.6 4-7 4-5.4 0-9-6-9-6Z" /><circle cx="7.5" cy="11" r=".7" /></>,
};

function isAuthMark(name: string): name is keyof typeof authMarks {
  return Object.prototype.hasOwnProperty.call(authMarks, name);
}

const taskMarks = {
  milestone: <>
    <path d="M2.5 15.5h6m7 0h6" />
    <path d="m12 5.5 5.8 6.7-5.8 6.3-5.8-6.3Z" />
    <path d="M12 3v2" />
  </>,
  dependency: <>
    <rect x="2.5" y="3" width="9" height="5.5" rx="1.5" />
    <path d="M6.5 9v4.5a2 2 0 0 0 2 2h4m-2.3-2.3 2.4 2.3-2.4 2.3" />
    <rect x="15.5" y="12.5" width="6.2" height="6" rx="1.5" />
  </>,
  blocked: <>
    <path d="m8.1 2.7 7.8 0 5.4 5.4v7.8l-5.4 5.4H8.1l-5.4-5.4V8.1Z" />
    <path d="M7.7 12h8.6" strokeWidth="2.6" />
  </>,
};

/** SVG 内部图形：卡通使用彩色填充，商务保留清晰的线框轮廓。 */
export function CommonIconArtwork({ entry, selected, visualStyle, level = "normal" }: {
  entry: (typeof commonIconCatalog)[number]; selected: boolean; visualStyle: CommonIconStyle; level?: PriorityLevel;
}) {
  if ("src" in entry) {
    const src = !selected && "unselectedSrc" in entry ? entry.unselectedSrc : entry.src;
    return <image className={styles.character} href={src} width="24" height="24" />;
  }
  const { name } = entry;
  if (name === "circle-info" || name === "circle-x") return (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      {name === "circle-info" ? <path d="M12 11v5m0-8v.1" /> : <path d="m9 9 6 6m0-6-6 6" />}
    </g>
  );
  if (name === "award" || name === "users") return (
    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {name === "award" ? <><path d="m7.5 13-2 8 4-1.8 2 2.4 1-6m1-.5 1.8 6.3 1.8-2.4 3.8 1.7-2.5-8" /><circle cx="12" cy="8.5" r="6" /></> :
        <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20v-1.5a6.5 6.5 0 0 1 13 0V20m.3-15a3.3 3.3 0 0 1 0 6.4m2 2.4a5 5 0 0 1 3.7 4.8V20" /></>}
    </g>
  );
  if (isAuthMark(name)) return (
    <g className={styles.motion} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{authMarks[name]}</g>
  );
  if (isWebsiteIcon(name)) return <WebsiteIconArtwork name={name} />;
  if (name === "star" || name === "leaf" || name === "rocket") {
    const cartoon = visualStyle === "cartoon";
    return <g className={styles.motion} stroke={cartoon ? "var(--ci-outline)" : "currentColor"}
      strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" fill={cartoon ? "currentColor" : "none"}>
      {name === "star" && <path d="m12 2.5 3 6.1 6.7 1-4.9 4.7 1.2 6.7-6-3.2-6 3.2 1.2-6.7-4.9-4.7 6.7-1Z" />}
      {name === "leaf" && <><path d="M5 17C1 8 10 4 21 3c0 12-6 19-14 15" /><path d="M3 21 15 9" /></>}
      {name === "rocket" && <><path d="M8 14C10 7 15 3 21 3c0 7-4 12-11 14Z" /><circle cx="16" cy="8" r="1.6" /><path d="m9 10-4 1-2 4 5-1m6 2-1 4-4 2 1-5M6 17l-3 4 4-2" /></>}
    </g>;
  }
  if (name === "priority") return <g className={styles.taskMark} fill="currentColor">
    <rect x="2.25" y="13.5" width="4.5" height="7.5" rx="1.5" />
    <rect x="9.75" y="9" width="4.5" height="12" rx="1.5" opacity={level === "low" ? 0.25 : 1} />
    <rect x="17.25" y="3" width="4.5" height="18" rx="1.5" opacity={level === "high" ? 1 : 0.25} />
  </g>;
  if (name === "milestone" || name === "dependency" || name === "blocked") return (
    <g className={styles.taskMark} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{taskMarks[name]}</g>
  );
  if (visualStyle === "business") {
    const artwork = {
      search: <><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></>,
      settings: <><path d={gear} /><circle cx="12" cy="12" r="3" /></>,
      plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
      minus: <path d="M5 12h14" />,
      close: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
      home: <><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
      user: <><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
      bell: <><path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d={bell} /></>,
      copy: <><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>,
      microphone: <><path d="M12 19v3M19 10v2a7 7 0 0 1-14 0v-2" /><rect x="9" y="2" width="6" height="13" rx="3" /></>,
      "arrow-up": <><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></>,
      "arrow-down": <><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>,
      "chevron-down": <path d="M5 8.5 12 15.5 19 8.5" />,
      "back-top": <path d="M4 4h16M12 20V8m-6 6 6-6 6 6" />,
      "menu-direction": <path d="M3 9h17l-4-4M21 15H4l4 4" />,
      "customer-service": <><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="12" width="5" height="8" rx="2" /><rect x="16" y="12" width="5" height="8" rx="2" /></>,
      unlock: <><path d="M8 11V7a4 4 0 0 1 8 0" /><rect x="5" y="11" width="14" height="10" rx="2" /></>,
      lock: <><path d="M7.5 10.5v-3a4.5 4.5 0 0 1 9 0v3" /><rect x="4.5" y="10.5" width="15" height="10.5" rx="3" /></>,
      speaker: <>
        <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
        <g className={styles.waves}><path d="M16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728" /></g>
      </>,
      download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><g className={styles.transfer}><path d="M12 15V3m-5 7 5 5 5-5" /></g></>,
      plugin: <path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />,
      timer: <><path d="M10 2h4" /><circle cx="12" cy="14" r="8" /><path className={styles.hand} d="m12 14 3-3" /></>,
      image: <><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></>,
      upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><g className={styles.transfer}><path d="M12 3v12m5-7-5-5-5 5" /></g></>,
      edit: <><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></>,
      trash: <><path d="M10 11v6M14 11v6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
      refresh: <><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5" /></>,
      heart: <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />,
      folder: <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />,
      file: <><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M10 9H8M16 13H8M16 17H8" /></>,
      check: <path d="M20 6 9 17l-5-5" />,
      "arrow-left": <><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>,
      "arrow-right": <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
      menu: <path d="M4 5h16M4 12h16M4 19h16" />,
      "thumbs-up": <><path d={thumbUp} /><path d="M7 10v12" /></>,
      "thumbs-down": <><path d={thumbDown} /><path d="M17 14V2" /></>,
      play: <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />,
      pause: <><rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" /></>,
      stop: <rect x="3" y="3" width="18" height="18" rx="2" />,
      "skip-forward": <><path d="M21 4v16" /><path d="M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" /></>,
      fullscreen: <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />,
      captions: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 15h4M15 15h2M7 11h2M13 11h4" /></>,
      share: <><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" /><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /></>,
      cart: <><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25" /><circle cx="18" cy="20" r="2" /><circle cx="8" cy="20" r="2" /></>,
      "shopping-bag": <><path d="M16 10a4 4 0 0 1-8 0M3.103 6.034h17.794M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" /></>,
      tag: <><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" /></>,
      gift: <><path d="M12 7v14M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5" /><rect x="3" y="7" width="18" height="4" rx="1" /></>,
      "credit-card": <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 14h2" /></>,
      receipt: <><path d="M4 2 6 3l2-1 2 1 2-1 2 1 2-1 2 1 2-1v20l-2-1-2 1-2-1-2 1-2-1-2 1-2-1-2 1ZM12 17V7M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" /></>,
      truck: <><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /></>,
      "book-open": <><path d={book} /><path d="M12 5v16" /></>,
      bookmark: <path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />,
      chapters: <path d="M11 5h10M11 12h10M11 19h10M4 4h1v5M4 9h2M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />,
      moon: <path d={moon} />,
      sun: <><circle cx="12" cy="12" r="4" /><path className={styles.rays} d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>,
      font: <path d="M12 4v16M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2M9 20h6" />,
      eye: <><path d={eye} /><circle cx="12" cy="12" r="3" /></>,
      // 历史记录使用本地绘制的时钟与回转箭头。
      history: <><path d="M3 10a9 9 0 1 1 1.3 7M3 4v6h6M12 7v5l3 2" /></>,
      // 本批视频补充图形为本地绘制，仍沿用统一的线框、描边和动画参数。
      "playback-speed": <><path d="M4 20a10 10 0 1 1 16 0ZM5 13h2M7 7l1.5 1.5M12 4v2M17 7l-1.5 1.5M17 13h2" /><path className={styles.speedNeedle} d="m12 15 4-5" /><circle cx="12" cy="15" r="1" /></>,
      hot: <><path d="M12 2q6 5 4 10 3-1 3-5 6 8 1 13-3 3-8 2-9-1-8-9 0-4 4-7-1 5 2 6 4-4 2-10Z" /><path d="M12 13q6 5 1 8-6 0-1-8Z" /></>,
      quality: <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M6 9v6M10 9v6M6 12h4M14 9v6h2q3 0 3-3t-3-3Z" strokeWidth="1.4" /></>,
      danmaku: <><path d="M5 3h14q3 0 3 3v10q0 3-3 3H9l-5 3v-3q-2 0-2-3V6q0-3 3-3Z" /><g className={styles.comments}><path d="M6 8h4M13 8h5M7 13h10" /></g></>,
      "picture-in-picture": <><rect x="2" y="3" width="20" height="17" rx="2" /><path d="m5 6 4 4M5 10h4V6" /><rect className={styles.miniWindow} x="12" y="11" width="8" height="7" rx="1" /></>,
      repeat: <><path d="M4 10V7q0-2 2-2h14m-4-3 4 3-4 3M20 14v3q0 2-2 2H4m4-3-4 3 4 3" /></>,
      playlist: <><path d="M3 5h17M3 10h11M3 15h7M3 20h7" /><path d="m15 13 7 4.5-7 4.5Z" /></>,
      mute: <><path d="M3 8h4l6-5v18l-6-5H3ZM17 9l5 6M22 9l-5 6" /></>,
      // 按行业补充的本地图形，使用同一套颜色、尺寸和描边接口。
      "ai-chip": <><rect x="5" y="5" width="14" height="14" rx="2" /><path d="M8 2v3M12 2v3M16 2v3M8 19v3M12 19v3M16 19v3M2 8h3M2 12h3M2 16h3M19 8h3M19 12h3M19 16h3" /><rect className={styles.waves} x="9" y="9" width="6" height="6" rx="1" /></>,
      "neural-network": <><path d="m5 5 7 7-7 7M19 5l-7 7 7 7M12 4v8M12 12v8" /><g className={styles.waves}><circle cx="5" cy="5" r="2" /><circle cx="19" cy="5" r="2" /><circle cx="12" cy="12" r="2.5" /><circle cx="5" cy="19" r="2" /><circle cx="19" cy="19" r="2" /><circle cx="12" cy="3" r="1" /><circle cx="12" cy="21" r="1" /></g></>,
      "ai-chat": <><path d="M5 4h14q3 0 3 3v10q0 3-3 3H9l-5 2v-2q-2 0-2-3V7q0-3 3-3Z" /><rect x="6" y="8" width="12" height="8" rx="2" /><path d="M12 8V6M9 11v1M15 11v1M10 14h4" /></>,
      "magic-wand": <><path d="m3 18 12-12 3 3L6 21ZM12 9l3 3M19 2v4M17 4h4M4 4v4M2 6h4M20 15v4M18 17h4" /></>,
      sparkles: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM3 2v4M1 4h4M21 18v4M19 20h4" /></>,
      "comic-book": <><rect x="3" y="2" width="18" height="20" rx="2" /><path d="M7 2v20M10 6h7v6h-7ZM10 16h7M10 19h4M13 6v6" /></>,
      "speech-bubble": <><path d="M12 3C0 3-1 17 7 19l-2 3 7-2c13 0 13-17 0-17Z" /><path d="M7 9h10M7 13h7" /></>,
      "comic-panels": <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M10 3v18M10 11h12M5 7h2M14 15h5" /></>,
      bookshelf: <><path d="M2 21h20M4 4h4v14H4ZM8 7h4v11H8ZM13 5l4-1 4 13-4 1ZM5 7h2M9 10h2" /></>,
      crown: <><path d="m3 6 4 5 5-8 5 8 4-5-2 12H5ZM5 21h14" /></>,
      palette: <><path d="M12 2a10 10 0 1 0 1 20q3 0 2-3l-1-2q0-2 3-2h3q3 0 2-5Q20 2 12 2Z" /><circle cx="7" cy="8" r="1" /><circle cx="12" cy="6" r="1" /><circle cx="17" cy="9" r="1" /><circle cx="6" cy="14" r="1" /></>,
      paintbrush: <><path d="m9 14 9-11q2-2 3 0 1 1-1 3L12 17ZM9 14l3 3q-1 5-9 5 3-2 2-4-1-3 4-4Z" /></>,
      "pen-tool": <><path d="m12 2 8 14-8 6-8-6ZM12 2v10M4 16h5M15 16h5" /><circle cx="12" cy="14" r="2" /></>,
      layers: <><path d="m12 2 10 5-10 5L2 7ZM2 12l10 5 10-5M2 17l10 5 10-5" /></>,
      crop: <><path d="M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14M10 10h4v4" /></>,
      car: <><path d="m4 9 2-5h12l2 5M3 9h18v9H3ZM3 18v3h3v-3M18 18v3h3v-3M6 13h2M16 13h2M9 16h6" /></>,
      "steering-wheel": <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="3" /><path d="M2 10h7M15 10h7M10 15l-1 7M14 15l1 7M5 8a8 8 0 0 1 14 0" /></>,
      fuel: <><path d="M3 22V4q0-2 2-2h7q2 0 2 2v18M1 22h15M14 11h2q2 0 2 2v4q0 3 3 2V9l-4-4M19 7v4h2" /><rect x="6" y="5" width="5" height="5" rx="1" /></>,
      charging: <><rect x="2" y="6" width="18" height="14" rx="2" /><path d="M20 10h2v6h-2" /><path className={styles.waves} d="m12 8-5 6h4l-1 4 6-7h-5Z" /></>,
      parking: <><rect x="3" y="2" width="18" height="20" rx="3" /><path d="M9 18V6h4a4 4 0 0 1 0 8H9" /></>,
    };
    return <g className={styles.motion} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{artwork[name]}</g>;
  }

  const main = "currentColor";
  // 齿轮只转动外圈，让中心表情保持朝上。
  if (name === "settings") return <g stroke="var(--ci-outline)" strokeWidth="1.2" strokeLinejoin="round">
    <path className={styles.motion} d={gear} fill={main} />
    <circle cx="12" cy="12" r="4.8" fill="#fff7df" /><Face />
  </g>;

  const artwork = {
    search: <>
      <path d="m15 15 5.5 5.5" strokeWidth="4" /><path d="m15 15 5.5 5.5" stroke={main} strokeWidth="2" />
      <circle cx="9.5" cy="9.5" r="6.8" fill={main} /><path d="M5 8q.4-3 3.5-3.5" stroke="white" strokeWidth="1.4" /><Face x={9.5} y={10} />
    </>,
    plus: <><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z" fill={main} /><Face /></>,
    minus: <><rect x="3" y="8" width="18" height="8" rx="3.5" fill={main} /><Face /></>,
    close: <><rect x="3" y="3" width="18" height="18" rx="6" fill={main} /><path d="m8 8 8 8M16 8l-8 8" strokeWidth="2.4" /><path d="M5.5 15.5h1M17.5 15.5h1" stroke="white" /></>,
    home: <><path d="M4 10v10h16V10" fill="#fff1d8" /><path d="m2 11 10-8 10 8-2 2-8-6-8 6Z" fill={main} /><path d="M9 20v-5h6v5" fill={main} /><path d="M6.5 12v1M17.5 12v1" /><path d="M11 9q1 1.5 2 0" fill="none" /></>,
    user: <><path d="M3.5 21v-2a6 6 0 0 1 6-5h5a6 6 0 0 1 6 5v2Z" fill={main} /><circle cx="12" cy="7.5" r="5" fill="#ffe5c4" /><path d="M7.2 6.3Q8 1.5 12 2.5q4-.2 4.8 3.8-3.5-.1-5-2-1 2-4.6 2Z" fill={main} /><Face x={12} y={8} /></>,
    bell: <><circle cx="12" cy="19" r="2.5" fill={main} /><path d={bell} fill={main} /><path d="M8 8q0-3 3-3" stroke="white" /><Face x={12} y={11} /></>,
    copy: <><rect x="3" y="2" width="13" height="15" rx="3" fill="#fff3db" /><rect x="8" y="7" width="13" height="15" rx="3" fill={main} /><path d="M11 10h7" stroke="white" /><Face x={14.5} y={15} /></>,
    microphone: <><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /><rect x="8" y="2" width="8" height="13" rx="4" fill={main} /><path d="M10 5h4" stroke="white" /><Face x={12} y={10} /></>,
    "arrow-up": <><path d="m12 3 9 9h-6v9H9v-9H3Z" fill={main} /><Face x={12} y={11} /></>,
    "arrow-down": <><path d="M9 3h6v9h6l-9 9-9-9h6Z" fill={main} /><Face x={12} y={13} /></>,
    "chevron-down": <path d="M3 8.5 6.5 5 12 10.5 17.5 5 21 8.5 12 17.5Z" fill={main} />,
    "back-top": <><path d="M3 3h18v2H3Zm9 4 8 8h-5v6H9v-6H4Z" fill={main} /><Face x={12} y={13} /></>,
    "menu-direction": <path d="M3 7h12V3l6 5-6 5V9H3Zm18 10H9v4l-6-5 6-5v4h12Z" fill={main} />,
    "customer-service": <><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="12" width="5" height="8" rx="2" fill={main} /><rect x="16" y="12" width="5" height="8" rx="2" fill={main} /><Face x={12} y={13} /></>,
    unlock: <><path d="M8 11V7a4 4 0 0 1 8 0" /><rect x="5" y="11" width="14" height="10" rx="2" fill={main} /><Face x={12} y={15} /></>,
    lock: <><path d="M7.5 10.5v-3a4.5 4.5 0 0 1 9 0v3" /><rect x="4.5" y="10.5" width="15" height="10.5" rx="3" fill={main} /><Face x={12} y={15} /></>,
    speaker: <><path d="M3 8h4l6-5v18l-6-5H3Z" fill={main} /><path d="M7 8v8" /><path d="M9 10v.6M11.5 10v.6M9.5 13q1 1 2 0" strokeWidth=".8" /><g className={styles.waves}><path d="M17 9q3 3 0 6M20 6q5 6 0 12" stroke={main} strokeWidth="1.8" /></g></>,
    download: <><path d="M3 15v5q0 2 2 2h14q2 0 2-2v-5" fill={main} /><path d="M9 18v.5M15 18v.5M10.5 20q1.5 1 3 0" strokeWidth=".8" /><g className={styles.transfer}><path d="M10 2h4v7h4l-6 6-6-6h4Z" fill={main} /></g></>,
    plugin: <><path d="M3 8h6V5a3 3 0 0 1 6 0v3h6v5h-3a3 3 0 0 0 0 6h3v3H3v-6h3a3 3 0 0 0 0-6H3Z" fill={main} /><Face x={12} y={15} /></>,
    timer: <><path d="M9 2h6M12 2v4M18 6l2-2" strokeWidth="2" /><circle cx="12" cy="14" r="8" fill={main} /><circle cx="12" cy="14" r="5.8" fill="#fff7df" /><path d="M8 14v.5M16 14v.5M10.5 17q1.5 1.5 3 0" strokeWidth=".8" /><path className={styles.hand} d="M12 14v-4" strokeWidth="1.3" /><circle cx="12" cy="14" r=".7" fill="var(--ci-outline)" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="3" fill={main} /><circle cx="8" cy="8" r="2" fill="#ffdf84" /><path d="m4 19 5-6 4 3 4-5 4 8v2H4Z" fill="#b4dfbb" /><path d="M10 6h7" stroke="white" /><Face x={12} y={18} /></>,
    upload: <><path d="M3 15v5q0 2 2 2h14q2 0 2-2v-5" fill={main} /><path d="M9 18v.5M15 18v.5M10.5 20q1.5 1 3 0" strokeWidth=".8" /><g className={styles.transfer}><path d="m12 2 6 6h-4v7h-4V8H6Z" fill={main} /></g></>,
    edit: <><path d="m4 15 11-11 5 5L9 20l-7 2Z" fill={main} /><path d="m15 4 2-2q1-1 2 0l3 3q1 1 0 2l-2 2Z" fill="#f4b6c4" /><path d="m4 15 5 5-7 2Z" fill="#ffe8c5" /><path d="m2 22 2.5-.8L2.8 19.5Z" fill="var(--ci-outline)" /><path d="m7 14 7-7" stroke="white" /></>,
    trash: <><path d="m5 7 1 13q0 2 2 2h8q2 0 2-2l1-13" fill={main} /><path d="M3 7h18V4H3ZM9 4V2h6v2" fill={main} /><Face x={12} y={13} /><path d="M10 18v1M14 18v1" /></>,
    refresh: <><circle cx="12" cy="12" r="5" fill="#fff7df" /><path d="M3 10a9 9 0 0 1 16-4l2-2v7h-7l3-3a6 6 0 0 0-11 2ZM21 14a9 9 0 0 1-16 4l-2 2v-7h7l-3 3a6 6 0 0 0 11-2Z" fill={main} /><Face /></>,
    heart: <><path d="M12 21 3.5 13Q-1 6 5 3.5q4-2 7 2.5 3-4.5 7-2.5 6 2.5 1.5 9.5Z" fill={main} /><path d="M5 6q2-1.5 3 .5" stroke="white" /><Face x={12} y={12} /></>,
    folder: <><path d="M2 6q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2Z" fill={main} /><path d="M2 10h20v9q0 2-2 2H4q-2 0-2-2Z" fill="#ffedc6" /><Face x={12} y={15} /></>,
    file: <><path d="M5 2h9l6 6v12q0 2-2 2H6q-2 0-2-2V4q0-2 1-2Z" fill={main} /><path d="M14 2v6h6" fill="#fff5de" /><Face x={12} y={13} /><path d="M8 18h8M8 20h5" stroke="white" /></>,
    check: <><circle cx="12" cy="12" r="10" fill={main} /><path d="m6.5 12 3.5 3.5 7.5-7.5" strokeWidth="2.8" /><path d="M5 15.5h1M17.5 15.5h1" stroke="#f4a1ad" /></>,
    "arrow-left": <><path d="m3 12 9-9v6h9v6h-9v6Z" fill={main} /><Face x={12} y={12} /></>,
    "arrow-right": <><path d="m21 12-9 9v-6H3V9h9V3Z" fill={main} /><Face x={12} y={12} /></>,
    menu: <><rect x="3" y="3" width="18" height="4" rx="2" fill={main} /><rect x="3" y="10" width="18" height="4" rx="2" fill={main} /><rect x="3" y="17" width="18" height="4" rx="2" fill={main} /><path d="M6 5h1M6 12h1M6 19h1" stroke="white" /></>,
    "thumbs-up": <><path d={thumbUp} fill={main} /><path d="M7 10v12" /><Face x={14} y={16} /><circle cx="4.5" cy="19" r=".5" fill="white" /></>,
    "thumbs-down": <><path d={thumbDown} fill={main} /><path d="M17 14V2" /><path d="M8 6v.5M12 6v.5M8.5 10q1.5-2 3 0" /><circle cx="19.5" cy="5" r=".5" fill="white" /></>,
    play: <><path d="M5 5q0-3 3-1l12 7q2 1 0 2L8 20q-3 1-3-1Z" fill={main} /><Face x={11} y={12} /></>,
    pause: <><rect x="4" y="3" width="6" height="18" rx="3" fill={main} /><rect x="14" y="3" width="6" height="18" rx="3" fill={main} /><path d="M6 10v1M8 10v1M16 10v1M18 10v1M6 14q1 1 2 0M16 14q1 1 2 0" strokeWidth=".8" /></>,
    stop: <><rect x="3" y="3" width="18" height="18" rx="5" fill={main} /><Face /><path d="M6 6h3" stroke="white" /></>,
    "skip-forward": <><path d="M3 5q0-2 2-1l12 7q2 1 0 2L5 20q-2 1-2-1Z" fill={main} /><rect x="19" y="4" width="3" height="16" rx="1.5" fill={main} /><Face x={9} y={12} /></>,
    fullscreen: <><rect x="5" y="5" width="14" height="14" rx="4" fill={main} /><path d="M8 2H2v6M16 2h6v6M2 16v6h6M22 16v6h-6" strokeWidth="1.8" /><Face /></>,
    captions: <><rect x="2" y="4" width="20" height="16" rx="4" fill={main} /><rect x="5" y="7" width="14" height="10" rx="2" fill="#fff6de" /><path d="M7 10h3M13 10h4M7 14h6M16 14h1" strokeWidth="1.4" /></>,
    share: <><path d="m7 11 9-5M7 13l9 5" strokeWidth="2" /><circle cx="6" cy="12" r="4" fill={main} /><circle cx="18" cy="5" r="3.5" fill="#ffe2b0" /><circle cx="18" cy="19" r="3.5" fill={main} /><path d="M4.5 11v.5M7 11v.5M5 13q1 1 2 0" strokeWidth=".7" /></>,
    cart: <><path d="M2 3h3l3 14h12M6 6h16l-2 8H8" fill={main} /><circle cx="9" cy="20" r="2" fill="#fff0cc" /><circle cx="19" cy="20" r="2" fill="#fff0cc" /><Face x={14} y={10} /></>,
    "shopping-bag": <><path d="M4 6h16l1 14q0 2-2 2H5q-2 0-2-2Z" fill={main} /><path d="M8 8V6a4 4 0 0 1 8 0v2" strokeWidth="1.8" /><Face x={12} y={15} /></>,
    tag: <><path d="M3 3h9l10 10-9 9L3 12Z" fill={main} /><circle cx="7" cy="7" r="1.5" fill="#fff6dd" /><Face x={13} y={14} /></>,
    gift: <><rect x="4" y="9" width="16" height="12" rx="2" fill={main} /><rect x="2" y="6" width="20" height="4" rx="1.5" fill="#ffe3a5" /><path d="M12 6Q4-2 5 4q0 3 7 2Q20-2 19 4q0 3-7 2M12 6v15" /><path d="M7 14v1M17 14v1M10 17q2 2 4 0" strokeWidth=".9" /></>,
    "credit-card": <><rect x="2" y="4" width="20" height="16" rx="4" fill={main} /><path d="M2 8h20v3H2Z" fill="#fff1c9" /><rect x="5" y="14" width="4" height="3" rx="1" fill="#f7d47c" /><Face x={16} y={15} /></>,
    receipt: <><path d="M4 2 7 4l3-2 3 2 3-2 4 2v18l-3-2-3 2-3-2-3 2-4-2Z" fill={main} /><Face x={12} y={9} /><path d="M7 14h10M7 17h6" stroke="white" strokeWidth="1.5" /></>,
    truck: <><rect x="2" y="4" width="12" height="14" rx="2" fill={main} /><path d="M14 9h4l4 5v4h-8Z" fill="#ffdf9e" /><path d="M16 10v4h5" fill="#e7f5fc" /><circle cx="7" cy="18" r="2.5" fill="#fff3d8" /><circle cx="18" cy="18" r="2.5" fill="#fff3d8" /><Face x={8} y={10} /></>,
    "book-open": <><path d={book} fill={main} /><path d="M12 5v16" /><path d="M5 7h4M5 10h4M15 7h4M15 10h4" stroke="white" /><path d="M7 14v.5M17 14v.5M10 17q2 2 4 0" strokeWidth=".9" /></>,
    bookmark: <><path d="M5 3q0-1 2-1h10q2 0 2 1v19l-7-4-7 4Z" fill={main} /><path d="M8 5h8" stroke="white" /><Face x={12} y={11} /></>,
    chapters: <><rect x="2" y="2" width="20" height="20" rx="4" fill={main} /><path d="M9 6h9M9 12h9M9 18h9" stroke="#fff8e7" strokeWidth="1.8" /><circle cx="6" cy="6" r="1" fill="#fff8e7" /><circle cx="6" cy="12" r="1" fill="#fff8e7" /><circle cx="6" cy="18" r="1" fill="#fff8e7" /></>,
    moon: <><path d={moon} fill={main} /><path d="M6 11q1 1 2 0M7 15q2 1 3-1" /><path d="m18 2 .7 2.3L21 5l-2.3.7L18 8l-.7-2.3L15 5l2.3-.7Z" fill="#ffe398" /></>,
    sun: <><g className={styles.rays}><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" strokeWidth="1.8" /></g><circle cx="12" cy="12" r="6" fill={main} /><Face /></>,
    font: <><rect x="2" y="2" width="20" height="20" rx="5" fill={main} /><path d="M6 8V6h12v2M12 6v12M9 18h6" stroke="#fff8df" strokeWidth="2" /></>,
    eye: <><path d={eye} fill="#fff9e5" /><circle cx="12" cy="12" r="5" fill={main} /><circle cx="12" cy="12" r="2" fill="var(--ci-outline)" /><circle cx="13" cy="10.5" r="1" fill="white" stroke="none" /></>,
    history: <><circle cx="13" cy="12" r="9" fill={main} /><circle cx="13" cy="12" r="6" fill="#fff7df" /><path d="M13 8v4l3 2M2 4v6h6" strokeWidth="1.5" /></>,
    "playback-speed": <><path d="M4 20a10 10 0 1 1 16 0Z" fill={main} /><path d="M6 12a6 6 0 0 1 12 0" stroke="#fff6d9" strokeWidth="2" /><path className={styles.speedNeedle} d="m12 15 4-5" strokeWidth="1.6" /><circle cx="12" cy="15" r="1" fill="#fff6d9" /><path d="M9 18q3 2 6 0" /></>,
    hot: <><path d="M12 2q6 5 4 10 3-1 3-5 6 8 1 13-3 3-8 2-9-1-8-9 0-4 4-7-1 5 2 6 4-4 2-10Z" fill={main} /><path d="M12 12q7 6 1 9-7 0-1-9Z" fill="#ffe28c" /><Face x={12} y={16} /></>,
    quality: <><rect x="2" y="4" width="20" height="16" rx="5" fill={main} /><path d="M6 9v6M10 9v6M6 12h4M14 9v6h2q3 0 3-3t-3-3Z" stroke="#fff8dc" strokeWidth="1.6" /><path d="M6 6h3" stroke="white" /></>,
    danmaku: <><path d="M5 3h14q3 0 3 3v10q0 3-3 3H9l-5 3v-3q-2 0-2-3V6q0-3 3-3Z" fill={main} /><g className={styles.comments}><path d="M6 7h4M13 7h5" stroke="#fff8df" strokeWidth="1.6" /></g><Face x={12} y={13} /></>,
    "picture-in-picture": <><rect x="2" y="3" width="20" height="17" rx="3" fill="#fff3dc" /><path d="m5 6 4 4M5 10h4V6" /><g className={styles.miniWindow}><rect x="11" y="10" width="10" height="9" rx="2" fill={main} /><Face x={16} y={14.5} /></g></>,
    repeat: <><circle cx="12" cy="12" r="5" fill="#fff4d9" /><path d="M3 10V7q0-3 3-3h10V2l5 4-5 4V7H7q-1 0-1 1v2ZM21 14v3q0 3-3 3H8v2l-5-4 5-4v3h9q1 0 1-1v-2Z" fill={main} /><Face /></>,
    playlist: <><rect x="2" y="2" width="20" height="20" rx="4" fill={main} /><path d="M6 6h12M6 10h8M6 15h3M6 18h3" stroke="#fff8df" strokeWidth="1.5" /><path d="m14 13 6 4-6 4Z" fill="#fff3ce" /></>,
    mute: <><path d="M3 8h4l6-5v18l-6-5H3Z" fill={main} /><path d="M7 8v8M9 11v.5M11 11v.5M9.5 14h1.5" /><path d="m17 9 5 6m0-6-5 6" stroke="#e78291" strokeWidth="1.8" /></>,
    "ai-chip": <><path d="M8 2v3M12 2v3M16 2v3M8 19v3M12 19v3M16 19v3M2 8h3M2 12h3M2 16h3M19 8h3M19 12h3M19 16h3" /><rect x="5" y="5" width="14" height="14" rx="4" fill={main} /><rect className={styles.waves} x="8" y="8" width="8" height="8" rx="2" fill="#fff2d4" /><Face /></>,
    "neural-network": <><path d="m5 5 7 7-7 7M19 5l-7 7 7 7M12 4v16" /><g className={styles.waves} fill={main}><circle cx="5" cy="5" r="2.5" /><circle cx="19" cy="5" r="2.5" /><circle cx="5" cy="19" r="2.5" /><circle cx="19" cy="19" r="2.5" /><circle cx="12" cy="3" r="1.5" /><circle cx="12" cy="21" r="1.5" /></g><circle cx="12" cy="12" r="4.5" fill="#fff2cf" /><Face /></>,
    "ai-chat": <><path d="M5 3h14q3 0 3 3v11q0 3-3 3H9l-5 2v-2q-2 0-2-3V6q0-3 3-3Z" fill={main} /><rect x="5" y="8" width="14" height="9" rx="3" fill="#fff5de" /><path d="M12 8V6" /><circle cx="12" cy="5" r="1" fill="#ffe59e" /><Face x={12} y={12} /></>,
    "magic-wand": <><path d="m3 18 12-12 3 3L6 21Z" fill={main} /><path d="m12 9 3 3" /><path d="m19 1 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#ffe29b" /><path d="M4 3v4M2 5h4M20 15v4M18 17h4" stroke={main} /></>,
    sparkles: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" fill={main} /><Face /><path d="M3 2v4M1 4h4M21 18v4M19 20h4" stroke="#c39bdc" /></>,
    "comic-book": <><rect x="3" y="2" width="18" height="20" rx="3" fill={main} /><path d="M7 2v20" /><path d="m14 6 1 3 4 1-3 2 1 4-3-2-3 2 1-4-3-2 4-1Z" fill="#fff0ba" /><path d="M10 19h7" stroke="white" /></>,
    "speech-bubble": <><path d="M12 3C0 3-1 17 7 19l-2 3 7-2c13 0 13-17 0-17Z" fill={main} /><Face x={12} y={11} /><path d="M6 7h3" stroke="white" /></>,
    "comic-panels": <><rect x="2" y="3" width="20" height="18" rx="3" fill={main} /><path d="M10 3v18M10 11h12" /><path d="M13 5h6v3h-6Z" fill="#fff1d0" /><Face x={16} y={16} /><path d="M4 8h4M4 11h3" stroke="white" /></>,
    bookshelf: <><path d="M2 21h20" strokeWidth="2" /><rect x="3" y="3" width="5" height="15" rx="1" fill={main} /><rect x="8" y="6" width="5" height="12" rx="1" fill="#a5d2dc" /><path d="m14 5 4-1 4 13-4 1Z" fill="#f3b6b8" /><path d="M5 6h1M10 9h1M5 14h1M10 14h1" stroke="white" /></>,
    crown: <><path d="m3 6 4 5 5-8 5 8 4-5-2 12H5Z" fill={main} /><rect x="5" y="18" width="14" height="3" rx="1" fill="#f3afbc" /><Face x={12} y={13} /><circle cx="12" cy="3" r="1" fill="#fff1ce" /></>,
    palette: <><path d="M12 2a10 10 0 1 0 1 20q3 0 2-3l-1-2q0-2 3-2h3q3 0 2-5Q20 2 12 2Z" fill={main} /><circle cx="7" cy="8" r="1.5" fill="#f1a4ae" /><circle cx="12" cy="6" r="1.5" fill="#a5d5bb" /><circle cx="17" cy="9" r="1.5" fill="#a3bff0" /><Face x={8} y={16} /></>,
    paintbrush: <><path d="m9 14 9-11q2-2 3 0 1 1-1 3L12 17Z" fill={main} /><path d="m9 14 3 3q-1 5-9 5 3-2 2-4-1-3 4-4Z" fill="#f5bc9e" /><path d="M8 18q1 2-2 2" stroke="white" /><path d="m12 10 4 3" /></>,
    "pen-tool": <><path d="m12 2 8 14-8 6-8-6Z" fill={main} /><path d="M12 2v10M4 16h5M15 16h5" /><circle cx="12" cy="14" r="2" fill="#fff0ca" /><path d="M10 19h4" stroke="white" /></>,
    layers: <><path d="m2 16 10 6 10-6-10-5Z" fill="#f4d59d" /><path d="m2 11 10 6 10-6-10-5Z" fill="#c1b6e7" /><path d="m12 2 10 5-10 5L2 7Z" fill={main} /><path d="M9 6v.5M15 6v.5M11 8q1 1 2 0" strokeWidth=".8" /></>,
    crop: <><rect x="6" y="6" width="12" height="12" rx="2" fill={main} /><path d="M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14" strokeWidth="1.8" /><Face /></>,
    car: <><path d="m4 9 2-5h12l2 5" fill="#e9f7ff" /><rect x="2" y="9" width="20" height="10" rx="3" fill={main} /><path d="M4 19v3h3v-3M17 19v3h3v-3" fill="#73839b" /><path d="M5 12v1M19 12v1M9 16q3 2 6 0" /><path d="M8 6h3" stroke="white" /></>,
    "steering-wheel": <><circle cx="12" cy="12" r="10" fill={main} /><circle cx="12" cy="12" r="7" fill="#fff5df" /><path d="M2 10h20M10 14l-2 7M14 14l2 7" strokeWidth="2" /><circle cx="12" cy="12" r="4" fill={main} /><Face /></>,
    fuel: <><rect x="3" y="2" width="12" height="20" rx="3" fill={main} /><rect x="6" y="5" width="6" height="5" rx="1" fill="#e1f4fa" /><path d="M15 12h2v6q0 3 4 1V9l-4-4M19 7v4h2M1 22h16" /><Face x={9} y={16} /></>,
    charging: <><rect x="2" y="5" width="18" height="16" rx="3" fill={main} /><path d="M20 10h2v6h-2" fill="#f3d993" /><path className={styles.waves} d="m12 7-5 7h4l-1 5 6-8h-5Z" fill="#fff0ae" /></>,
    parking: <><rect x="3" y="2" width="18" height="20" rx="4" fill={main} /><path d="M9 18V6h4a4 4 0 0 1 0 8H9" stroke="#fff6df" strokeWidth="2" /><path d="M6 4h3" stroke="white" /></>,
  };
  return <g className={styles.motion} fill="none" stroke="var(--ci-outline)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">{artwork[name]}</g>;
}
