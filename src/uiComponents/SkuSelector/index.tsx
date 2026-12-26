import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { useState } from "react";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface SkuSelectorItem {
  id: string;
  options: Record<string, string>;
  price: number;
  stock: number;
}
export interface SkuSelectorProps extends RecordsProps<SkuSelectorItem> {
  limit?: number;
  button?: string;
  onConfirm?: (sku: SkuSelectorItem, count: number) => void;
}
export function SkuSelector(props: SkuSelectorProps) {
  return <SkuSelectorView key={useRecordScopeKey(props)} {...props} />;
}

function SkuSelectorView(props: SkuSelectorProps) {
  const { limit = 8, button = "确认规格", emptyText = "暂无可售规格" } = props;
  const [choice, pick] = useState<Record<string, string>>({});
  const [quantity, change] = useState(1);
  const [confirmed, confirm] = useState("");
  return (
    <Panel<SkuSelectorItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        !!item.options &&
        Object.values(item.options).every((v) => typeof v === "string") &&
        Number.isFinite(item.price) &&
        item.price >= 0 &&
        Number.isSafeInteger(item.stock) &&
        item.stock >= 0
      }
    >
      {({ rows }) => {
        const keys = Object.keys(rows[0].options);
        const matches = (r: SkuSelectorItem, selected: Record<string, string>) =>
          r.stock > 0 && Object.entries(selected).every(([k, v]) => r.options[k] === v);
        const item = keys.every((k) => choice[k]) ? rows.find((r) => matches(r, choice)) : undefined;
        const max = Math.min(limit, item?.stock ?? 0);
        const count = Math.min(max, quantity);
        return (
          <>
            {keys.map((k) => (
              <div key={k} className="rc-row">
                <strong>{k}</strong>
                {[...new Set(rows.map((r) => r.options[k]))].map((v) => (
                  <button
                    type="button"
                    aria-pressed={choice[k] === v}
                    key={v}
                    disabled={!rows.some((r) => matches(r, { ...choice, [k]: v }))}
                    onClick={() => {
                      const next = { ...choice, [k]: v };
                      if (choice[k] === v) delete next[k];
                      pick(next);
                      change(1);
                      confirm("");
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            ))}
            <div className="rc-row">
              <button
                type="button"
                onClick={() => {
                  pick({});
                  confirm("");
                }}
              >
                清空选择
              </button>
              {item ? (
                <>
                  <b className="rc-price">{formatCurrency(item.price)}</b> 库存 {item.stock}
                  <button
                    type="button"
                    disabled={count <= 1}
                    onClick={() => {
                      change(count - 1);
                      confirm("");
                    }}
                  >
                    −
                  </button>
                  {count}
                  <button
                    type="button"
                    disabled={count >= max}
                    onClick={() => {
                      change(count + 1);
                      confirm("");
                    }}
                  >
                    +
                  </button>
                </>
              ) : rows.some((r) => r.stock) ? (
                "请选择完整规格"
              ) : (
                "已售罄"
              )}
            </div>
            <button
              type="button"
              className="rc-primary"
              disabled={!item || count < 1}
              onClick={() => {
                if (item) {
                  props.onConfirm?.(item, count);
                  confirm("已确认 " + Object.values(choice).join(" / ") + " × " + count);
                }
              }}
            >
              {button}
            </button>
            <span role="status">{confirmed}</span>
          </>
        );
      }}
    </Panel>
  );
}
