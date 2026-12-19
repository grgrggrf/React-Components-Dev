# 收藏夹

调试入口 `/favorites`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

批量移动只处理当前筛选范围中勾选的条目，目标分组通过顶部输入框指定。

```tsx
import { Favorites } from "./uiComponents/Favorites";

export default function Example() {
  return (
    <Favorites
      items={[
        { id: "1", name: "产品设计指南", group: "文档" },
        { id: "2", name: "周末徒步路线", group: "生活" },
        { id: "3", name: "项目说明", group: "文档" },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface FavoritesItem {
  id: string;
  name: string;
  group: string;
}
```

- `batch` 启用批量操作，默认 `true`
- `groupName` 默认分组，默认 `默认收藏`
- `emptyText` 默认显示「还没有收藏任何内容，遇到喜欢的内容就收藏起来吧！」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
