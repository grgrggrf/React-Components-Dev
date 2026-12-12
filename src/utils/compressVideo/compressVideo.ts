export interface CompressVideoOptions {
  maxBytes?: number;
  maxDimension?: number;
  signal?: AbortSignal;
  /** 转码进度，范围 0 到 1。 */
  onProgress?: (fraction: number) => void;
}

export interface CompressVideoResult {
  file: File;
  metTarget: boolean;
  reason: 'within-limits' | 'compressed' | 'no-gain' | 'unsupported' | 'budget-too-low' | 'failed';
}

export type VideoWorkerRequest = { file: File; maxBytes: number; maxDimension: number; reportProgress: boolean };
export type VideoWorkerReply =
  | { kind: 'progress'; fraction: number }
  | { kind: 'compressed'; file: File }
  | { kind: 'keep'; reason: 'no-gain' | 'unsupported' | 'budget-too-low' | 'failed' };

export const defaultVideoTargetBytes = 50 * 1024 * 1024;

/** 按目标体积在本机转码。只有得到更小的有效文件才替换原件。 */
export async function compressVideo(file: File, {
  maxBytes = defaultVideoTargetBytes, maxDimension = 1280, signal, onProgress,
}: CompressVideoOptions = {}): Promise<CompressVideoResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new RangeError('maxBytes 须为正整数');
  if (!Number.isSafeInteger(maxDimension) || maxDimension < 2) throw new RangeError('maxDimension 须为不小于 2 的整数');
  signal?.throwIfAborted();
  const result = (reason: CompressVideoResult['reason'], output = file): CompressVideoResult =>
    ({ file: output, metTarget: output.size <= maxBytes, reason });
  if (file.size <= maxBytes) return result('within-limits');
  if (typeof Worker === 'undefined') return result('unsupported');

  let worker: Worker;
  try {
    worker = new Worker(new URL('./video.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return result('unsupported');
  }
  let abort: (() => void) | undefined;
  try {
    return await new Promise<CompressVideoResult>((resolve, reject) => {
      abort = () => reject(signal?.reason);
      signal?.addEventListener('abort', abort, { once: true });
      worker.onmessage = ({ data }: MessageEvent<VideoWorkerReply>) => {
        if (data.kind === 'progress') {
          try { onProgress?.(data.fraction); } catch (error) { reject(error); }
        } else if (data.kind === 'compressed') {
          resolve(result('compressed', data.file));
        } else {
          resolve(result(data.reason));
        }
      };
      worker.onerror = event => { event.preventDefault(); resolve(result('failed')); };
      worker.onmessageerror = () => resolve(result('failed'));
      worker.postMessage({ file, maxBytes, maxDimension, reportProgress: !!onProgress } satisfies VideoWorkerRequest);
    });
  } finally {
    if (abort) signal?.removeEventListener('abort', abort);
    worker.terminate();
  }
}
