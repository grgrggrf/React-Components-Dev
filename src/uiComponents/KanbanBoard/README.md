# 拖拽看板

调试入口 `/kanban-board`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

依赖 @dnd-kit/react。拖到任务上方插入，拖到分组末尾追加。移动下拉和上下移按钮提供触摸及键盘替代操作。

```tsx
import { KanbanBoard } from "./uiComponents/KanbanBoard";

export default function Example() {
  return (
    <KanbanBoard
      items={[
        { id: "1", title: "整理客户反馈", column: "待处理" },
        { id: "2", title: "核对数据", column: "待处理" },
        { id: "3", title: "制作样稿", column: "进行中" },
        { id: "4", title: "确认范围", column: "已完成" },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface KanbanBoardItem {
  id: string;
  title: string;
  column: string;
}
```

- `columns` 分组名称（逗号分隔），默认 `待处理,进行中,已完成`
- `add` 允许新建任务，默认 `true`
- `emptyText` 默认显示「暂无任务，创建第一个任务吧！」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
