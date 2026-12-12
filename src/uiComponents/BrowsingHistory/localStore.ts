import { earliestHistoryDay, sitePath } from "./dates";
import type { BrowsingHistoryStore, HistoryEntry, HistoryPage, HistoryQuery, HistoryVisit } from "./types";
import { knownVideoDuration, videoDurations } from "./videoDuration";

interface LocalHistoryOptions {
  defaultRecording?: boolean;
  /** 只在首次建库时导入，清空后不会重新出现。 */
  initialVisits?: () => (HistoryVisit & { visitedAt: number })[];
  /** 可从已有的视频目录补全旧记录的片长。仅在本地记录缺少片长时读取。 */
  lookupVideoDuration?: (visit: HistoryVisit) => number | undefined;
}

// 一个标签页共用一个通知通道。消息只包含存储空间名称。
let channel: BroadcastChannel | null | undefined;
function changeChannel() {
  if (channel === undefined) {
    try { channel = new BroadcastChannel("ui.browsing-history.changes"); }
    catch { channel = null; }
  }
  return channel;
}

function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function deleteExpired(store: IDBObjectStore, cutoff: number) {
  return new Promise<void>((resolve, reject) => {
    const expired = store.index("visitedAt").openKeyCursor(IDBKeyRange.upperBound(cutoff, true));
    expired.onerror = () => reject(expired.error);
    expired.onsuccess = () => {
      const cursor = expired.result;
      if (!cursor) { resolve(); return; }
      store.delete(cursor.primaryKey);
      cursor.continue();
    };
  });
}

function scanPage(store: IDBObjectStore, query: HistoryQuery, signal?: AbortSignal, lookupDuration?: LocalHistoryOptions["lookupVideoDuration"]) {
  const page: HistoryPage = { entries: [], total: 0 };
  const from = Math.max(query.from, earliestHistoryDay(new Date()));
  if (from > query.to) return Promise.resolve(page);
  const range = IDBKeyRange.bound(from, query.to);
  const index = store.index("visitedAt");
  const terms = query.search.normalize("NFKC").toLowerCase().trim().split(/\s+/u).filter(Boolean);
  const unfiltered = !terms.length && query.type === "all";
  const durationBounds = query.type === "video" && query.videoDuration ? videoDurations[query.videoDuration] : undefined;
  const offset = (query.page - 1) * query.pageSize;
  const total = unfiltered ? result(index.count(range)) : undefined;
  const rows = new Promise<void>((resolve, reject) => {
    const request = index.openCursor(range, query.order === "asc" ? "next" : "prev");
    let skipped = false;
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      if (signal?.aborted) { reject(signal.reason); return; }
      const cursor = request.result;
      if (!cursor) { resolve(); return; }
      if (unfiltered && !skipped && offset > 0) {
        skipped = true;
        cursor.advance(offset);
        return;
      }
      const entry = cursor.value as HistoryEntry;
      if (query.type === "all" || (entry.type ?? "page") === query.type) {
        if (entry.type === "video" && !knownVideoDuration(entry.durationSeconds) && lookupDuration) {
          entry.durationSeconds = lookupDuration(entry);
        }
        if (durationBounds && (!knownVideoDuration(entry.durationSeconds) ||
            entry.durationSeconds < durationBounds.min || entry.durationSeconds >= durationBounds.max)) {
          cursor.continue();
          return;
        }
        const text = terms.length ? (entry.title + " " + entry.href).normalize("NFKC").toLowerCase() : "";
        if (terms.every(term => text.includes(term))) {
          if ((unfiltered || page.total >= offset) && page.entries.length < query.pageSize) page.entries.push(entry);
          page.total++;
        }
      }
      if (unfiltered && page.entries.length >= query.pageSize) resolve();
      else cursor.continue();
    };
  });
  return Promise.all([total, rows]).then(([count]) => ({ ...page, total: count ?? page.total }));
}

export function createLocalHistoryStore(scope: string, options: LocalHistoryOptions = {}): BrowsingHistoryStore {
  const name = "ui.browsing-history.v1:" + scope;
  let connection: Promise<IDBDatabase> | undefined;
  let prunedFrom: number | undefined;

  function database() {
    if (!connection) {
      connection = new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open(name, 1);
        open.onupgradeneeded = () => {
          const visits = open.result.createObjectStore("visits", { keyPath: "id", autoIncrement: true });
          visits.createIndex("visitedAt", "visitedAt");
          open.result.createObjectStore("settings").put(options.defaultRecording ?? true, "recording");
          for (const visit of options.initialVisits?.() ?? []) visits.add(visit);
        };
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          db.onversionchange = () => { db.close(); connection = undefined; prunedFrom = undefined; };
          db.onclose = () => { connection = undefined; prunedFrom = undefined; };
          resolve(db);
        };
      }).catch(error => { connection = undefined; throw error; });
    }
    return connection;
  }

  async function transact<T>(stores: string[], mode: IDBTransactionMode, work: (tx: IDBTransaction) => Promise<T>) {
    const db = await database();
    const tx = db.transaction(stores, mode);
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error("历史记录操作已取消"));
    });
    const [value] = await Promise.all([work(tx), done]);
    return value;
  }

  async function prune() {
    const cutoff = earliestHistoryDay(new Date());
    if (prunedFrom === cutoff) return;
    await transact(["visits"], "readwrite", tx => deleteExpired(tx.objectStore("visits"), cutoff));
    prunedFrom = cutoff;
  }

  function notify() {
    window.dispatchEvent(new Event(name));
    const bus = changeChannel();
    if (bus) { bus.postMessage(name); return; }
    try { localStorage.setItem(name, Math.random().toString(36)); } catch { /* 当前标签仍会刷新。 */ }
  }

  return {
    async list(query, signal) {
      signal?.throwIfAborted();
      await prune();
      return transact(["visits"], "readonly", tx => scanPage(tx.objectStore("visits"), query, signal, options.lookupVideoDuration));
    },
    async record(visit, onSaved) {
      const href = sitePath(visit.href);
      if (!href || !visit.title.trim()) return;
      const cutoff = earliestHistoryDay(new Date());
      const id = await transact(["visits", "settings"], "readwrite", async tx => {
        const visits = tx.objectStore("visits");
        if (prunedFrom !== cutoff) await deleteExpired(visits, cutoff);
        if (await result(tx.objectStore("settings").get("recording")) === false) return;
        // 只复制访问元数据，回访时不沿用上一次的自增主键。
        const { title, type, source, description, cover, progress } = visit;
        const durationSeconds = type === "video" && knownVideoDuration(visit.durationSeconds) ? visit.durationSeconds : undefined;
        return await result(visits.add({ title, href, type, source, description, cover, progress, durationSeconds, visitedAt: Date.now() })) as number;
      });
      prunedFrom = cutoff;
      if (id !== undefined) {
        notify();
        onSaved?.(id);
      }
    },
    async setVideoDuration(id, seconds) {
      if (!knownVideoDuration(seconds)) return;
      const changed = await transact(["visits", "settings"], "readwrite", async tx => {
        if (await result(tx.objectStore("settings").get("recording")) === false) return false;
        const visits = tx.objectStore("visits");
        const entry: HistoryEntry | undefined = await result(visits.get(id));
        if (entry?.type !== "video" || entry.durationSeconds === seconds) return false;
        await result(visits.put({ ...entry, durationSeconds: seconds }));
        return true;
      });
      if (changed) notify();
    },
    async remove(id) {
      await transact(["visits"], "readwrite", tx => result(tx.objectStore("visits").delete(id)));
      notify();
    },
    async clear() {
      await transact(["visits"], "readwrite", tx => result(tx.objectStore("visits").clear()));
      notify();
    },
    async getRecording() {
      return await transact(["settings"], "readonly", tx => result(tx.objectStore("settings").get("recording"))) !== false;
    },
    async setRecording(enabled) {
      await transact(["settings"], "readwrite", tx => result(tx.objectStore("settings").put(enabled, "recording")));
      notify();
    },
    subscribe(listener) {
      const bus = changeChannel();
      const broadcast = (event: MessageEvent) => { if (event.data === name) listener(); };
      const storage = (event: StorageEvent) => { if (event.key === name || event.key === null) listener(); };
      window.addEventListener(name, listener);
      if (bus) bus.addEventListener("message", broadcast);
      else window.addEventListener("storage", storage);
      return () => {
        window.removeEventListener(name, listener);
        bus?.removeEventListener("message", broadcast);
        window.removeEventListener("storage", storage);
      };
    },
  };
}

export const defaultHistoryStore = createLocalHistoryStore("guest");
