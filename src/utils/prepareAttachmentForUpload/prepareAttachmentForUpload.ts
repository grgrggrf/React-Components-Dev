import { compressVideo, defaultVideoTargetBytes } from '../compressVideo/compressVideo';
import type { CompressVideoResult } from '../compressVideo/compressVideo';
import type { CompressImageResult } from '../compressImage/compressImage';

export interface PrepareAttachmentOptions {
  /** 上传接口的单文件硬上限（字节），省略表示不限。 */
  maxBytes?: number;
  imageTargetBytes?: number;
  videoTargetBytes?: number;
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
}

export interface PreparedAttachment {
  file: File;
  originalBytes: number;
  finalBytes: number;
  metLimit: boolean;
  reason: CompressVideoResult['reason'] | CompressImageResult['reason'] | 'passthrough';
}

/** 本地预处理单个附件。调用方按 metLimit 决定是否上传返回的 file。 */
export async function prepareAttachmentForUpload(file: File, {
  maxBytes, imageTargetBytes = 500 * 1024, videoTargetBytes = defaultVideoTargetBytes, signal, onProgress,
}: PrepareAttachmentOptions = {}): Promise<PreparedAttachment> {
  for (const value of [imageTargetBytes, videoTargetBytes]) {
    if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('压缩目标字节数须为正整数');
  }
  if (maxBytes !== undefined && (!Number.isSafeInteger(maxBytes) || maxBytes < 0)) {
    throw new RangeError('maxBytes 须为非负整数');
  }
  signal?.throwIfAborted();
  const limit = maxBytes ?? Infinity;
  function result(reason: PreparedAttachment['reason'], output = file): PreparedAttachment {
    signal?.throwIfAborted();
    return { file: output, originalBytes: file.size, finalBytes: output.size, metLimit: output.size <= limit, reason };
  }
  const useExtension = !file.type || file.type === 'application/octet-stream';
  const image = file.type.startsWith('image/') || (useExtension && /\.(?:jpe?g|png|webp|avif|bmp|gif|svg)$/i.test(file.name));
  const video = file.type.startsWith('video/') || (useExtension && /\.(?:mp4|m4v|mov|webm|ogv|avi|mkv)$/i.test(file.name));
  if (!image && !video) return result('passthrough');
  const target = Math.min(limit, image ? imageTargetBytes : videoTargetBytes);
  if (file.size <= target) return result('within-limits');
  if (target === 0) return result('budget-too-low');

  if (video) {
    const output = await compressVideo(file, { maxBytes: target, signal, onProgress });
    return result(output.reason, output.file);
  }
  try {
    const { compressImage } = await import('../compressImage/compressImage');
    const output = await compressImage(file, { maxBytes: target, signal });
    if (output.reason === 'compressed' && output.file.size >= file.size) return result('no-gain');
    return result(output.reason, output.file);
  } catch {
    return result('failed'); // 若已取消，result 会抛出 signal.reason。
  }
}
