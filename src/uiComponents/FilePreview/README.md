# 文件预览

调试入口 `/file-preview`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

依赖 ExcelJS 及 utils/resolveHttpUrl。仅打开可信文件。表格使用本地选择的 xlsx 首表最多 100 行 30 列（文件上限 10 MB），文本截取前 200 KB。远程表格请先转换为 PDF 或文本。PDF 依赖浏览器内置阅读器，Office 其他格式提供下载。

```tsx
import { FilePreview } from "./uiComponents/FilePreview";

export default function Example() {
  return (
    <FilePreview
      items={[
        { name: "交付清单.txt", text: "01 采购合同\\n02 发货凭证\\n03 签收记录" },
        { name: "海岸.webp", url: "/carousel/coast.webp" },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface FilePreviewItem {
  name: string;
  text?: string;
  url?: string;
}
```

- `height` 预览高度，默认 `340`
- `pickable` 允许本地选取，默认 `true`
- `emptyText` 默认显示「暂无预览文件」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
