import type { BlockedWord, BlockedWordsApi } from "./types";

/** 弹幕和屏蔽词按相同规则比较，兼容大小写以及全角、半角输入。 */
export function normalizeDanmakuText(text: string) {
  return text.normalize("NFKC").trim().toLowerCase();
}

export function createMockBlockedWordsApi(
  storageKey = "video-player:blocked-words:v1",
): BlockedWordsApi {
  let rows: BlockedWord[] = [{ id: "example", text: "傻子" }];
  let useStorage = true;

  function read() {
    if (!useStorage || typeof window === "undefined") return rows;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored !== null) {
        const data: unknown = JSON.parse(stored);
        if (Array.isArray(data) && data.every(row =>
          row && typeof row.id === "string" && typeof row.text === "string",
        )) rows = data;
      }
    } catch {
      // 浏览器禁用存储时，本次会话仍可管理屏蔽词。
      useStorage = false;
    }
    return rows;
  }

  function save(next: BlockedWord[]) {
    rows = next;
    if (!useStorage || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(rows));
    } catch {
      useStorage = false;
    }
  }

  return {
    async list() {
      return read().slice();
    },
    async add(text) {
      const normalized = normalizeDanmakuText(text);
      if (!normalized) throw new Error("请输入屏蔽词。");
      const current = read();
      const existing = current.find(row => normalizeDanmakuText(row.text) === normalized);
      if (existing) return existing;
      const word = { id: globalThis.crypto?.randomUUID?.() ?? `word-${Date.now()}-${Math.random()}`, text: text.trim() };
      save([...current, word]);
      return word;
    },
    async remove(id) {
      save(read().filter(row => row.id !== id));
    },
  };
}

export const mockBlockedWordsApi = createMockBlockedWordsApi();
