import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";

/** 月末按目标月份最后一天截断，保留最近六个自然月。 */
export function earliestHistoryDay(today: Date) {
  const first = new Date(today.getFullYear(), today.getMonth() - 6, 1);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(today.getDate(), lastDay));
  return first.getTime();
}

export function localDay(date = new Date(), offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset).getTime();
}

export function sitePath(href: string) {
  if (typeof window === "undefined") return undefined;
  const baseUrl = window.location.origin;
  const url = resolveHttpUrl(href, { baseUrl, sameOrigin: true });
  if (!url) return undefined;
  // 移除来源后，以双斜杠开头的路径会被浏览器重新解释为跨站地址。
  const path = url.slice(baseUrl.length);
  return path.startsWith("//") ? undefined : path;
}
