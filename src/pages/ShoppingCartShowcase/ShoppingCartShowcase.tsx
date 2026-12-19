import { ShoppingCart } from "../../uiComponents/ShoppingCart";
import { Studio } from "../../components/Studio";
export default function ShoppingCartShowcase() {
  return (
    <Studio
      name="ShoppingCart"
      title="购物车"
      emptyText="购物车还是空的，去看看喜欢的商品吧！"
      items={[
        { id: "1", name: "山野轻行 · 防水旅行背包", price: 269, stock: 10, quantity: 1, selected: true },
        { id: "2", name: "海岛旅行摄影集", price: 89, stock: 0, quantity: 1, selected: false },
      ]}
      defaults={{ remove: true, checkout: "去结算" }}
      controls={[
        { key: "remove", label: "允许移除" },
        { key: "checkout", label: "结算文案" },
      ]}
      render={(props) => <ShoppingCart {...props} />}
    />
  );
}
