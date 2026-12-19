# 互动操作栏

调试入口 `/interaction-bar`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

items 传一条互动统计或空数组。点赞与点踩互斥。保留 utils/copyText 和 resolveHttpUrl。

```tsx
import { InteractionBar } from "./uiComponents/InteractionBar";

export default function Example() {
  return (
    <InteractionBar
      items={[{ likes: 32, dislikes: 1, stars: 6, liked: false, disliked: false, starred: false }]}
    />
  );
}
```

## 数据及参数

```ts
interface InteractionBarItem {
  likes: number;
  dislikes: number;
  stars: number;
  liked?: boolean;
  disliked?: boolean;
  starred?: boolean;
}
```

- `share` 允许分享，默认 `true`
- `link` 分享链接，默认 ``
- `counts` 显示数量，默认 `true`
- `emptyText` 默认显示「暂无互动，来留下第一份喜欢吧！」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
