import { z } from "zod";
import { RequestError } from "../../utils/network/request.ts";

const text = z.string().trim().min(1);
const ids = z.array(text).refine((values) => new Set(values).size === values.length);
const tag = z.object({
  id: text,
  name: text,
  group: text,
  aliases: z.array(text),
  parentId: text.optional(),
  status: z.enum(["active", "pending", "disabled", "rejected"]),
});
const work = z.object({
  id: text,
  title: text,
  author: text,
  description: z.string(),
  kind: z.enum(["视频", "小说", "漫画"]),
  tagIds: ids,
  heat: z.number().nonnegative(),
  updatedAt: z.number(),
  duration: z.string(),
  editable: z.boolean(),
  cover: z.string().optional(),
  art: z.enum(["forest", "ship", "tower", "fruit"]).optional(),
  hue: z.number().optional(),
});
const data = z.object({
  revision: z.number().int().nonnegative(),
  role: z.enum(["guest", "reader", "creator", "moderator", "admin"]),
  groups: ids,
  tags: z.array(tag),
  works: z.array(work),
  following: ids,
  blocked: ids,
  recent: ids,
  recommended: ids,
  log: z.array(z.object({ time: text, description: text })),
});
export type ContentTag = z.infer<typeof tag>;
export type TagWork = z.infer<typeof work>;
export type ContentTagData = z.infer<typeof data>;

export function parseContentTags(input: unknown): ContentTagData {
  const result = data.safeParse(input);
  if (!result.success) throw new RequestError("invalid");
  const next = result.data;
  const byId = new Map(next.tags.map((item) => [item.id, item]));
  const workIds = new Set(next.works.map((w) => w.id));
  const refs = [
    ...next.following,
    ...next.blocked,
    ...next.recent,
    ...next.recommended,
    ...next.works.flatMap((w) => w.tagIds),
  ];
  if (byId.size !== next.tags.length || workIds.size !== next.works.length || refs.some((id) => !byId.has(id)))
    throw new RequestError("invalid");
  for (const item of next.tags) {
    if (!next.groups.includes(item.group)) throw new RequestError("invalid");
    const seen = new Set([item.id]);
    let parent = item.parentId;
    while (parent) {
      const node = byId.get(parent);
      if (!node || seen.has(parent) || node.group !== item.group) throw new RequestError("invalid");
      seen.add(parent);
      parent = node.parentId;
    }
  }
  return next;
}
