import { delay } from "../../utils/delay/delay.ts";
import { RequestError } from "../../utils/network/request.ts";
import { changeFavorites, emptyFavorites, FavoriteInputError } from "./model.ts";
import type { FavoriteData, FavoriteReceipt, FavoriteSource } from "./model.ts";

export type FavoriteFault = "offline" | "network" | "timeout" | "server" | "save" | "lost";
export function createFavoriteMock(initial: FavoriteData = emptyFavorites(), options: {
  latency?: number; fault?: FavoriteFault;
} = {}): FavoriteSource {
  let current = initial;
  let fault = options.fault;
  let last: { id: string; before: FavoriteData } | undefined;
  const receipts = new Map<string, FavoriteReceipt>();
  const wait = (signal: AbortSignal) => delay(options.latency ?? 0, { signal });
  return {
    async load(signal) {
      await wait(signal);
      signal.throwIfAborted();
      if (fault && fault !== "save" && fault !== "lost") {
        const failure = fault;
        fault = undefined;
        throw new RequestError(failure === "server" ? 500 : failure);
      }
      return current;
    },
    async save({ requestId, revision, action }, signal) {
      await wait(signal);
      signal.throwIfAborted();
      const previous = receipts.get(requestId);
      if (previous) return previous;
      if (fault === "save") { fault = undefined; throw new RequestError(500); }
      if (current.revision !== revision) throw new RequestError(409);
      const before = current;
      if (action.type === "undo") {
        if (!last || last.id !== action.previousRequestId) throw new FavoriteInputError("仅能撤销最近一次操作。");
        current = { ...last.before, revision: revision + 1 };
        last = undefined;
      } else {
        current = changeFavorites(current, action);
        last = { id: requestId, before };
      }
      const receipt = { requestId, data: current };
      receipts.set(requestId, receipt);
      if (receipts.size > 32) {
        const oldest = receipts.keys().next().value;
        if (oldest) receipts.delete(oldest);
      }
      // 模拟已落库但回执丢失，核对必须早于重发。
      if (fault === "lost") { fault = undefined; throw new RequestError("lost"); }
      return receipt;
    },
    async check(id, signal) {
      await wait(signal);
      signal.throwIfAborted();
      return receipts.get(id) ?? "missing";
    },
  };
}
