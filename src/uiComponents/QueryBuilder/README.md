# 高级筛选器

调试入口 `/query-builder`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

根据首行字段构建本地筛选，方案保留在当前实例。onApply 返回匹配行。

```tsx
import { QueryBuilder } from "./uiComponents/QueryBuilder";

export default function Example() {
  return (
    <QueryBuilder
      items={[
        { id: "1", name: "蓝牙耳机", category: "数码", amount: 499 },
        { id: "2", name: "旅行背包", category: "户外", amount: 269 },
        { id: "3", name: "户外音箱", category: "数码", amount: 699 },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface QueryBuilderItem { id:string;[key:string]:string|number }
onApply?:(rows:QueryBuilderItem[])=>void
```

- `logic` 组间关系，默认 `并且`，可选 并且、或者
- `noResults` 无匹配提示，默认 `没有符合条件的记录`
- `emptyText` 默认显示「没有可筛选的记录」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
