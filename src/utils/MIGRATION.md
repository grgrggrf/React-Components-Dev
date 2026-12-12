# 工具函数迁移指南

将工具复制到另一个 TypeScript 项目时，保留各目录在 `src/utils/` 下的相对位置。当前 17 个工具中，12 个直接或间接使用 npm 包，5 个可以单独复制使用。工具代码独立于 React 和本项目的 UI 组件。

## 整体复制

将整个 `src/utils/` 复制到目标项目，保留 `index.ts`。在目标项目中安装缺少的依赖。以下命令使用本项目 `package-lock.json` 锁定的版本。

```bash
npm install es-toolkit@1.53.1 pinyin-pro@3.29.5 browser-image-compression@2.0.2 mediabunny@1.66.6
```

在目标项目的 `src/App.tsx` 中，可以通过统一入口调用。

```ts
import { formatBytes, normalizeRating } from './utils';

formatBytes(1048576);         // '1 MiB'
normalizeRating(4.3, 5, 0.5); // 4.5
```

## 按函数复制

每行列出了该函数需要的**全部目录和 npm 包**，包括间接依赖。复制整行所列目录，保留目录里的辅助文件。选用多个函数时，相同的包只需安装一次。

| 函数 | 复制到 `src/utils/` 的目录 | 需要安装的 npm 包 | 依赖来源 |
| --- | --- | --- | --- |
| [debounce](./debounce/README.md) | `debounce/` | `es-toolkit` | 直接导入 |
| [throttle](./throttle/README.md) | `throttle/` | `es-toolkit` | 直接导入 |
| [clone](./clone/README.md) | `clone/` | `es-toolkit` | 直接导入 |
| [cloneDeep](./cloneDeep/README.md) | `cloneDeep/` | `es-toolkit` | 直接导入 |
| [clamp](./clamp/README.md) | `clamp/` | `es-toolkit` | 直接导出库中的函数 |
| [delay](./delay/README.md) | `delay/` | `es-toolkit` | 直接导入 |
| [clampFinite](./clampFinite/README.md) | `clampFinite/`、`clamp/` | `es-toolkit` | 调用 `clamp` |
| [normalizeRating](./normalizeRating/README.md) | `normalizeRating/`、`clampFinite/`、`clamp/` | `es-toolkit` | 通过 `clampFinite` 调用 `clamp` |
| [createSearchIndex](./search/README.md) | `search/` | `pinyin-pro` | 直接导入拼音转换函数 |
| [compressImage](./compressImage/README.md) | `compressImage/`，含 `imageFormat.ts` | `browser-image-compression` | 导入 Worker 脚本地址，按需加载压缩库 |
| [compressVideo](./compressVideo/README.md) | `compressVideo/`，含 `video.worker.ts` | `mediabunny` | 由视频 Worker 导入 |
| [prepareAttachmentForUpload](./prepareAttachmentForUpload/README.md) | `prepareAttachmentForUpload/`、`compressImage/`、`compressVideo/` | `browser-image-compression`、`mediabunny` | 分别调用图片和视频压缩工具 |

**无需安装 npm 包**的工具有 `formatBytes`、`isHexColor6`、`summarizeStarRatings`、`copyText` 和 `downloadBlob`。每个函数只需复制自己的同名目录。后两个函数分别使用浏览器剪贴板和 DOM 下载能力。

### 单独迁移附件预处理

复制上表中 `prepareAttachmentForUpload` 对应的三个目录。在目标项目根目录执行以下命令。

```bash
npm install browser-image-compression@2.0.2 mediabunny@1.66.6
```

从 `src/App.tsx` 直接导入实现文件。原项目的 `index.ts` 导出了所有工具，按需复制时可以省略它，或只保留已迁移工具的导出。这样构建工具就能解析入口引用的每个文件。

```ts
import { prepareAttachmentForUpload } from './utils/prepareAttachmentForUpload/prepareAttachmentForUpload';

async function addAttachment(body: FormData, file: File) {
  const result = await prepareAttachmentForUpload(file, { maxBytes: 50 * 1024 * 1024 });
  if (!result.metLimit) throw new Error('附件处理后仍超过 50 MiB');
  body.append('attachment', result.file, result.file.name);
}
```

## 图片和视频的构建与运行条件

- **图片压缩**使用 Vite 的 `?url` 导入 Worker 脚本地址。目标项目需支持该资源导入方式。使用 Vite 时，确保前端 TypeScript 配置包含 `DOM` 类型并加载 `vite/client` 声明。
- **视频压缩**使用 `new Worker(new URL('./video.worker.ts', import.meta.url), { type: 'module' })`。构建工具需能打包该模块 Worker。浏览器在 HTTPS 或 localhost 下还需支持对应的 WebCodecs 编解码器。检测到不支持的环境或格式时，`compressVideo` 返回 `reason: 'unsupported'`。读取或编码失败时返回 `reason: 'failed'`。两种情况都保留原件。
- **附件预处理**同时引用这两套工具，构建时需要解析两个包。上传前检查 `metLimit`，并使用返回的 `file` 和文件名。
