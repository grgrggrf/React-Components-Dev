export interface ReadStoredJsonOptions<T = unknown> {
  storage?: 'local' | 'session';
  fallback: NoInfer<T>;
  /** 读取、解析或校验器抛出异常时通知调用方，例如切换为内存存储。 */
  onError?: (error: unknown) => void;
  /** 兼容 Zod 的同步 safeParse，也可传入自定义校验器。 */
  schema?: {
    safeParse(value: unknown): { success: true; data: T } | { success: false };
  };
}

/** 读取并解析一次浏览器缓存。存储不可用、键缺失、数据损坏或校验失败时返回默认值。 */
export function readStoredJson<T = unknown>(key: string, {
  storage = 'local', fallback, schema, onError,
}: ReadStoredJsonOptions<T>): T {
  if (typeof window === 'undefined') return fallback;
  try {
    // 禁用存储的环境可能在访问 localStorage 属性时就抛出异常。
    const source = storage === 'session' ? window.sessionStorage : window.localStorage;
    const raw = source.getItem(key);
    if (raw === null) return fallback;
    const value: unknown = JSON.parse(raw);
    if (!schema) return value as T;
    const result = schema.safeParse(value);
    return result.success ? result.data : fallback;
  } catch (error) {
    onError?.(error);
    return fallback;
  }
}
