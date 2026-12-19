import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { Panel, type RecordsProps } from "../../shared/records/Panel";

export interface DetailViewItem {
  group: string;
  label: string;
  value?: string | number | null;
  money?: boolean;
  private?: boolean;
  url?: string;
}
export interface DetailViewProps extends RecordsProps<DetailViewItem> {
  mask?: boolean;
  fallback?: string;
}
export function DetailView(props: DetailViewProps) {
  const { mask = true, fallback = "—", emptyText = "暂无详情信息" } = props;
  return (
    <Panel<DetailViewItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.group === "string" &&
        typeof item.label === "string" &&
        (item.value == null || ["number", "string"].includes(typeof item.value))
      }
    >
      {({ rows }) =>
        [...new Set(rows.map((r) => r.group))].map((group) => (
          <div className="rc-box rc-stack" key={group}>
            <h3>{group}</h3>
            <dl className="rc-grid">
              {rows
                .filter((v) => v.group === group)
                .map((r, i) => {
                  const raw = String(r.value ?? "");
                  const url = resolveHttpUrl(r.url);
                  return (
                    <div key={i}>
                      <dt className="rc-muted">{r.label}</dt>
                      <dd>
                        {!raw ? (
                          fallback
                        ) : r.private && mask ? (
                          "•••• " + (raw.length > 4 ? raw.slice(-4) : "")
                        ) : url ? (
                          <a className="rc-tag" href={url} target="_blank" rel="noreferrer">
                            {raw} ↗
                          </a>
                        ) : r.money ? (
                          formatCurrency(r.value)
                        ) : (
                          raw
                        )}
                      </dd>
                    </div>
                  );
                })}
            </dl>
          </div>
        ))
      }
    </Panel>
  );
}
