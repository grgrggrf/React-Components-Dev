# 购物车

调试入口 `/shopping-cart`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/formatCurrency。单价使用元，逐件换算为分后汇总。onCheckout 金额单位为分，必须由服务端复核价格、库存及优惠。

```tsx
import { ShoppingCart } from "./uiComponents/ShoppingCart";

export default function Example() {
  return (
    <ShoppingCart
      items={[
        { id: "1", name: "山野轻行 · 防水旅行背包", price: 269, stock: 10, quantity: 1, selected: true },
        { id: "2", name: "海岛旅行摄影集", price: 89, stock: 0, quantity: 1, selected: false },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface ShoppingCartItem { id:string;name:string;price:number;stock:number;quantity:number;selected:boolean;offline?:boolean }
onCheckout?:(selected:ShoppingCartItem[],cents:number)=>void
```

- `remove` 允许移除，默认 `true`
- `checkout` 结算文案，默认 `去结算`
- `emptyText` 默认显示「购物车还是空的，去看看喜欢的商品吧！」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
