import { formatCurrency } from "../../utils/formatCurrency/formatCurrency";
import { useState } from "react";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { Panel, type RecordsProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface ProductCardItem {
  id: string;
  name: string;
  price: number;
  stock: number;
  sales?: number;
  tag?: string;
  image?: string;
  offline?: boolean;
}
export interface ProductCardProps extends RecordsProps<ProductCardItem> {
  sales?: boolean;
  stock?: boolean;
  button?: string;
  onPick?: (item: ProductCardItem) => void;
}
export function ProductCard(props: ProductCardProps) {
  return <ProductCardView key={useRecordScopeKey(props)} {...props} />;
}

function ProductCardView(props: ProductCardProps) {
  const { sales = true, stock = true, button = "选择商品", emptyText = "暂无上架商品" } = props;
  const [picked, set] = useState("");
  return (
    <Panel<ProductCardItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.name === "string" &&
        Number.isFinite(item.price) &&
        item.price >= 0 &&
        Number.isSafeInteger(item.stock) &&
        item.stock >= 0
      }
    >
      {({ rows }) => (
        <div className="rc-grid">
          {rows.map((r) => (
            <article key={r.id} className="rc-box rc-stack">
              {resolveHttpUrl(r.image) && (
                <img
                  alt={r.name}
                  src={r.image}
                  style={{ width: "100%", borderRadius: 10, aspectRatio: "1.8", objectFit: "cover" }}
                  onError={(e) => {
                    e.currentTarget.alt = "图片加载失败";
                  }}
                />
              )}
              <div className="rc-row">
                {r.tag && <span className="rc-tag">{r.tag}</span>}
                <strong>{r.name}</strong>
              </div>
              <div className="rc-row">
                <b className="rc-price">{formatCurrency(r.price)}</b>
                {sales && <small>已售 {r.sales ?? 0}</small>}
                {stock && <small>库存 {r.stock}</small>}
              </div>
              <button
                type="button"
                className="rc-primary"
                disabled={r.offline || !r.stock}
                onClick={() => {
                  set(r.id);
                  props.onPick?.(r);
                }}
              >
                {r.offline ? "已下架" : !r.stock ? "暂时缺货" : picked === r.id ? "已选择" : button}
              </button>
            </article>
          ))}
        </div>
      )}
    </Panel>
  );
}
