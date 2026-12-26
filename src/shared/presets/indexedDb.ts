import { canWritePreset, presetSchema, type Preset } from "./model";

const table = "presets";
export class PresetConflict extends Error {}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("react-workbench-presets", 1);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error("其他标签页阻止了收藏库升级"));
    };
    request.onupgradeneeded = () => request.result.createObjectStore(table, { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
  });
}

// 每次只改一项。读旧版本和写新版本在同一事务内完成，防止其他标签页被静默覆盖。
async function transaction<T>(mode: IDBTransactionMode,
  run: (store: IDBObjectStore, finish: (value: T) => void, fail: (error: Error) => void) => void) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(table, mode);
      let value: T;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(tx.error ?? new Error("事务中止"));
      run(tx.objectStore(table), result => { value = result; }, error => {
        reject(error);
        tx.abort();
      });
    });
  } finally {
    db.close();
  }
}

export interface PresetStorage {
  list(): Promise<{ items: Preset[]; skipped: number }>;
  write(id: string, expected: string | undefined, next: Preset | undefined): Promise<void>;
}
export const indexedPresets: PresetStorage = {
  async list() {
    const rows = await transaction<unknown[]>("readonly", (store, done) => {
      const request = store.getAll();
      request.onsuccess = () => done(request.result);
    });
    const items = rows.flatMap(row => {
      const parsed = presetSchema.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    });
    return { items: items.sort((a,b) => b.updated - a.updated), skipped: rows.length - items.length };
  },
  write(id, expected, next) {
    return transaction<void>("readwrite", (store, done, fail) => {
      const request = store.get(id);
      request.onsuccess = () => {
        if (!canWritePreset(request.result, expected)) {
          fail(new PresetConflict());
          return;
        }
        try {
          if (next) store.put(next);
          else store.delete(id);
          done();
        } catch (error) {
          fail(error instanceof Error ? error : new Error("无法保存配置"));
        }
      };
    });
  },
};
