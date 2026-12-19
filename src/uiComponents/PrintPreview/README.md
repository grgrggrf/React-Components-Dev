# 打印预览

调试入口 `/print-preview`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/formatCurrency。按每页条数生成逻辑分页，打印时复制单据到独立 iframe。长文本和超量行可能触发浏览器额外分页，请按纸张调整条数。

```tsx
import { PrintPreview } from "./uiComponents/PrintPreview";

export default function Example() {
  return (
    <PrintPreview
      items={[
        { id: "PO-001", name: "入库单", amount: 239 },
        { id: "PO-002", name: "调拨单", amount: 478 },
        { id: "PO-003", name: "发货单", amount: 717 },
        { id: "PO-004", name: "入库单", amount: 956 },
        { id: "PO-005", name: "调拨单", amount: 1195 },
        { id: "PO-006", name: "发货单", amount: 1434 },
        { id: "PO-007", name: "入库单", amount: 1673 },
        { id: "PO-008", name: "调拨单", amount: 1912 },
        { id: "PO-009", name: "发货单", amount: 2151 },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface PrintPreviewItem {
  id: string;
  name: string;
  amount: number;
}
```

- `header` 页眉，默认 `青禾商贸 · 月度清单`
- `footer` 页脚，默认 `复核人 ______________`
- `landscape` A4 横向，默认 `false`
- `size` 每页条数，默认 `6`
- `emptyText` 默认显示「暂无可打印的记录」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
