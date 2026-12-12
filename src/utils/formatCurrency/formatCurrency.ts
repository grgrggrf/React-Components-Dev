export interface FormatCurrencyOptions {
  currency?: string;
  locale?: string;
  decimals?: number;
  showSymbol?: boolean;
  fallback?: string;
}

// 表格整列通常共用一个格式。限制自定义配置数量，避免长期运行时缓存持续增长。
const formatters = new Map<string, Intl.NumberFormat>();
const maxFormatters = 32;

function getFormatter(options?: FormatCurrencyOptions) {
  const { locale = 'zh-CN', currency = 'CNY', decimals, showSymbol = true } = options ?? {};
  if (decimals !== undefined && (!Number.isInteger(decimals) || decimals < 0)) {
    throw new RangeError('decimals 须为非负整数');
  }
  const key = options ? JSON.stringify([locale, currency, decimals, showSymbol]) : 'default';
  const cached = formatters.get(key);
  if (cached) return cached;

  let formatter = new Intl.NumberFormat(locale, {
    style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  });
  if (!showSymbol) {
    // 使用该币种的默认精度，例如日元通常显示整数。避免直接删除符号留下空格。
    const { minimumFractionDigits, maximumFractionDigits } = formatter.resolvedOptions();
    formatter = new Intl.NumberFormat(locale, { minimumFractionDigits, maximumFractionDigits });
  }
  if (formatters.size >= maxFormatters) {
    const oldest = formatters.keys().next();
    if (!oldest.done) formatters.delete(oldest.value);
  }
  formatters.set(key, formatter);
  return formatter;
}

/** 按货币主单位展示金额。空值、空白文本和非有限数值使用占位符。 */
export function formatCurrency(value: number | string | null | undefined, options?: FormatCurrencyOptions): string {
  const amount = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return options?.fallback ?? '—';
  return getFormatter(options).format(amount);
}
