# compressImage · 浏览器图片压缩

适合上传前处理商品照片、封面和截图。打开工作台的「图片压缩」（`/compress-image`），选择本地图片即可对照原图和结果的体积、尺寸以及显示效果。换图或调整参数会自动重新处理。图片在本机处理。

```ts
import { compressImage } from '../utils';

async function prepareUpload(file: File) {
  const result = await compressImage(file, {
    quality: 0.85,
    maxBytes: 500 * 1024,
    maxDimension: 1920,
  });
  if (!result.metTarget) throw new Error('图片仍超过上传限制');
  const data = new FormData();
  data.append('image', result.file, result.file.name);
  return data;
}
```

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| file | 必填 | 文件选择器取得的 File |
| quality | 0.85 | 起始编码质量，范围 (0, 1]。JPEG、WebP 调整有损画质；本库的 PNG 编码器调整调色板，可能改变颜色细节 |
| maxBytes | 512000 | 目标字节数，正整数。500 KiB 等于 500 × 1024 字节 |
| maxDimension | 1920 | 静态图最长边上限，单位像素，正整数。等比缩小，小图保持尺寸 |
| signal | 可选 | AbortSignal，可在换图或离开页面时取消。扫描 PNG 时会在当前块头读取完成后检查信号，按需加载编码库后也会在启动编码前检查。 |

返回 Promise，成功结果包含 `file`（可上传的 File）、`metTarget`（文件大小是否达标）、`reason`（处理结果）。不支持的格式、无法解码的静态图片、无效参数或取消操作会使 Promise 拒绝。

| 输入 | 处理行为 |
| --- | --- |
| 静态 JPEG、PNG、WebP | 尽量保留格式；PNG 和 WebP 支持透明背景 |
| 静态 AVIF、BMP | 浏览器可解码时参与处理，需要压缩时优先编码为 WebP。输出取实际编码的 MIME 和扩展名 |
| GIF、APNG、动画 WebP、AVIF 序列 | `gif` 或 `animated`，保留原文件及全部帧 |
| SVG（MIME 为 image/svg+xml） | `vector`，保留矢量文件 |
| TIFF、ICO、HEIC、RAW 等 | 提示格式不支持 |

静态图的体积和尺寸都已达标时直接返回（`within-limits`）。需要编码时先按最长边缩放，最多再尝试五轮调节画质。编码后体积没有减少且原始尺寸符合上限时返回原图（`no-gain`），其余编码结果标记为 `compressed`。例如目标设为 1 字节时仍返回可用文件，`metTarget` 为 false。保留动图和矢量图时最长边限制不生效。重新编码可能移除 EXIF 等元数据。

实现依赖 browser-image-compression，压缩库按需加载。Vite 的 `?url` 将 Worker 所需脚本作为本地静态资源发布。浏览器无法使用 Worker 时，底层库会尝试在主线程处理。前端构建完成后可配合 C# 或 Python 后端使用。[库文档](https://github.com/Donaldcwl/browser-image-compression)
