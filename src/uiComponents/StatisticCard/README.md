# 数据统计卡片

调试入口 `/statistic-card`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/formatCurrency。previous 和 year 分别表示上一期与上年同期。基数为零时不显示增幅。

```tsx
import { StatisticCard } from "./uiComponents/StatisticCard";

export default function Example() {
  return (
    <StatisticCard
      items={[
        {
          name: "本月销售额",
          value: 128560,
          previous: 96300,
          year: 88000,
          trend: [20, 38, 27, 30, 46, 40, 56],
        },
        {
          name: "新增订单",
          value: 846,
          previous: 902,
          year: 640,
          trend: [55, 42, 51, 28, 33, 24],
          count: true,
        },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface StatisticCardItem {
  name: string;
  value: number;
  previous?: number;
  year?: number;
  trend?: number[];
  count?: boolean;
}
```

- `money` 显示货币符号，默认 `true`
- `trend` 显示迷你趋势图，默认 `true`
- `emptyText` 默认显示「暂无统计数据」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
