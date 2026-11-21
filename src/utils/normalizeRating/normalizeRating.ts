import { clampFinite } from '../clampFinite/clampFinite';

/** 将单个评分对齐到最近的整分或半分，缺失或无效的分值按 0 处理。 */
export function normalizeRating(value: unknown, max = 5, step: 1 | 0.5 = 1): number {
  if (!Number.isSafeInteger(max) || max < 1) throw new RangeError('满分必须是正安全整数');
  if (step !== 1 && step !== 0.5) throw new RangeError('评分步长必须为 1 或 0.5');

  const score = clampFinite(value, 0, max, 0);
  return Math.round(score / step) * step;
}
