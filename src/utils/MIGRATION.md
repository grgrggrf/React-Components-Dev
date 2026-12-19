# 工具函数迁移指南

将工具复制到另一个 TypeScript 项目时，保留各目录在 `src/utils/` 下的相对位置。当前 22 个工具中，12 个直接或间接使用 npm 包，10 个只需复制同名目录。工具代码独立于 React 和本项目的 UI 组件。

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

按下表复制所选函数的全部目录，保留辅助文件。直接导入实现文件，或在目标项目的 `utils/index.ts` 中只导出已迁移的工具。例如只复制 `getPageRange/` 后，在 `src/App.tsx` 中可以这样调用。

```ts
import { getPageRange } from './utils/getPageRange/getPageRange';

const page = getPageRange({ total: 105, page: 3, pageSize: 10 });
// page.offset 为 20，页面显示第 21–30 条
```

### 只需复制同名目录的工具

| 函数 | 运行环境与可选依赖 |
| --- | --- |
| [formatCurrency](./formatCurrency/README.md) | 使用原生 `Intl.NumberFormat`，格式取决于运行环境支持的地区数据。 |
| [getPageRange](./getPageRange/README.md)、[formatDuration](./formatDuration/README.md) | 只使用 JavaScript 数字和字符串操作。 |
| [readStoredJson](./readStoredJson/README.md) | 使用 TypeScript 内置的 `NoInfer` 类型和浏览器存储。没有 `window` 时返回默认值。可传入已有的 Zod schema 或自定义同步校验器。 |
| [resolveHttpUrl](./resolveHttpUrl/README.md) | 使用原生 `URL`。没有当前页面地址时，解析相对路径或限制同源需要传入 `baseUrl`。 |
| [formatBytes](./formatBytes/README.md)、[isHexColor6](./isHexColor6/README.md)、[summarizeStarRatings](./summarizeStarRatings/README.md) | 只使用 JavaScript 内置能力。 |
| [copyText](./copyText/README.md)、[downloadBlob](./downloadBlob/README.md) | 分别使用浏览器剪贴板和 DOM 下载能力。 |

### 需要 npm 包的工具

下表包含间接依赖。选用多个函数时，相同的包只需安装一次。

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

### 单独迁移附件预处理

复制上表中 `prepareAttachmentForUpload` 对应的三个目录。在目标项目根目录执行以下命令。

```bash
npm install browser-image-compression@2.0.2 mediabunny@1.66.6
```

在 `src/App.tsx` 中导入附件处理函数，按最终文件大小判断能否提交。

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
