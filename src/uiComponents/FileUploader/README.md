# 文件上传

调试入口 `/file-uploader`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

保留 utils 下的 formatBytes、prepareAttachmentForUpload 及压缩依赖。upload 接收预处理文件、取消信号、提交标识和 0 到 1 的进度回调。重试复用标识，服务端须去重并校验文件。移除仅清理本地队列。

```tsx
import { FileUploader } from "./uiComponents/FileUploader";

export default function Example() {
  return <FileUploader items={[{ name: "采购清单.xlsx", bytes: 25842 }]} />;
}
```

## 数据及参数

```ts
interface FileUploaderItem { name:string; bytes:number }
upload?:(file:File,operation:Operation,progress:(fraction:number)=>void)=>Promise<void>
```

- `maxMB` 单文件上限（MB），默认 `20`
- `limit` 文件数量上限，默认 `8`
- `compress` 自动压缩，默认 `true`
- `accept` 允许格式，默认 `.png,.jpg,.jpeg,.webp,.mp4,.pdf,.xlsx,.txt`
- `auto` 自动上传，默认 `false`
- `emptyText` 默认显示「暂未选择文件，点击或拖动文件到这里上传」。
- 用 `items` 提供数据，也可传入稳定的 `load(signal)` 读取远端数据。
