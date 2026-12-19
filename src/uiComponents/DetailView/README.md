# 业务详情

调试入口 `/detail-view`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/formatCurrency 和 resolveHttpUrl，替换示例附件。前端遮挡仅用于展示，服务端须按权限裁剪数据。

```tsx
import { DetailView } from "./uiComponents/DetailView";

export default function Example() {
  return (
    <DetailView
      items={[
        { group: "客户信息", label: "客户名称", value: "青禾科技" },
        { group: "客户信息", label: "联系电话", value: "13800001234", private: true },
        { group: "合同信息", label: "合同金额", value: 23000, money: true },
        { group: "合同信息", label: "附件", url: "/carousel/mountain.webp", value: "查看附件" },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface DetailViewItem {
  group: string;
  label: string;
  value?: string | number | null;
  money?: boolean;
  private?: boolean;
  url?: string;
}
```

- `mask` 隐藏敏感字段，默认 `true`
- `fallback` 缺失值占位，默认 `—`
- `emptyText` 默认显示「暂无详情信息」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
