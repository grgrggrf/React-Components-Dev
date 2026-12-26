export interface CommentUser {
  id: string;
  name: string;
  avatar?: string;
  role?: "member" | "admin" | "superadmin";
  ban?: { until: number; reason: string };
}
export interface CommentMedia {
  url: string;
  name: string;
}
export interface CommentBody {
  text: string;
  images: CommentMedia[];
  spoiler: boolean;
}
export type ReviewState = "approved" | "pending" | "rejected";
export interface CommentItem extends CommentBody {
  id: string;
  parentId?: string;
  user: CommentUser;
  createdAt: number;
  edited?: boolean;
  pinned?: boolean;
  removed?: string;
  review: ReviewState;
  editReview?: ReviewState;
  editDraft?: CommentBody;
  likes: number;
  dislikes: number;
  vote: -1 | 0 | 1;
  reported?: boolean;
}
export interface CommentThread {
  removalReplyCount?: number;
  root: CommentItem;
  replies: CommentItem[];
  replyCount: number;
}
export interface CommentFilter {
  search: string;
  authorOnly: boolean;
  sort: "hot" | "latest";
}
export interface CommentContext {
  contentId: string;
  authorId: string;
  viewer: CommentUser | null;
  editMinutes: number;
  slowSeconds: number;
  sharedInterval: boolean;
  readOnly: boolean;
}
export type CommentCommand =
  | {
      type: "publish";
      submissionId: string;
      body: CommentBody;
      parentId?: string;
      editId?: string;
    }
  | { type: "vote"; id: string; value: -1 | 0 | 1 }
  | {
      type: "delete";
      id: string;
      scope: "personal" | "single" | "thread";
      expectedReplies?: number;
    }
  | { type: "report"; id: string; reason: string }
  | { type: "review"; id: string; approve: boolean }
  | { type: "resolveReport"; id: string; remove: boolean }
  | { type: "mute" | "unmute"; userId: string }
  | { type: "read"; id: string }
  | { type: "appeal"; reason: string };
export interface CommentActivity {
  muted: CommentUser[];
  notifications: { id: string; text: string; read: boolean }[];
  reports: { id: string; text: string; reason: string }[];
  nextPostAt: { main: number; reply: number };
}
export interface CommentSource {
  subscribe?(listener: (contentId: string) => void): () => void;
  list(
    ctx: CommentContext,
    filter: CommentFilter,
    offset: number,
    limit: number,
    preview: number,
    signal?: AbortSignal,
  ): Promise<{ items: CommentThread[]; total: number; next: number | null }>;
  replies(
    ctx: CommentContext,
    parentId: string,
    filter: CommentFilter,
    offset: number,
    limit: number,
    signal?: AbortSignal,
  ): Promise<{ items: CommentItem[]; next: number | null }>;
  locate(
    ctx: CommentContext,
    id: string,
    preview: number,
    signal?: AbortSignal,
  ): Promise<CommentThread | null>;
  activity(ctx: CommentContext, signal?: AbortSignal): Promise<CommentActivity>;
  act(
    ctx: CommentContext,
    command: CommentCommand,
    signal?: AbortSignal,
  ): Promise<void | { id: string }>;
  upload(ctx: CommentContext, file: File, signal?: AbortSignal): Promise<CommentMedia>;
}
export interface CommentImageRules {
  images?: boolean;
  gif?: boolean;
  maxCount?: number;
  maxMB?: number;
  imageOnly?: boolean;
}
export const defaultCommentEmptyText = "还没有人评论哦，请在这里留下属于你的话语吧！";

export interface CommentSectionProps {
  /** 仅供内置 Mock 初始化。传入 source 后由业务数据源决定评论内容。 */
  initialComments?: readonly { author: string; text: string }[];
  contentId?: string;
  title?: string;
  /** 成功加载且没有任何讨论时的邀请语。只读和禁言时不邀请发言。 */
  emptyText?: string;
  /** 搜索评论、回复或只看作者时没有匹配结果。 */
  noResultsText?: string;
  authorId?: string;
  viewer?: CommentUser | null;
  source?: CommentSource;
  layout?: "inline" | "sheet";
  loading?: "lazy" | "manual";
  pageSize?: number;
  replyPreview?: number;
  replyPageSize?: number;
  readOnly?: boolean;
  avatars?: boolean;
  likes?: boolean;
  showDislikes?: boolean;
  emoji?: boolean;
  spoilers?: boolean;
  slowSeconds?: number;
  sharedInterval?: boolean;
  editMinutes?: number;
  maxLength?: number;
  media?: CommentImageRules;
  replyMedia?: CommentImageRules;
  uploadMessages?: Partial<Record<"format" | "size" | "animation", string>>;
  accent?: string;
  radius?: number;
  onLogin?: () => void;
  loginUrl?: string;
  onAppeal?: (reason: string) => Promise<void> | void;
  linkFor?: (contentId: string, commentId: string) => string;
  initialCommentId?: string;
  /** 替换评论和回复的作者入口。第二个参数保留原头像与昵称。 */
  renderIdentity?: (user: CommentUser, identity: import("react").ReactNode) => import("react").ReactNode;
}
export const demoViewer: CommentUser = { id: "2001", name: "用户 A" };
export const isStaff = (u?: CommentUser | null) =>
  u?.role === "admin" || u?.role === "superadmin";
