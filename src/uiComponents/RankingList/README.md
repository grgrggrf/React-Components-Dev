# 排名榜

调试入口 `/ranking-list`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

按数值从高到低排列，同分共享名次并跳过后续位置。previous 为上期排名。

```tsx
import { RankingList } from "./uiComponents/RankingList";

export default function Example() {
  return (
    <RankingList
      items={[
        { name: "华东区", value: 580, previous: 2 },
        { name: "华北区", value: 430, previous: 1 },
        { name: "华南区", value: 430, previous: 4 },
        { name: "西南区", value: 270, previous: 3 },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface RankingListItem {
  name: string;
  value: number;
  previous?: number;
}
```

- `size` 每页数量，默认 `3`
- `unit` 单位，默认 `单`
- `showChange` 显示名次变化，默认 `true`
- `emptyText` 默认显示「暂无排名数据」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
