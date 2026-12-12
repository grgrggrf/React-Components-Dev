# prepareAttachmentForUpload

用于表格、表单和工单的附件选择流程。传入浏览器的 `File`，得到可提交的文件、处理前后字节数和单文件上限检查结果。函数只在本机处理文件，上传地址、请求时机和表单字段名由调用方决定。

## 在上传前使用

下面的例子将单文件上限设为 50 MiB。若选择一个 200 MiB 视频，函数先尝试转码，只有实际返回的文件满足上限才加入表单。

```ts
import { prepareAttachmentForUpload } from '../utils';

async function makeUploadBody(file: File, signal: AbortSignal) {
  const result = await prepareAttachmentForUpload(file, {
    maxBytes: 50 * 1024 * 1024,
    signal,
  });
  if (!result.metLimit) {
    throw new Error(`${file.name} 处理后仍超过 50 MiB`);
  }
  const body = new FormData();
  body.append('attachment', result.file, result.file.name);
  return body;
}
```

## 参数

| 参数 | 默认值 | 含义 |
| --- | --- | --- |
| `maxBytes` | 无上限 | 最终文件的硬上限，单位为字节。接受非负安全整数，等于上限可提交。 |
| `imageTargetBytes` | 500 KiB | 图片的压缩目标，正整数字节。 |
| `videoTargetBytes` | 50 MiB | 视频的压缩目标，正整数字节。 |
| `signal` | 无 | 支持 `AbortController`。取消后 Promise 以 `signal.reason` 拒绝。 |
| `onProgress` | 无 | 视频编码进度回调，参数从 0 到 1。图片、直接返回的文件和文件上传本身不会触发此回调。 |

图片和视频取各自目标与硬上限中的较小值。已达目标的文件直接返回。优先根据 MIME 分类，浏览器未提供 MIME 或提供 `application/octet-stream` 时使用扩展名。静态图片复用 [compressImage](../compressImage/README.md)，视频使用 [compressVideo](../compressVideo/README.md)。Word、Excel、PDF 等文档保留原件并按原大小判断。

## 返回值

| 字段 | 用法 |
| --- | --- |
| `file` | 实际要提交的文件。转码可能改变扩展名和 MIME，构造上传请求时使用此文件的名称。 |
| `originalBytes`、`finalBytes` | 原文件和最终文件的实际字节数，可用于显示节省空间。 |
| `metLimit` | 最终大小是否满足 `maxBytes`。省略硬上限时为 `true`。 |
| `reason` | `compressed` 已减小，`within-limits` 原文件已达目标，`passthrough` 为直接提交的其他附件。`gif`、`animated`、`vector` 表示保留相应图像。视频不支持、预算过低、无收益或处理失败的原因见视频工具文档。 |

例如视频目标为 20 MiB、上传上限为 50 MiB，压缩得到 24 MiB 时，`metLimit` 为 `true`。若设备无法转码 200 MiB 原件且上限仍为 50 MiB，则返回该原件和 `metLimit: false`。调用方可以据此显示原因并阻止提交。

## 表格里的行为

`BusinessTable` 和 `WorksheetTable` 共用记录弹窗。多选文件按选择顺序串行处理，等待中或处理中的文件可单独取消，关闭草稿会终止剩余任务。处理结束后，可在草稿里预览、下载或移除最终文件。提交时 `source.save` 收到这些文件，服务端可按相同的字节上限校验。
