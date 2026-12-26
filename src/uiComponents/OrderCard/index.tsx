import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { useState } from "react";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface OrderCardItem {
  id: string;
  status: string;
  goods: { name: string; quantity: number; price: number }[];
  tracking?: string;
}
export interface OrderCardProps extends EditableProps<OrderCardItem> {
  tracking?: boolean;
  actions?: boolean;
  onView?: (order: OrderCardItem) => void;
}
export function OrderCard(props: OrderCardProps) {
  return <OrderCardView key={useRecordScopeKey(props)} {...props} />;
}

function OrderCardView(props: OrderCardProps) {
  const { tracking = true, actions = true, emptyText = "暂时没有相关订单" } = props;
  const [detail, set] = useState("");
  return (
    <Panel<OrderCardItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.status === "string" &&
        Array.isArray(item.goods) &&
        item.goods.every(
          (g) =>
            g && typeof g.name === "string" && Number.isFinite(g.price) && Number.isSafeInteger(g.quantity),
        )
      }
    >
      {({ rows, commit }) =>
        rows.map((r) => (
          <article key={r.id} className="rc-box rc-stack">
            <div className="rc-row">
              <strong style={{ flex: "1 1 140px" }}>订单 {r.id}</strong>
              <span className="rc-tag">{r.status}</span>
            </div>
            {r.goods.map((g, i) => (
              <div key={i} className="rc-row">
                {g.name} × {g.quantity} · {formatCurrency(g.price)}
              </div>
            ))}
            {tracking && r.tracking && <p className="rc-muted">物流 · {r.tracking}</p>}
            <div className="rc-row">
              <b className="rc-price">
                {formatCurrency(
                  r.goods.reduce((sum, g) => sum + Math.round(g.price * 100) * g.quantity, 0) / 100,
                )}
              </b>
              {actions && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      set(detail === r.id ? "" : r.id);
                      props.onView?.(r);
                    }}
                  >
                    订单详情
                  </button>
                  {["待付款", "待收货"].includes(r.status) && (
                    <button
                      type="button"
                      className="rc-primary"
                      onClick={() =>
                        commit(
                          rows.map((v) =>
                            v === r ? { ...r, status: r.status === "待收货" ? "已完成" : "已取消" } : v,
                          ),
                        )
                      }
                    >
                      {r.status === "待收货" ? "确认收货" : "取消订单"}
                    </button>
                  )}
                </>
              )}
            </div>
            {detail === r.id && (
              <p>
                共 {r.goods.reduce((n, g) => n + g.quantity, 0)} 件 · {r.tracking || "暂无物流记录"}
              </p>
            )}
          </article>
        ))
      }
    </Panel>
  );
}
