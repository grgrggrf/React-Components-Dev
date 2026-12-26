import type { ContentTagData, ContentTagMode, ContentTagSystemProps } from "../../uiComponents/ContentTagSystem";

export const scenes = [
  ["discover", "发现作品", "多维筛选", "filter"],
  ["editor", "创作发布", "标签编辑", "edit"],
  ["detail", "作品详情", "同标签推荐", "book-open"],
  ["manage", "运营后台", "标签管理", "tag"],
  ["mobile", "手机端", "底部筛选", "smartphone"],
] as const;
export const roles: { value: ContentTagData["role"]; label: string }[] = [
  { value: "admin", label: "管理员" },
  { value: "moderator", label: "审核员" },
  { value: "creator", label: "创作者" },
  { value: "reader", label: "普通用户" },
  { value: "guest", label: "游客" },
];
export const defaults = {
  theme: "auto" as NonNullable<ContentTagSystemProps["theme"]>,
  accent: "#1669ef",
  radius: 9,
  gap: 8,
  fontSize: 13,
  showCounts: false,
  maxTags: 8,
  allowCreate: true,
  readOnly: false,
  rule: "any" as NonNullable<ContentTagSystemProps["rule"]>,
  emptyText: "还没有发布的作品",
  timeoutMs: 10000,
  readRetries: 0,
};

export function copyCode(
  display: typeof defaults & { mode: ContentTagMode },
  role: ContentTagData["role"],
  empty: boolean,
) {
  return [
    'import { useState } from "react";',
    'import { ContentTagSystem, createContentTagMock } from "./uiComponents/ContentTagSystem";',
    "",
    "const display = " + JSON.stringify(display, null, 2) + " as const;",
    "",
    "export default function Example() {",
    "  // 上线时将 Mock 替换为实现 load、commit 和 check 的业务数据源。",
    "  const [source] = useState(() => createContentTagMock(" + JSON.stringify({ role, empty }) + "));",
    "  return <ContentTagSystem {...display} source={source} />;",
    "}",
  ].join("\n");
}
