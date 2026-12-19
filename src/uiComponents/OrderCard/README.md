# 订单卡片

调试入口 `/order-card`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/formatCurrency。支持待收货确认及待付款取消；真实订单状态由服务端复核。

```tsx
import { OrderCard } from "./uiComponents/OrderCard";

export default function Example() {
  return (
    <OrderCard
      items={[
        {
          id: "SO-1035",
          status: "待收货",
          goods: [{ name: "旅行背包", quantity: 1, price: 269 }],
          tracking: "快递已到达本市分拨中心",
        },
        { id: "SO-1034", status: "待付款", goods: [{ name: "旅行摄影集", quantity: 2, price: 89 }] },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface OrderCardItem { id:string;status:string;goods:{name:string;quantity:number;price:number}[];tracking?:string }
onView?:(order:OrderCardItem)=>void
```

- `tracking` 显示物流，默认 `true`
- `actions` 显示订单操作，默认 `true`
- `emptyText` 默认显示「暂时没有相关订单」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
