import { z } from "zod";

// 仅用于 HTTP 边界。各语言的接口统一使用字符串 ID 和毫秒时间戳。
const id = z.string().min(1);
const count = z.number().int().nonnegative();
const user = z.object({
  id,
  name: z.string(),
  avatar: z.string().optional(),
  role: z.enum(["member", "admin", "superadmin"]).optional(),
  ban: z.object({ until: count, reason: z.string() }).optional(),
});
export const commentMedia = z.object({ url: z.string().min(1), name: z.string() });
const body = z.object({
  text: z.string(),
  images: z.array(commentMedia),
  spoiler: z.boolean(),
});
const review = z.enum(["approved", "pending", "rejected"]);
const item = body.extend({
  id,
  parentId: id.optional(),
  // 已移除的楼层仍需显示其回复，允许服务端抹去原用户信息。
  user: user.extend({ id: z.string() }),
  createdAt: count,
  edited: z.boolean().optional(),
  pinned: z.boolean().optional(),
  removed: z.string().optional(),
  review,
  editReview: review.optional(),
  editDraft: body.optional(),
  likes: count,
  dislikes: count,
  vote: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
  reported: z.boolean().optional(),
}).refine(row => !!row.user.id || !!row.removed);
const thread = z.object({
  root: item,
  replies: z.array(item),
  replyCount: count,
  removalReplyCount: count.optional(),
});
export const locatedThread = thread.nullable();
export const threadPage = z.object({ items: z.array(thread), total: count, next: count.nullable() });
export const replyPage = z.object({ items: z.array(item), next: count.nullable() });
export const commentActivity = z.object({
  muted: z.array(user),
  notifications: z.array(z.object({ id, text: z.string(), read: z.boolean() })),
  reports: z.array(z.object({ id, text: z.string(), reason: z.string() })),
  nextPostAt: z.object({ main: count, reply: count }),
});
export const commentReceipt = z.object({ id });
