import type { ReactNode } from "react";

export type ProfileAudience = "all" | "fans" | "mutual" | "me";
export type ProfileGender = "男" | "女" | "保密";
export type ProfileField = "bio" | "gender" | "birth" | "age" | "school" | "city" | "online";
export type ProfilePrivacy = Record<ProfileField, ProfileAudience>;

/** 编辑时只能上传这些值。生日和手动年龄二选一，会员、认证和在线状态来自服务端。 */
export interface ProfileDetails {
  name: string;
  bio: string;
  gender: ProfileGender;
  birth: string;
  age: number | null;
  school: string;
  city: string;
  privacy: ProfilePrivacy;
}

export interface ProfileFields {
  bio?: string;
  gender?: ProfileGender;
  /** 其他用户仅能收到 MM-DD。 */
  birthday?: string;
  age?: number;
  school?: string;
  city?: string;
  online?: boolean;
}

export interface ProfileIdentity {
  id: string;
  name: string;
  handle: string;
  avatar?: string;
  cover?: string;
  level?: number;
  verified?: string;
  stats?: { following: number; fans: number; likes: number };
  posts?: readonly { title: string; image?: string; description?: string }[];
}

export interface OwnProfile extends ProfileIdentity {
  kind: "self";
  details: ProfileDetails;
  online: boolean;
}

export interface PublicProfile extends ProfileIdentity {
  kind: "public";
  fields: ProfileFields;
  access: "visible" | "restricted" | "blocked";
  following: boolean;
  followsMe: boolean;
  reported: boolean;
  signedIn: boolean;
  canMessage: boolean;
}

export type ProfileSnapshot = OwnProfile | PublicProfile;
export type ProfileAction =
  | { type: "save"; details: ProfileDetails }
  | { type: "follow" | "block"; enabled: boolean }
  | { type: "report"; reason: string; description: string }
  | { type: "message"; text: string };

export interface ProfileCommand {
  userId: string;
  requestId: string;
  action: ProfileAction;
}

export interface ProfileReceipt {
  requestId: string;
  profile: ProfileSnapshot;
}

export interface ProfileSource {
  load(userId: string, signal: AbortSignal): Promise<ProfileSnapshot | null>;
  commit(command: ProfileCommand, signal: AbortSignal): Promise<ProfileReceipt>;
  check(userId: string, requestId: string, signal: AbortSignal): Promise<ProfileReceipt | "pending" | "missing">;
}

export interface ProfileMockOptions {
  viewerId?: string | null;
  empty?: boolean;
  members?: readonly { id: string; name: string; avatar?: string }[];
}

export interface UserProfileCardProps {
  userId: string;
  source?: ProfileSource | "mock";
  variant?: "card" | "compact" | "editor";
  /** 仅传非交互内容。组件负责包裹触发按钮，无 trigger 时直接展示。 */
  trigger?: ReactNode;
  triggerLabel?: string;
  presentation?: "auto" | "popover" | "sheet";
  defaultOpen?: boolean;
  theme?: "auto" | "light" | "dark";
  accent?: string;
  radius?: number;
  width?: number;
  avatarSize?: number;
  showCover?: boolean;
  showStats?: boolean;
  showCity?: boolean;
  allowMessage?: boolean;
  emptyText?: string;
  timeoutMs?: number;
  readRetries?: number;
  onLogin?: () => void;
  onVisit?: (user: ProfileSnapshot) => void;
  onMessage?: (user: PublicProfile) => void;
  onCommitted?: (profile: ProfileSnapshot, action: ProfileAction["type"]) => void;
}
