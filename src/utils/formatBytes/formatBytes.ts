const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'] as const;
const bytesPerUnit = 1024;

/** 按 1024 进位显示字节数，保留最多两位小数。 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';

  let value = bytes;
  let unitIndex = 0;
  while (value >= bytesPerUnit && unitIndex < units.length - 1) {
    value /= bytesPerUnit;
    unitIndex += 1;
  }

  const rounded = Number(value.toFixed(2));
  if (rounded === bytesPerUnit && unitIndex < units.length - 1) {
    return `1 ${units[unitIndex + 1]}`;
  }
  return `${rounded} ${units[unitIndex]}`;
}
