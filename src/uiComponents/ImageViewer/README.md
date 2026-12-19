# 图片查看器

调试入口 `/image-viewer`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils/resolveHttpUrl。示例照片位于 public/carousel，迁移时替换为自己的 HTTP(S) 资源。

```tsx
import { ImageViewer } from "./uiComponents/ImageViewer";

export default function Example() {
  return (
    <ImageViewer
      items={[
        { name: "海岸", url: "/carousel/coast.webp" },
        { name: "远山", url: "/carousel/mountain.webp" },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface ImageViewerItem {
  name: string;
  url: string;
}
```

- `height` 预览高度，默认 `360`
- `thumbnails` 底部缩略图，默认 `true`
- `emptyText` 默认显示「暂无可查看的图片」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
