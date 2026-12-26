import { useState } from "react";
import { BrowsingHistory, createLocalHistoryStore, type BrowsingHistoryStore } from "../../src/uiComponents/BrowsingHistory";
import { RequestError } from "../../src/utils/network/request";

export default function History() {
  const [store] = useState<BrowsingHistoryStore>(() => {
    const local = createLocalHistoryStore("standalone-qa");
    let reads = 0;
    return {
      ...local,
      async list(query) {
        if (reads++ === 0) throw new RequestError("timeout");
        return query.search ? { entries: [], total: 0 } : {
          total: 1, entries: [{ id: "record", title: "恢复后的浏览记录", href: "/article", visitedAt: Date.now() }],
        };
      },
      async remove() { throw new RequestError(503); },
    };
  });
  const [grid, setGrid] = useState(false);
  return <>
    <button onClick={() => setGrid(true)}>改为网格</button>
    <BrowsingHistory store={store} layout={grid ? "grid" : "list"} loading="lazy" columns={2} pageSize={1} />
  </>;
}
