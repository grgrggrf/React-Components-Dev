import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { Panel, type RecordsProps } from "../../shared/records/Panel";

export interface StatisticCardItem {
  name: string;
  value: number;
  previous?: number;
  year?: number;
  trend?: number[];
  count?: boolean;
}
export interface StatisticCardProps extends RecordsProps<StatisticCardItem> {
  money?: boolean;
  trend?: boolean;
}
export function StatisticCard(props: StatisticCardProps) {
  const { money = true, trend = true, emptyText = "暂无统计数据" } = props;
  return (
    <Panel<StatisticCardItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.name === "string" &&
        Number.isFinite(item.value) &&
        (!item.trend || (Array.isArray(item.trend) && item.trend.every(Number.isFinite)))
      }
    >
      {({ rows }) => (
        <div className="rc-grid">
          {rows.map((item, i) => {
            function change(base?: number) {
              if (!base) return "—";
              const diff = (item.value - base) / Math.abs(base);
              return (diff > 0 ? "↑ " : diff < 0 ? "↓ " : "") + Math.abs(100 * diff).toFixed(1) + "%";
            }
            const list = item.trend?.slice(-180) ?? [];
            const low = Math.min(...list),
              range = Math.max(...list) - low || 1;
            return (
              <div className="rc-box rc-stack" key={i}>
                <h3>{item.name}</h3>
                <strong style={{ fontSize: "clamp(24px,6cqi,36px)", fontVariantNumeric: "tabular-nums" }}>
                  {money && !item.count ? formatCurrency(item.value) : item.value.toLocaleString()}
                </strong>
                <div className="rc-row">
                  <span className="rc-tag">环比 {change(item.previous)}</span>同比 {change(item.year)}
                </div>
                {trend && list.length > 1 && (
                  <svg role="img" aria-label="近期趋势" viewBox="0 0 300 64" width="100%" height="70">
                    <polyline
                      points={list
                        .map((v, j) =>
                          [(j * 300) / (list.length - 1), 59 - ((v - low) * 54) / range].join(","),
                        )
                        .join(" ")}
                      fill="none"
                      stroke="var(--rc-accent,#087775)"
                      strokeWidth="3"
                    />
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
