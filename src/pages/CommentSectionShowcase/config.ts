import { defaultCommentEmptyText } from "../../uiComponents/CommentSection";
import type {
  CommentSectionProps,
  CommentUser,
  CommentMockOptions,
} from "../../uiComponents/CommentSection";
export const defaults = {
  contentId: "coast-04",
  title: "海岸来信 · 第 04 集",
  emptyText: defaultCommentEmptyText,
  noResultsText: "没有匹配的评论或回复",
  authorId: "1001",
  layout: "inline" as const,
  loading: "lazy" as const,
  pageSize: 3,
  replyPreview: 2,
  replyPageSize: 20,
  readOnly: false,
  avatars: true,
  likes: true,
  showDislikes: true,
  emoji: true,
  spoilers: true,
  slowSeconds: 0,
  sharedInterval: true,
  editMinutes: 15,
  maxLength: 300,
  accent: "#27655e",
  radius: 14,
  media: { images: true, gif: true, maxCount: 6, maxMB: 5, imageOnly: true },
  replyMedia: {
    images: true,
    gif: true,
    maxCount: 3,
    maxMB: 5,
    imageOnly: true,
  },
  uploadMessages: {
    format: "图片格式不符合或文件损坏，请重试",
    size: "图片压缩后仍超过 {maxMB} MB，请重试",
    animation: "动图超过 {maxMB} MB，请更换较小的动图",
  },
};
export type Settings = Omit<typeof defaults, "layout" | "loading"> & {
  layout: NonNullable<CommentSectionProps["layout"]>;
  loading: NonNullable<CommentSectionProps["loading"]>;
};
export const members: CommentUser[] = [
  { id: "2001", name: "用户 A" },
  { id: "2002", name: "用户 B" },
  { id: "1002", name: "白露" },
  { id: "1001", name: "海岸放映室" },
  { id: "9001", name: "管理员", role: "admin" },
  { id: "9002", name: "超级管理员", role: "superadmin" },
];
export const profilePeople = [
  ...members.map(({ id, name }) => ({ id, name })),
  ...["陈川", "阿禾", "松间", "小牧", "陆洲", "郁青"].map((name, i) => ({ id: String(1003 + i), name })),
];
export function copyCode(
  settings: Settings,
  viewer: CommentUser | null,
  mock: CommentMockOptions,
  loginUrl: string,
  loginMember = members[0],
  showProfiles = false,
) {
  const localLogin = !viewer && !loginUrl.trim();
  const viewerId = localLogin ? 'session === "member" ? ' + JSON.stringify(loginMember.id) + ' : null'
    : JSON.stringify(viewer?.id ?? null);
  const loginProps = localLogin
    ? 'viewer={session === "member" ? ' +
      JSON.stringify(loginMember) +
      ' : null} onLogin={() => setSession("login")}'
    : "viewer={" +
      JSON.stringify(viewer) +
      "}" +
      (loginUrl.trim()
        ? " loginUrl={" + JSON.stringify(loginUrl.trim()) + "}"
        : "");
  return [
    showProfiles ? 'import { useState, useMemo } from "react";' : 'import { useState } from "react";',
    ...(showProfiles ? ['import { UserProfileCard, createProfileMock } from "./uiComponents/UserProfileCard";'] : []),
    'import { CommentSection, createCommentMockSource } from "./uiComponents/CommentSection";',
    "",
    "export default function Example() {",
    "  const [source] = useState(() => createCommentMockSource(" +
      JSON.stringify(mock) +
      "));",
    ...(localLogin ? ['  const [session, setSession] = useState("guest");'] : []),
    ...(showProfiles ? [
      "  const viewerId = " + viewerId + ";",
      "  const profiles = useMemo(() => createProfileMock({ viewerId, members: " + JSON.stringify(profilePeople) + " }), [viewerId]);",
    ] : []),
    ...(localLogin
      ? [
          '  if (session === "login") return <section aria-label="账号登录">',
          "    <h2>账号登录</h2>",
          '    <button onClick={() => setSession("member")}>模拟登录并返回评论区</button>',
          '    <button onClick={() => setSession("guest")}>返回评论区</button>',
          "  </section>;",
        ]
      : []),
    "  return <CommentSection source={source} " +
      loginProps +
      (showProfiles ? '\n    renderIdentity={(user, identity) => <UserProfileCard userId={user.id} source={profiles} trigger={identity} triggerLabel={"查看" + user.name + "的个人信息"} />}\n   ' : "") +
      " {..." +
      JSON.stringify(settings, null, 2) +
      "} />;",
    "}",
  ].join("\n");
}
