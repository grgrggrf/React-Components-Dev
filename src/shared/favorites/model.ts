export interface FavoriteWork {
  id: string;
  name: string;
  type: string;
  author?: string;
  cover?: string;
  meta?: string;
  /** 其他用户的收藏人数，不随收藏夹数量增加。 */
  count?: number;
  unavailable?: string;
}

export interface FavoriteFolder {
  id: string;
  name: string;
  color: string;
  public: boolean;
}

export interface FavoriteEntry {
  work: FavoriteWork;
  folderIds: string[];
  note: string;
}

/** entries 按最近收藏在前排列。默认夹固定为 default，始终私密。 */
export interface FavoriteData {
  revision: number;
  folders: FavoriteFolder[];
  entries: FavoriteEntry[];
}

export type FavoriteAction =
  | { type: "set"; work: FavoriteWork; folderIds: string[]; note: string }
  | { type: "create" | "edit"; folder: FavoriteFolder }
  | { type: "delete"; folderId: string }
  | { type: "add"; ids: string[]; folderIds: string[] }
  | { type: "move"; ids: string[]; from?: string; to: string }
  | { type: "detach"; ids: string[]; from: string }
  | { type: "remove"; ids: string[] };

export interface FavoriteCommand {
  requestId: string;
  revision: number;
  action: FavoriteAction | { type: "undo"; previousRequestId: string };
}
export interface FavoriteReceipt {
  requestId: string;
  data: FavoriteData;
}
export interface FavoriteSource {
  load(signal: AbortSignal): Promise<FavoriteData>;
  save(command: FavoriteCommand, signal: AbortSignal): Promise<FavoriteReceipt>;
  check(requestId: string, signal: AbortSignal): Promise<FavoriteReceipt | "missing" | "pending">;
}

export const folderColors = ["#efa72e", "#518ef1", "#29b594", "#9a77e3", "#e77784", "#ed8148"];
export const defaultFolder = "default";
export const maxFavoriteFolders = 24;
export function emptyFavorites(): FavoriteData {
  return { revision: 0, folders: [{ id: defaultFolder, name: "默认收藏夹", color: folderColors[0], public: false }], entries: [] };
}

const filled = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
function validWork(w: FavoriteWork) {
  return w && filled(w.id) && filled(w.name) && filled(w.type) &&
    [w.author, w.cover, w.meta, w.unavailable].every(v => v === undefined || typeof v === "string") &&
    (w.count === undefined || (Number.isSafeInteger(w.count) && w.count >= 0));
}
function validFolder(f: FavoriteFolder) {
  return f && filled(f.id) && filled(f.name) && f.name.length <= 20 && typeof f.public === "boolean" &&
    typeof f.color === "string" && /^#[0-9a-f]{6}$/i.test(f.color);
}
export function validFavorites(d: FavoriteData) {
  if (!d || !Number.isSafeInteger(d.revision) || d.revision < 0 || !Array.isArray(d.entries) ||
      !Array.isArray(d.folders) || !d.folders.every(validFolder)) return false;
  const folders = new Set(d.folders.map(f => f.id));
  if (folders.size !== d.folders.length || !d.folders.some(f => f.id === defaultFolder && !f.public)) return false;
  const seen = new Set<string>();
  for (const e of d.entries) {
    if (!e || !validWork(e.work) || seen.has(e.work.id) || typeof e.note !== "string" || e.note.length > 100 ||
        !Array.isArray(e.folderIds) || !e.folderIds.length || new Set(e.folderIds).size !== e.folderIds.length ||
        !e.folderIds.every(id => folders.has(id))) return false;
    seen.add(e.work.id);
  }
  return true;
}

export class FavoriteInputError extends Error {}
function requireInput(ok: boolean, message: string) {
  if (!ok) throw new FavoriteInputError(message);
}
function detach(ids: string[], id: string) {
  const rest = ids.filter(key => key !== id);
  return rest.length ? rest : [defaultFolder];
}

export function changeFavorites(d: FavoriteData, a: FavoriteAction): FavoriteData {
  let { folders, entries } = d;
  const has = (id: string) => folders.some(f => f.id === id);
  const destinations = (ids: string[]) => {
    requireInput(ids.length > 0 && ids.every(has), "请至少选择一个有效的收藏夹。");
    return [...new Set(ids)];
  };
  switch (a.type) {
    case "set": {
      const found = entries.find(e => e.work.id === a.work.id);
      requireInput(validWork(a.work) && (!!found || !a.work.unavailable), "作品不可用，暂时无法收藏。");
      requireInput(typeof a.note === "string" && a.note.length <= 100, "备注最多 100 个字。");
      const entry = { work: found?.work ?? a.work, folderIds: destinations(a.folderIds), note: a.note.trim() };
      entries = found ? entries.map(e => e === found ? entry : e) : [entry, ...entries];
      break;
    }
    case "create":
    case "edit": {
      const f = { ...a.folder, name: a.folder.name.trim() };
      requireInput(a.type !== "create" || folders.length < maxFavoriteFolders, "收藏夹已达 24 个。");
      requireInput(validFolder(f), "请输入 1 至 20 个字的收藏夹名称并选择有效颜色。");
      requireInput(f.id !== defaultFolder && has(f.id) === (a.type === "edit"), "无法更改这个收藏夹。");
      requireInput(!folders.some(item => item.id !== f.id && item.name.trim().toLowerCase() === f.name.toLowerCase()), "已有同名收藏夹，请换一个名称。");
      folders = a.type === "create"
        ? folders.flatMap(item => item.id === defaultFolder ? [item, f] : [item])
        : folders.map(item => item.id === f.id ? f : item);
      break;
    }
    case "delete":
      requireInput(a.folderId !== defaultFolder && has(a.folderId), "无法删除这个收藏夹。");
      folders = folders.filter(f => f.id !== a.folderId);
      entries = entries.map(e => e.folderIds.includes(a.folderId) ? { ...e, folderIds: detach(e.folderIds, a.folderId) } : e);
      break;
    default: {
      const ids = new Set(a.ids);
      const match = (e: FavoriteEntry) => ids.has(e.work.id);
      requireInput(ids.size > 0 && entries.filter(match).length === ids.size, "选择已变化，请重新选择。");
      if (a.type === "remove") {
        entries = entries.filter(e => !match(e));
        break;
      }
      if (a.type !== "add" && a.from !== undefined) {
        const from = a.from;
        requireInput(has(from) && entries.every(e => !match(e) || e.folderIds.includes(from)), "原收藏夹中已找不到所选作品。");
      }
      if (a.type === "move") requireInput(a.to !== a.from && has(a.to), "请选择其他收藏夹。");
      const additions = a.type === "add" ? destinations(a.folderIds) : [];
      entries = entries.map(e => {
        if (!match(e)) return e;
        if (a.type === "detach") return { ...e, folderIds: detach(e.folderIds, a.from) };
        if (a.type === "add") return { ...e, folderIds: [...new Set([...e.folderIds, ...additions])] };
        // 从某个夹移动仅替换该归属，从全部收藏移动时才替换所有归属。
        const keep = a.from === undefined ? [] : e.folderIds.filter(id => id !== a.from);
        return { ...e, folderIds: [...new Set([...keep, a.to])] };
      });
    }
  }
  return { revision: d.revision + 1, folders, entries };
}

export function findFavorites(d: FavoriteData, folder: string | undefined, unavailable: boolean, type: string, query: string, includeNotes = true) {
  const q = query.trim().toLowerCase();
  return d.entries.filter(({ work, folderIds, note }) =>
    (!folder || folderIds.includes(folder)) && (!unavailable || !!work.unavailable) &&
    (!type || type === work.type) && [work.name, work.author, includeNotes ? note : undefined].some(value => value?.toLowerCase().includes(q)));
}

export function favoriteFolderStats(data: FavoriteData) {
  const stats = new Map<string, { count: number; cover?: string }>();
  for (const { folderIds, work } of data.entries) {
    for (const id of folderIds) {
      const item = stats.get(id) ?? { count: 0, cover: undefined };
      item.count++;
      if (!work.unavailable && work.cover) item.cover ??= work.cover;
      stats.set(id, item);
    }
  }
  return stats;
}
