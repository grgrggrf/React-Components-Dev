# 消息通知中心

调试入口 `/notification-center`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/resolveHttpUrl。提供 onOpen 时自行接管导航。全部已读作用于已加载的全部分类。

```tsx
import { NotificationCenter } from "./uiComponents/NotificationCenter";

export default function Example() {
  return (
    <NotificationCenter
      items={[
        { id: "1", category: "互动", title: "你的评论收到了一条回复", read: false, url: "/comments" },
        { id: "2", category: "业务", title: "订单已发货", read: false },
        { id: "3", category: "系统", title: "资料审核通过", read: true },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface NotificationCenterItem { id:string;category:string;title:string;read:boolean;url?:string }
onOpen?:(message:NotificationCenterItem)=>void
```

- `unread` 仅显示未读，默认 `false`
- `remove` 允许删除，默认 `true`
- `emptyText` 默认显示「暂时没有新消息」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
