export interface ResolveHttpUrlOptions {
  baseUrl?: string | URL;
  sameOrigin?: boolean;
}

/** 解析 HTTP(S) 链接并拒绝含账号或密码的地址。无效链接返回 undefined。 */
export function resolveHttpUrl(value: string | null | undefined, {
  baseUrl, sameOrigin = false,
}: ResolveHttpUrlOptions = {}): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try {
    const base = baseUrl ?? globalThis.location?.href;
    const url = new URL(value, base);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    if (url.username || url.password) return undefined;
    if (sameOrigin && (!base || url.origin !== new URL(base).origin)) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}
