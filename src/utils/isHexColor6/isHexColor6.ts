const hexColor6 = /^#[0-9a-f]{6}$/i;

/** 判断输入是否为带 # 的六位 RGB 颜色，接受大小写。 */
export function isHexColor6(value: unknown): value is string {
  return typeof value === 'string' && hexColor6.test(value);
}
