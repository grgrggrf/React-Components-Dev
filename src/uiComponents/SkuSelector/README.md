# 商品规格选择器

调试入口 `/sku-selector`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

所有 sku 使用同一组选项键。再次点击已选值取消，缺货组合不可选。保留 utils/formatCurrency。

```tsx
import { SkuSelector } from "./uiComponents/SkuSelector";

export default function Example() {
  return (
    <SkuSelector
      items={[
        { id: "1", options: { 颜色: "黑色", 容量: "16 L" }, price: 239, stock: 5 },
        { id: "2", options: { 颜色: "黑色", 容量: "28 L" }, price: 299, stock: 0 },
        { id: "3", options: { 颜色: "米白", 容量: "28 L" }, price: 289, stock: 12 },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface SkuSelectorItem { id:string;options:Record<string,string>;price:number;stock:number }
onConfirm?:(sku:SkuSelectorItem,count:number)=>void
```

- `limit` 单次限购，默认 `8`
- `button` 确认文案，默认 `确认规格`
- `emptyText` 默认显示「暂无可售规格」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
