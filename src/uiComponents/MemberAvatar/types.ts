import type { ReactNode } from "react";

export type AvatarPresence = "online" | "busy" | "invisible" | "offline";
export type AvatarRule = "violence" | "adult" | "political";
export type AvatarPreset = { id: string; src: string };
export type AvatarReview =
  | { status: "pending"; preview?: string }
  | { status: "rejected"; reason: string };

export interface MemberAvatarProps {
  userId: string;
  name: string;
  src?: string;
  source?: "image" | "initials" | "icon";
  initials?: string;
  icon?: ReactNode;
  shape?: "circle" | "rounded" | "square";
  size?: number;
  background?: string;
  color?: string;
  status?: AvatarPresence;
  showStatus?: boolean;
  presets?: readonly AvatarPreset[];
  poolLimit?: number;
  editable?: boolean;
  allowCamera?: boolean;
  allowCrop?: boolean;
  /** 可选的示例图片地址，用于演示自定义上传。 */
  sampleImage?: string;
  hintLayout?: "outside" | "inside";
  hintText?: string;
  hintFontSize?: number;
  /** 0 为全黑，100 为全透明。 */
  hintTransparency?: number;
  /** 默认 5 MB；null 关闭客户端大小限制。 */
  maxUploadMB?: number | null;
  rules?: readonly AvatarRule[];
  review?: AvatarReview | null;
  onSubmit?: (
    file: File,
    context: { userId: string; rules: readonly AvatarRule[]; signal?: AbortSignal },
  ) => void | Promise<void>;
  onSelectPreset?: (
    preset: AvatarPreset,
    userId: string,
    signal?: AbortSignal,
  ) => void | Promise<void>;
}

export interface MemberAvatarGroupProps {
  members: readonly MemberAvatarProps[];
  emptyText?: string;
  maxVisible?: number;
  layout?: "stack" | "row";
  size?: number;
}
