import { RequestError } from "../../utils/network/request.ts";
import { createRecordId } from "../../shared/records/createRecordId.ts";
import { normalize, validateFields } from "./catalog.ts";
import { sampleLibrary } from "./samples.ts";
import { parseContentTags } from "./schema.ts";
import type { ContentTagAction, ContentTagData, ContentTagReceipt, ContentTagSource } from "./types";

export interface ContentTagMockOptions {
  initial?: ContentTagData;
  role?: ContentTagData["role"];
  empty?: boolean;
  maxTags?: number;
  sensitiveWords?: string[];
}

export class TagInputError extends Error {}

function apply(data: ContentTagData, action: ContentTagAction, options: ContentTagMockOptions) {
  const { role, tags, works } = data;
  const admin = role === "admin",
    review = admin || role === "moderator";
  const item = (id: string) => {
    const t = tags.find((t) => t.id === id);
    if (!t) throw new RequestError(404);
    return t;
  };
  if (role === "guest") throw new RequestError(403);
  if (action.type === "follow" || action.type === "block") {
    const t = item(action.id);
    if (t.status !== "active") throw new RequestError(400);
    if (action.type === "follow" || action.value) data.following = data.following.filter((id) => id !== t.id);
    if (action.type === "block" || action.value) data.blocked = data.blocked.filter((id) => id !== t.id);
    if (action.value) {
      if (action.type === "follow") data.following.push(t.id);
      else data.blocked.push(t.id);
    }
    return;
  }
  let description: string;
  if (action.type === "assign") {
    const work = works.find((w) => w.id === action.workId);
    if (!work?.editable) throw new RequestError(403);
    const ids = [...new Set(action.tagIds)];
    if (ids.length > (options.maxTags ?? 32) || ids.some((id) => item(id).status !== "active"))
      throw new RequestError(400);
    // 停用只隐藏，编辑其他标签时仍保留原关联。
    work.tagIds = [...ids, ...work.tagIds.filter((id) => item(id).status !== "active")];
    data.recent = [...new Set([...ids, ...data.recent])].slice(0, 8);
    description = "更新《" + work.title + "》的标签";
  } else if (action.type === "upsert" || action.type === "suggest") {
    if (action.type === "upsert" ? !admin : role !== "creator" && !review) throw new RequestError(403);
    const id = action.type === "upsert" ? action.id : undefined;
    const fields = {
      ...action.fields,
      name: action.fields.name.trim(),
      aliases: action.fields.aliases.map((v) => v.trim()),
    };
    const error = validateFields(tags, fields, id);
    if (error) throw new TagInputError(error);
    if (!data.groups.includes(fields.group)) throw new RequestError(400);
    const deny = options.sensitiveWords ?? ["违规示例"];
    if (
      [fields.name, ...fields.aliases].some((v) =>
        deny.some((w) => normalize(w) && normalize(v).includes(normalize(w))),
      )
    )
      throw new TagInputError("标签含限制词，请修改名称或别名。");
    if (id) Object.assign(item(id), fields, { parentId: fields.parentId });
    else
      tags.unshift({ ...fields, id: createRecordId(), status: action.type === "suggest" ? "pending" : "active" });
    description = (id ? "编辑" : action.type === "suggest" ? "申请" : "创建") + "「" + fields.name + "」";
  } else if (action.type === "status") {
    const t = item(action.id);
    if (!review || (!admin && t.status !== "pending")) throw new RequestError(403);
    if (action.status === "rejected" && t.status !== "pending") throw new RequestError(400);
    if (action.status === "active" && t.parentId && item(t.parentId).status !== "active")
      throw new TagInputError("请先启用上级标签。");
    if (action.status !== "active" && tags.some((child) => child.parentId === t.id && child.status === "active"))
      throw new TagInputError("请先停用或移动下级标签。");
    t.status = action.status;
    description = { active: "启用", rejected: "驳回", disabled: "停用" }[t.status] + "「" + t.name + "」";
  } else if (action.type === "merge") {
    if (!admin) throw new RequestError(403);
    const from = item(action.id),
      to = item(action.targetId);
    if (from.status !== "active" || to.status !== "active" || from.group !== to.group) throw new RequestError(400);
    let t = to;
    while (true) {
      if (t === from) throw new TagInputError("不能合并到自身或下级标签。");
      if (!t.parentId) break;
      t = item(t.parentId);
    }
    const replace = (ids: string[]) => [...new Set(ids.map((id) => (id === from.id ? to.id : id)))];
    to.aliases = [...new Set([...to.aliases, from.name, ...from.aliases])];
    for (const t of tags) if (t.parentId === from.id) t.parentId = to.id;
    data.tags = tags.filter((t) => t !== from);
    for (const w of works) w.tagIds = replace(w.tagIds);
    data.blocked = replace(data.blocked);
    data.following = replace(data.following).filter((id) => !data.blocked.includes(id));
    data.recent = replace(data.recent);
    data.recommended = replace(data.recommended);
    description = "合并「" + from.name + "」至「" + to.name + "」";
  } else throw new RequestError(400);
  data.log.unshift({ time: new Date().toISOString(), description });
}

export function createContentTagMock(options: ContentTagMockOptions = {}): ContentTagSource {
  const seed = options.initial ?? sampleLibrary();
  const data = parseContentTags({ ...seed, role: options.role ?? seed.role });
  if (options.empty)
    Object.assign(data, { tags: [], works: [], following: [], blocked: [], recent: [], recommended: [], log: [] });
  for (const w of data.works) w.editable = w.editable && (data.role === "admin" || data.role === "creator");
  const receipts = new Map<string, ContentTagReceipt>();
  function snapshot() {
    const copy = structuredClone(data);
    if (copy.role !== "admin" && copy.role !== "moderator") {
      copy.log = [];
      copy.tags = copy.tags.filter((t) => t.status === "active");
      const active = new Set(copy.tags.map((t) => t.id));
      const visible = (ids: string[]) => ids.filter((id) => active.has(id));
      for (const w of copy.works) w.tagIds = visible(w.tagIds);
      for (const key of ["following", "blocked", "recent", "recommended"] as const) copy[key] = visible(copy[key]);
      for (const t of copy.tags) if (t.parentId && !active.has(t.parentId)) delete t.parentId;
    }
    return copy;
  }
  return {
    async load(signal) {
      signal.throwIfAborted();
      return snapshot();
    },
    async commit(command, signal) {
      signal.throwIfAborted();
      const { requestId, revision, action } = command;
      const previous = receipts.get(requestId);
      if (previous) return structuredClone(previous);
      if (revision !== data.revision) throw new RequestError(409);
      const next = structuredClone(data);
      apply(next, action, options);
      next.revision++;
      Object.assign(data, parseContentTags(next));
      const receipt = { requestId, data: snapshot() };
      receipts.set(requestId, receipt);
      return structuredClone(receipt);
    },
    async check(id, signal) {
      signal.throwIfAborted();
      return structuredClone(receipts.get(id) ?? "missing");
    },
  };
}
