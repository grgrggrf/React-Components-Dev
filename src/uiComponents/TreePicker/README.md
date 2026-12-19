# 树形选择器

调试入口 `/tree-picker`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

依赖 antd。使用 load 异步读取完整树，各层 id 需全局唯一。

```tsx
import { TreePicker } from "./uiComponents/TreePicker";

export default function Example() {
  return (
    <TreePicker
      items={[
        {
          id: "a",
          label: "华东分部",
          children: [
            { id: "aa", label: "研发部" },
            { id: "ab", label: "销售部" },
          ],
        },
        { id: "b", label: "华南分部", children: [{ id: "ba", label: "产品部" }] },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface TreePickerItem { id:string;label:string;children?:TreePickerItem[];disabled?:boolean }
onChange?:(ids:string[])=>void
```

- `multiple` 允许多选，默认 `true`
- `cascade` 父子联动，默认 `true`
- `expand` 默认展开，默认 `true`
- `placeholder` 搜索提示，默认 `搜索部门`
- `emptyText` 默认显示「暂无可选节点」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
