/** 非安全上下文可能缺少 randomUUID，仍用浏览器随机源生成 128 位操作标识。 */
export function createRecordId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
