# 商品卡片

调试入口 `/product-card`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/resolveHttpUrl 和 formatCurrency，替换 public/carousel 示例图。onPick 通知宿主选购意图。

```tsx
import { ProductCard } from "./uiComponents/ProductCard";

export default function Example() {
  return (
    <ProductCard
      items={[
        {
          id: "1",
          name: "山野轻行 · 防水旅行背包",
          price: 269,
          stock: 10,
          sales: 120,
          tag: "新品",
          image: "/carousel/mountain.webp",
        },
        {
          id: "2",
          name: "海岛旅行摄影集",
          price: 89,
          stock: 0,
          sales: 328,
          tag: "特价",
          image: "/carousel/coast.webp",
        },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface ProductCardItem { id:string;name:string;price:number;stock:number;sales?:number;tag?:string;image?:string;offline?:boolean }
onPick?:(item:ProductCardItem)=>void
```

- `sales` 显示销量，默认 `true`
- `stock` 显示库存，默认 `true`
- `button` 选购文案，默认 `选择商品`
- `emptyText` 默认显示「暂无上架商品」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
