import { useState } from "react";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface RankingListItem {
  name: string;
  value: number;
  previous?: number;
}
export interface RankingListProps extends RecordsProps<RankingListItem> {
  size?: number;
  unit?: string;
  showChange?: boolean;
}
export function RankingList(props: RankingListProps) {
  return <RankingListView key={useRecordScopeKey(props)} {...props} />;
}

function RankingListView(props: RankingListProps) {
  const { size = 3, unit = "单", showChange = true, emptyText = "暂无排名数据" } = props;
  const [page, go] = useState(0);
  return (
    <Panel<RankingListItem>
      {...props}
      emptyText={emptyText}
      validate={(item) => typeof item.name === "string" && Number.isFinite(item.value)}
    >
      {({ rows }) => {
        const sorted = [...rows].sort((a, b) => b.value - a.value);
        const ranks = new Map<number, number>();
        sorted.forEach((r, i) => {
          if (!ranks.has(r.value)) ranks.set(r.value, i + 1);
        });
        const count = Math.max(1, Math.trunc(size)),
          last = Math.ceil(rows.length / count) - 1;
        const current = Math.min(page, last);
        return (
          <>
            {sorted.slice(current * count, current * count + count).map((r, i) => {
              const rank = ranks.get(r.value) ?? 0;
              const delta = (r.previous ?? rank) - rank;
              return (
                <div className="rc-box rc-row" key={i}>
                  <b
                    style={{
                      background: ["#ffc95c", "#c6d1e2", "#eab184"][rank - 1] ?? "#e4e8eb",
                      padding: "4px 12px",
                      borderRadius: 8,
                      color: "#19252c",
                    }}
                  >
                    {rank}
                  </b>
                  <strong style={{ flex: "1 1 100px" }}>{r.name}</strong>
                  {r.value} {unit}{" "}
                  {showChange && (
                    <span className="rc-tag">
                      {delta > 0 ? "↑ " + delta : delta < 0 ? "↓ " + -delta : "—"}
                    </span>
                  )}
                </div>
              );
            })}
            {last > 0 && (
              <div className="rc-row">
                <button type="button" disabled={!current} onClick={() => go(current - 1)}>
                  上一页
                </button>
                {current + 1} / {last + 1}
                <button type="button" disabled={current === last} onClick={() => go(current + 1)}>
                  下一页
                </button>
              </div>
            )}
          </>
        );
      }}
    </Panel>
  );
}
