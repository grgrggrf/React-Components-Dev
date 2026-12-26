import { createSearchIndex } from "../../utils/search/createSearchIndex.ts";
import type { ContentTag, ContentTagData, ContentTagFilter, TagFields } from "./types";

export const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s#]+/gu, "");
export const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];

export function validateFields(tags: ContentTag[], fields: TagFields, except?: string) {
  const names = [fields.name, ...fields.aliases].map(normalize);
  if (!names[0] || Array.from(fields.name.trim()).length > 16 || /[、，,]/u.test(fields.name))
    return "名称需要 1 至 16 个字，不能含分隔符。";
  if (fields.aliases.some((a) => !normalize(a) || Array.from(a.trim()).length > 32))
    return "每个别名需要 1 至 32 个字。";
  if (new Set(names).size < names.length) return "名称与别名不能重复。";
  const match = tags.find(
    (t) => t.id !== except && [t.name, ...t.aliases].some((n) => names.includes(normalize(n))),
  );
  if (match) return "与已有标签或别名「" + match.name + "」重复。";
  if (tags.some((t) => t.parentId && t.parentId === except && t.group !== fields.group))
    return "请先调整子标签的分组。";
  let parent = fields.parentId;
  while (parent) {
    const item = tags.find((t) => t.id === parent);
    if (!item || item.group !== fields.group || item.id === except || item.status !== "active")
      return "上级必须是同组已启用的标签，且不能形成循环。";
    parent = item.parentId;
  }
  return "";
}

export function buildCatalog(data: ContentTagData) {
  const active = data.tags.filter((t) => t.status === "active");
  const byId = new Map(active.map((t) => [t.id, t]));
  const tagsOf = (ids: string[]) =>
    ids.flatMap((id) => {
      const tag = byId.get(id);
      return tag ? [tag] : [];
    });
  // 对作品预先展开祖先，选中“水果”时也能命中只标了“柑橘”的作品。
  const entries = data.works.map((work) => {
    const ids = new Set<string>();
    for (const id of work.tagIds) {
      let tag = byId.get(id);
      while (tag && !ids.has(tag.id)) {
        ids.add(tag.id);
        tag = tag.parentId ? byId.get(tag.parentId) : undefined;
      }
    }
    return { work, ids };
  });
  const visible = entries.filter((e) => !data.blocked.some((id) => e.ids.has(id)));
  const counts = new Map<string, number>();
  for (const { ids } of visible) for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  const tagSearch = createSearchIndex(data.tags, { getText: (t) => t.name, getAliases: (t) => t.aliases });
  const workSearch = createSearchIndex(data.works, { getText: (w) => w.title, getAliases: (w) => [w.author] });
  const searchTags = (term: string) => tagSearch.search(term.replace(/^#/, ""), Infinity);
  const filter = (f: ContentTagFilter) => {
    const query = f.keyword.trim();
    const titles = query ? new Set(workSearch.search(query, Infinity)) : null;
    const matchIds = query ? searchTags(query).map((t) => t.id) : [];
    const groups = data.groups
      .map((group) => tagsOf(f.include).filter((t) => t.group === group))
      .filter((g) => g.length);
    const works = visible
      .filter(({ work, ids }) => {
        if (f.kind !== "全部" && f.kind !== work.kind) return false;
        if (titles && !titles.has(work) && !matchIds.some((id) => ids.has(id))) return false;
        if (f.exclude.some((id) => ids.has(id))) return false;
        return groups.every((group) =>
          f.rule === "all" ? group.every((t) => ids.has(t.id)) : group.some((t) => ids.has(t.id)),
        );
      })
      .map((e) => e.work);
    if (f.sort === "最近更新") works.sort((a, b) => b.updatedAt - a.updatedAt);
    if (f.sort === "热度最高") works.sort((a, b) => b.heat - a.heat);
    return works;
  };
  return { active, byId, tagsOf, searchTags, counts, filter, visible };
}
export type Catalog = ReturnType<typeof buildCatalog>;
