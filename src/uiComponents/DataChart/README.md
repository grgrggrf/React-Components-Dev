# 通用图表

调试入口 `/data-chart`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

按需引入 echarts 图表、SVG 渲染器。value 为 null 时折线断开。饼图与雷达图接受非负完整数据。

```tsx
import { DataChart } from "./uiComponents/DataChart";

export default function Example() {
  return (
    <DataChart
      items={[
        { name: "一月", value: 45 },
        { name: "二月", value: 62 },
        { name: "三月", value: 55 },
        { name: "四月", value: 92 },
        { name: "五月", value: 81 },
        { name: "六月", value: 108 },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface DataChartItem {
  name: string;
  value: number | null;
}
```

- `kind` 图表类型，默认 `折线图`，可选 折线图、柱状图、饼图、面积图、雷达图
- `height` 图表高度，默认 `330`
- `legend` 显示图例，默认 `true`
- `series` 系列名称，默认 `新增客户`
- `emptyText` 默认显示「暂无图表数据」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
