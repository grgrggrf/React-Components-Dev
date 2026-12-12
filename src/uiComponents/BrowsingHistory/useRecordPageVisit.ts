import { useEffect, useRef } from "react";
import { defaultHistoryStore } from "./localStore";
import type { BrowsingHistoryStore, HistoryEntry, HistoryVisit } from "./types";
import { knownVideoDuration } from "./videoDuration";

/** 放在站点的路由布局中。为同一页面的多次导航传入 location.key。 */
export function useRecordPageVisit(
  visit: HistoryVisit | null,
  navigationKey = visit?.href,
  store: BrowsingHistoryStore = defaultHistoryStore,
  onError?: (error: unknown) => void,
) {
  const last = useRef<{
    store: BrowsingHistoryStore; key?: string; href: string; duration?: number;
    id: Promise<HistoryEntry["id"] | void>;
  } | null>(null);
  useEffect(() => {
    if (!visit) { last.current = null; return; }
    function report(error: unknown) {
      if (onError) onError(error);
      else console.warn("未能保存本次浏览记录", error);
    }
    const current = last.current;
    const seconds = visit.durationSeconds;
    if (current?.store === store && current.key === navigationKey && current.href === visit.href) {
      if (visit.type === "video" && knownVideoDuration(seconds) && seconds !== current.duration && store.setVideoDuration) {
        current.duration = seconds;
        void current.id.then(id => {
          if (typeof id === "string" || typeof id === "number") return store.setVideoDuration?.(id, seconds);
        }).catch(report);
      }
      return;
    }
    let assignedId: HistoryEntry["id"] | undefined;
    const id = store.record(visit, saved => { assignedId = saved; }).then(() => assignedId).catch(report);
    last.current = { store, key: navigationKey, href: visit.href, duration: seconds, id };
  }, [store, navigationKey, visit, onError]);
}
