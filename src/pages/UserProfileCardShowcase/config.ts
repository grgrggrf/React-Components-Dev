import type { UserProfileCardProps } from "../../uiComponents/UserProfileCard";

export const scenes = [
  { id: "owner", label: "我的信息", icon: "edit", hint: "编辑与隐私" },
  { id: "comments", label: "评论区", icon: "speech-bubble", hint: "悬浮名片" },
  { id: "avatars", label: "头像列表", icon: "users", hint: "紧凑名片" },
  { id: "phone", label: "手机", icon: "profile-card", hint: "底部面板" },
] as const;
export type Scene = typeof scenes[number]["id"];
export const defaults = {
  theme: "auto" as NonNullable<UserProfileCardProps["theme"]>,
  accent: "#1677ff", width: 338, radius: 18, avatarSize: 78,
  showCover: true, showStats: true, showCity: true, allowMessage: true,
  emptyText: "找不到这位用户，账号可能已注销。",
};
export const comments = [
  "傍晚的海风刚刚好，等到了这一片蓝。",
  "我也去过这座灯塔，沿着海岸走就能看到。",
  "感觉隔着屏幕都听到了海浪声。",
  "周末也想去海边散步了！",
];

export function displayProps(scene: Scene, settings: typeof defaults, phone: boolean) {
  const { width, showCover, ...common } = settings;
  return {
    ...common, width, showCover: scene !== "avatars" && showCover,
    variant: scene === "owner" ? "editor" : scene === "avatars" ? "compact" : "card",
    presentation: scene === "phone" || phone ? "sheet" : "auto",
  } satisfies Partial<UserProfileCardProps>;
}

export function copyCode(
  display: ReturnType<typeof displayProps>, viewerId: string | null, empty: boolean, directId?: string,
) {
  const compact = display.variant === "compact";
  return [
    'import { useState } from "react";',
    'import { UserProfileCard, createProfileMock' + (directId ? '' : ', profileMembers') + ' } from "./uiComponents/UserProfileCard";',
    ...(!directId ? ['import { MemberAvatar } from "./uiComponents/MemberAvatar";'] : []),
    "",
    "const display = " + JSON.stringify(display, null, 2) + " as const;",
    "",
    "export default function Example() {",
    "  // 切换登录账号时重新创建数据源。上线时换成业务的 ProfileSource。",
    "  const [source] = useState(() => createProfileMock(" + JSON.stringify({ viewerId, empty }) + "));",
    ...(directId ? [
      "  return <UserProfileCard {...display} userId={" + JSON.stringify(directId) + "} source={source} />;",
    ] : [
      '  const [myName, setMyName] = useState("");',
      '  return <div style={{ display: "grid", gap: 18, justifyItems: "start" }}>',
      '    {profileMembers.map(person => {',
      '      const name = person.id === "me" && myName ? myName : person.name;',
      '      return <UserProfileCard {...display} key={person.id} userId={person.id} source={source}',
      '        onCommitted={user => { if (user.kind === "self") setMyName(user.name); }}',
      '        triggerLabel={"查看" + name + "的个人信息"}',
      '        trigger={<><MemberAvatar userId={person.id} name={name} src={person.avatar} size={' + (compact ? 46 : 40) + '} /><strong>{name}</strong></>} />;',
      '    })}',
      '  </div>;',
    ]),
    "}",
  ].join("\n");
}
