import { useMemo } from "react";
import { BrowsingHistory } from "./BrowsingHistory";
import { createLocalHistoryStore } from "./localStore";
import type { HistoryEntry } from "./types";

/** 示例数据使用单独的存储空间，不会读取或清空站点的真实历史。 */
export function DemoHistory({ scope, onOpen }: { scope: string; onOpen: (entry: HistoryEntry) => void }) {
  const store = useMemo(() => createLocalHistoryStore("layout-demo:" + scope, {
    initialVisits: () => ["山海之间", "松林里的清晨", "灯塔值班室"].map((title, i) => ({
      title, type: "article", href: "/read/" + (i + 1), visitedAt: Date.now() - (i + 1) * 3600000,
    })),
  }), [scope]);
  return <BrowsingHistory store={store} onOpen={onOpen} pageSize={4} layout="list" />;
}
