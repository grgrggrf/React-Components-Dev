import { showcaseCatalog } from "../../routes/showcaseCatalog";
import type { CommonIconName } from "../../uiComponents/CommonIcon";

// 入口沿用工作台清单。这里补充各场景常用操作，包括文字按钮和第三方控件的同义图标。
const actions: Record<string, readonly CommonIconName[]> = {
  "/language-switcher": ["globe", "languages", "check", "chevron-down", "map-pin"],
  "/text-translator": ["languages", "swap", "history", "star", "speaker", "copy", "edit", "close", "play", "pause", "send", "wifi-off"],
  "/qr-code": ["qr-code", "scan-line", "wifi-off", "smartphone", "timer", "refresh", "circle-check", "circle-alert",
    "external-link", "customer-service", "download", "copy", "share", "credit-card", "profile-card"],
  "/confirm-dialog": ["circle-help", "circle-alert", "send", "layers", "shield-check", "dependency", "credit-card",
    "reply", "stop", "log-in", "heart", "refresh", "edit", "trash", "folder", "close", "circle-check"],
  "/user-profile-card": ["user", "crown", "circle-check", "user-plus", "mutual", "users", "edit", "eye",
    "shield-check", "globe", "lock", "school", "calendar", "map-pin", "chat", "send", "report", "blocked",
    "external-link", "ellipsis", "plus", "check", "close", "chevron-left", "chevron-down", "refresh", "timer", "circle-alert"],
  "/chat": ["ai-chat", "customer-service", "user", "search", "send", "reply", "recall", "smile", "pin",
    "paperclip", "file", "image", "plus", "close", "ellipsis", "sidebar", "edit", "copy", "trash", "arrow-up",
    "arrow-down", "stop", "refresh", "thumbs-up", "thumbs-down", "settings"],
  "/comments": ["chat", "thumbs-up", "thumbs-down", "reply", "image", "smile", "send", "trash"],
  "/watermark": ["font", "image", "user", "layers", "lock"],
  "/avatar": ["users", "user-plus", "image", "upload", "crop", "refresh"],
  "/business-table": ["worksheet", "filter", "search", "edit", "file-text", "plus", "minus", "trash", "save",
    "copy", "printer", "download", "upload", "arrow-up", "arrow-down", "check", "settings", "layers", "database",
    "cart", "receipt", "users", "user", "user-plus", "credit-card", "file", "shield-check", "tv", "key",
    "book-open", "truck"],
  "/carousel": ["image", "tv", "play", "play-circle", "pause", "arrow-left", "arrow-right", "chevron-left",
    "chevron-right", "heart", "star", "segment", "sparkles"],
  "/browsing-history": ["search", "trash", "book-open", "comic-book", "play-square", "image", "file-text",
    "apps"],
  "/episodes": ["playlist", "check", "play", "skip-forward", "chevron-down"],
  "/video-player": ["pause", "skip-forward", "speaker", "mute", "fullscreen", "captions", "danmaku", "quality", "download", "lock",
    "settings", "playback-speed", "picture-in-picture", "playlist", "tv", "heart", "heart-filled", "star",
    "star-filled", "thumbs-up", "chat", "share", "eye-off", "smartphone", "refresh", "arrow-left",
    "timer", "circle-alert", "customer-service"],
  "/theme": ["moon", "palette"],
  "/icons": ["search", "copy", "eye", "eye-off", "paintbrush"],
  "/colors": ["palette", "paintbrush", "check", "copy", "heart-filled", "sun", "moon", "sliders"],
  "/sidebar": ["menu", "chevron-left", "chevron-right", "chevron-down", "home", "user", "settings"],
  "/": ["close", "plus", "chevron-left", "chevron-right", "ellipsis", "pin"],
  "/layout": ["apps", "layers", "desktop", "tablet", "smartphone", "align-left", "align-center", "align-right",
    "align-top", "resize-width", "resize-height", "divider", "drag-handle", "locate", "sliders", "undo", "redo",
    "code", "database", "circle-help", "image", "file-image", "copy", "edit", "trash", "eye", "eye-off", "lock",
    "unlock", "download", "upload", "menu", "search", "table", "bar-chart", "trend", "dashboard", "file-text",
    "form", "id-card", "font", "compass", "map-pin", "book-open", "play-circle", "user", "star", "chat",
    "speech-bubble", "shopping-bag", "cart", "log-in", "circle-check"],
  "/pagination": ["chevron-left", "chevron-right", "ellipsis", "chevron-down"],
  "/steps": ["check", "users", "upload", "rocket", "skip-forward", "arrow-left", "arrow-right"],
  "/scrollbar": ["star", "heart", "leaf", "rocket", "arrow-up", "arrow-down"],
  "/search": ["close", "microphone", "history", "hot"],
  "/auth": ["user", "user-plus", "lock", "unlock", "eye", "eye-off", "mail", "key", "smartphone", "shield-check",
    "send", "circle-alert", "triangle-alert", "check", "refresh", "mountain", "umbrella", "fish"],
  "/dropdown": ["chevron-up", "check", "search", "close"],
  "/rating": ["heart", "star-filled", "heart-filled", "diamond", "segment", "face-very-sad", "face-sad",
    "face-neutral", "face-happy", "face-delighted", "award", "users", "user", "speech-bubble"],
  "/floating-button": ["menu-direction", "arrow-down", "back-top", "lock", "unlock", "close"],
  "/skeleton": ["user", "image", "file-text"],
  "/countdown-button": ["play", "pause", "refresh", "skip-forward", "shield-check", "gift", "copy"],
  "/bubble-message": ["check", "circle-x", "triangle-alert", "upload", "close"],
  "/progress": ["timer", "check", "circle-x", "pause", "upload", "download"],
  "/file-uploader": ["file", "folder", "file-image", "paperclip", "check", "close", "refresh", "trash"],
  "/image-viewer": ["chevron-left", "chevron-right", "fullscreen", "zoom-in", "zoom-out", "rotate-right",
    "refresh", "external-link", "close"],
  "/file-preview": ["file", "folder", "file-text", "file-image", "worksheet", "download", "refresh"],
  "/dynamic-form": ["edit", "plus", "trash", "save", "history", "send", "check"],
  "/query-builder": ["search", "sliders", "plus", "minus", "trash", "refresh", "table"],
  "/tree-picker": ["folder", "search", "chevron-right", "chevron-down", "check", "close"],
  "/detail-view": ["id-card", "file", "external-link", "copy"],
  "/statistic-card": ["arrow-up", "arrow-down", "dashboard", "bar-chart"],
  "/data-chart": ["trend", "pie-chart", "area-chart", "radar-chart", "table", "dashboard"],
  "/ranking-list": ["award", "crown", "arrow-up", "arrow-down", "chevron-left", "chevron-right"],
  "/notification-center": ["mail", "check", "circle-check", "trash", "external-link", "circle-info"],
  "/favorites": ["folder", "star", "star-filled", "heart", "heart-filled", "bookmark", "plus", "search", "filter", "trash",
    "ellipsis", "check", "close", "settings", "chevron-left", "chevron-right", "circle-alert"],
  "/interaction-bar": ["thumbs-down", "heart", "heart-filled", "star", "star-filled", "bookmark", "share",
    "copy"],
  "/content-publisher": ["tag", "paperclip", "image", "send", "save", "history", "close"],
  "/content-tag-system": ["tag", "search", "filter", "layers", "play", "book-open", "comic-book", "plus", "edit", "check", "close", "refresh", "arrow-left", "chevron-left", "chevron-right", "smartphone"],
  "/product-card": ["image", "tag", "cart", "sku", "heart", "check"],
  "/sku-selector": ["shopping-bag", "cart", "check", "plus", "minus", "close"],
  "/shopping-cart": ["shopping-bag", "credit-card", "plus", "minus", "check", "trash"],
  "/order-card": ["truck", "credit-card", "file-text", "check", "close"],
  "/schedule-calendar": ["timer", "plus", "edit", "save", "trash", "chevron-left", "chevron-right"],
  "/kanban-board": ["plus", "drag-handle", "arrow-up", "arrow-down", "priority", "milestone", "dependency",
    "blocked"],
  "/approval-flow": ["check", "circle-check", "circle-x", "transfer", "users", "chat", "history"],
  "/print-preview": ["file-text", "receipt", "table", "eye", "resize-width", "resize-height"],
  "/compress-image": ["image", "file-image", "upload", "download", "trash"],
  "/utility-test": ["code", "copy", "search", "timer"],
};

export const componentOptions = [
  { value: "all", label: "不限组件" },
  { value: "entries", label: "仅工作台入口" },
  ...showcaseCatalog.map(({ path, label, aliases, category }) => ({
    value: path, label, aliases: [category, path, ...(aliases ?? [])],
  })),
];

const entries = new Map<CommonIconName, { label: string; keywords: string[] }>();
const related = new Map<string, Set<CommonIconName>>();
for (const page of showcaseCatalog) {
  related.set(page.path, new Set([page.icon, ...(actions[page.path] ?? [])]));
  const path = page.path.slice(1);
  const existing = entries.get(page.icon);
  entries.set(page.icon, {
    label: existing ? existing.label + "、" + page.label : page.label,
    keywords: [...(existing?.keywords ?? []), page.label, path, path.replaceAll("-", ""), ...(page.aliases ?? [])],
  });
}

export function componentEntry(name: CommonIconName) {
  return entries.get(name);
}

export function isRelatedIcon(path: string, name: CommonIconName) {
  return related.get(path)?.has(name) ?? false;
}
