import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { cartSummary } from "./cart";
import { useState } from "react";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface ShoppingCartItem {
  id: string;
  name: string;
  price: number;
  stock: number;
  quantity: number;
  selected: boolean;
  offline?: boolean;
}
export interface ShoppingCartProps extends EditableProps<ShoppingCartItem> {
  remove?: boolean;
  checkout?: string;
  onCheckout?: (selected: ShoppingCartItem[], cents: number) => void;
}
export function ShoppingCart(props: ShoppingCartProps) {
  return <ShoppingCartView key={useRecordScopeKey(props)} {...props} />;
}

function ShoppingCartView(props: ShoppingCartProps) {
  const { remove = true, checkout = "去结算", emptyText = "购物车还是空的，去看看喜欢的商品吧！" } = props;
  const [notice, set] = useState("");
  return (
    <Panel<ShoppingCartItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.name === "string" &&
        Number.isFinite(item.price) &&
        item.price >= 0 &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0 &&
        Number.isSafeInteger(item.stock) &&
        item.stock >= 0
      }
    >
      {({ rows, commit }) => {
        const { available, selected, cents } = cartSummary(rows);
        function update(item: ShoppingCartItem, patch: Partial<ShoppingCartItem>) {
          set("");
          commit(rows.map((r) => (r === item ? { ...r, ...patch } : r)));
        }
        return (
          <>
            {rows.map((r) => (
              <div key={r.id} className="rc-box rc-row">
                <input
                  type="checkbox"
                  aria-label={r.name}
                  checked={available.includes(r) && r.selected}
                  disabled={!available.includes(r)}
                  onChange={(e) => update(r, { selected: e.target.checked })}
                />
                <b style={{ flex: "1 1 150px" }}>{r.name}</b>
                {formatCurrency(r.price)}
                {r.offline ? (
                  "已下架"
                ) : !r.stock ? (
                  "暂时缺货"
                ) : (
                  <>
                    {r.quantity > r.stock && "库存不足，请减少数量"}
                    <button
                      type="button"
                      disabled={r.quantity <= 1}
                      onClick={() => update(r, { quantity: Math.min(r.stock, r.quantity - 1) })}
                    >
                      −
                    </button>
                    {r.quantity}
                    <button
                      type="button"
                      disabled={r.quantity >= r.stock}
                      onClick={() => update(r, { quantity: r.quantity + 1 })}
                    >
                      +
                    </button>
                  </>
                )}
                {remove && (
                  <button
                    type="button"
                    onClick={() => {
                      set("");
                      commit(rows.filter((v) => v !== r));
                    }}
                  >
                    移除
                  </button>
                )}
              </div>
            ))}
            <div className="rc-row">
              <label>
                <input
                  type="checkbox"
                  disabled={!available.length}
                  checked={!!available.length && selected.length === available.length}
                  onChange={(e) => {
                    set("");
                    commit(rows.map((r) => ({ ...r, selected: e.target.checked && available.includes(r) })));
                  }}
                />{" "}
                全选
              </label>
              <strong className="rc-price">合计 {formatCurrency(cents / 100)}</strong>
              <button
                type="button"
                className="rc-primary"
                disabled={!selected.length}
                onClick={() => {
                  if (props.onCheckout) props.onCheckout(selected, cents);
                  else set("已选择 " + selected.length + " 种商品，仅演示结算");
                }}
              >
                {checkout}
              </button>
            </div>
            <span role="status">{notice}</span>
          </>
        );
      }}
    </Panel>
  );
}
