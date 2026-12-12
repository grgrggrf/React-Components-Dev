export interface FormatDurationOptions {
  unit?: 's' | 'ms';
  format?: 'auto' | 'HH:mm:ss' | 'mm:ss' | 'chinese';
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** 格式化经过的时间，舍去不足一秒的部分。超过 24 小时继续累计。 */
export function formatDuration(value: number, options?: FormatDurationOptions): string {
  if (!Number.isFinite(value)) return '—';
  const total = Math.max(0, Math.floor(options?.unit === 'ms' ? value / 1000 : value));
  const seconds = total % 60;
  const totalMinutes = Math.floor(total / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  switch (options?.format) {
    case 'HH:mm:ss':
      return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    case 'mm:ss':
      return `${pad(totalMinutes)}:${pad(seconds)}`;
    case 'chinese': {
      const hourText = hours ? `${hours}小时` : '';
      const minuteText = totalMinutes ? `${minutes}分` : '';
      return `${hourText}${minuteText}${seconds}秒`;
    }
    default:
      return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
  }
}
