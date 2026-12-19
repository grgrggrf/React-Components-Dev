# 内容发布器

调试入口 `/content-publisher`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

草稿仅保留于当前组件实例。save 通过 next[0] 获取新内容，使用 FormData 单独上传 files，服务端核验文件、审核内容并按 requestId 去重。

```tsx
import { ContentPublisher } from "./uiComponents/ContentPublisher";

export default function Example() {
  return <ContentPublisher items={[{ id: "1", text: "春日徒步，在山顶遇见云海。", topic: "旅行" }]} />;
}
```

## 数据及参数

```ts
interface ContentPublisherItem {
  id: string;
  text: string;
  topic?: string;
  files?: File[];
}
```

- `limit` 字数上限，默认 `500`
- `media` 允许附件，默认 `true`
- `button` 发布文案，默认 `发布动态`
- `emptyText` 默认显示「暂无发布内容，写下你的第一篇动态吧！」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
