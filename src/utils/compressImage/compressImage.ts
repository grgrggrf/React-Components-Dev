import workerLibrary from 'browser-image-compression/dist/browser-image-compression.js?url';
import { inspectImage } from './imageFormat';

export interface CompressImageOptions {
  quality?: number;
  maxBytes?: number;
  maxDimension?: number;
  signal?: AbortSignal;
}

export interface CompressImageResult {
  file: File;
  metTarget: boolean;
  reason: 'compressed' | 'within-limits' | 'no-gain' | 'gif' | 'animated' | 'vector';
}

async function longestEdge(file: File) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    return Math.max(image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 浏览器端本地压缩。file 可直接上传，metTarget 表示结果是否满足字节目标。 */
export async function compressImage(file: File, {
  quality = 0.85, maxBytes = 500 * 1024, maxDimension = 1920, signal,
}: CompressImageOptions = {}): Promise<CompressImageResult> {
  if (!Number.isFinite(quality) || quality <= 0 || quality > 1) throw new RangeError('quality 须大于 0 且不超过 1');
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new RangeError('maxBytes 须为正整数');
  if (!Number.isSafeInteger(maxDimension) || maxDimension < 1) throw new RangeError('maxDimension 须为正整数');
  signal?.throwIfAborted();
  const format = await inspectImage(file, signal);
  const result = (output: File, reason: CompressImageResult['reason']): CompressImageResult => {
    signal?.throwIfAborted();
    return { file: output, metTarget: output.size <= maxBytes, reason };
  };
  if (format === 'gif' || format === 'animated' || format === 'vector') return result(file, format);

  const source = file.type === format ? file : new File([file], file.name, { type: format, lastModified: file.lastModified });
  const fitsBytes = source.size <= maxBytes;
  if (fitsBytes && await longestEdge(source) <= maxDimension) return result(source, 'within-limits');
  signal?.throwIfAborted();
  const { default: encode } = await import('browser-image-compression');
  signal?.throwIfAborted();
  const outputType = format === 'image/bmp' || format === 'image/avif' ? 'image/webp' : format;
  const blob = await encode(source, {
    initialQuality: quality, maxSizeMB: maxBytes / (1024 * 1024), maxWidthOrHeight: maxDimension,
    fileType: outputType, alwaysKeepResolution: true, maxIteration: 5, signal,
    useWebWorker: true, libURL: new URL(workerLibrary, window.location.href).href,
  });
  signal?.throwIfAborted();
  if (!fitsBytes && blob.size >= source.size && await longestEdge(source) <= maxDimension) return result(source, 'no-gain');
  const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const extension = extensions[blob.type];
  if (!extension || !blob.size) throw new Error('浏览器无法输出有效图片');
  const name = source.name.replace(/\.[^.]*$/, '') + '.' + extension;
  return result(new File([blob], name, { type: blob.type, lastModified: file.lastModified }), 'compressed');
}
