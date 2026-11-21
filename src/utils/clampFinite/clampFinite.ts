import { clamp } from '../clamp/clamp';

/** 将有限数值限制在指定区间，其他值使用调用方提供的默认值。 */
export function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}
