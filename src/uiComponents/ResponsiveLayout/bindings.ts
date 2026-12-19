import { z } from "zod";
import { landingRegions, type LandingBlock, type LandingPageConfig, type LandingZone } from "./landing";

export function isWebAddress(value: string) {
  if (!/^(https?:\/\/|\/(?!\/))/.test(value) || /[\\\s]/.test(value)) return false;
  try {
    const url = new URL(value, "https://example.com");
    return !url.username && !url.password;
  } catch { return false; }
}
export function isEndpoint(value: string) {
  return /^\/(?!\/)/.test(value) && isWebAddress(value) && !/(^|\/)\.{1,2}(\/|$)|%2e/i.test(value);
}
export const imageName = z.enum(["lake", "cape", "alpine", "forest"]);
export const seriesEntries = z.array(z.object({
  title: z.string(), image: imageName, content: z.string(),
}));
export const records = z.array(z.object({
  id: z.string().min(1), values: z.record(z.string(), z.union([z.string(), z.number()])),
})).refine(rows => new Set(rows.map(row => row.id)).size === rows.length, "记录编号不能重复");

export const pointList = z.array(z.object({ label: z.string(), value: z.number().nonnegative() }));
const goal = z.object({ value: z.number().nonnegative(), total: z.number().positive() });
const cardList = z.array(z.object({ title: z.string(), note: z.string(), image: imageName }));
const scalar = z.union([z.string(), z.number()]);
const score = z.number().min(0).max(5);
export const resultList = z.array(z.object({ title: z.string(), category: z.string(), note: z.string(), image: imageName }));
export const productInfo = z.object({
  price: z.number().nonnegative(), stock: z.number().int().nonnegative(), variants: z.array(z.string().min(1)).min(1),
});
function lookup(value: unknown, path: string): unknown {
  if (!path) return value;
  for (const segment of path.split(".")) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, segment)) return;
    value = (value as Record<string, unknown>)[segment];
  }
  return value;
}

/** 接口只提供数据，绝不合并组件属性、事件、权限等配置。 */
export function bindBlock(block: LandingBlock, payload: unknown): LandingBlock {
  if (!block.binding) return block;
  const { field = 0, path } = block.binding;
  const data = lookup(payload, path);
  if (block.results) return { ...block, results: { ...block.results, items: resultList.parse(data) } };
  if (block.product) return { ...block, product: productInfo.parse(data) };
  if (block.table) return { ...block, table: { ...block.table, rows: records.parse(data) } };
  if (block.chart) return { ...block, chart: { ...block.chart, points: pointList.parse(data) } };
  if (block.progress) return { ...block, progress: { ...block.progress, ...goal.parse(data) } };
  if (block.series) {
    const entries = seriesEntries.parse(data);
    if (block.kind === "video" && entries.some(e => !isWebAddress(e.content))) throw new Error("视频地址无效");
    return { ...block, series: { ...block.series, entries } };
  }
  if (block.kind === "cards") {
    const list = cardList.parse(data);
    return { ...block, images: list.map(i => i.image), texts: [
      ...block.texts.slice(0, 2), ...list.flatMap(i => [i.title, i.note]),
    ] };
  }
  if (block.kind === "rating") {
    const value = score.parse(data);
    return { ...block, score: value, texts: [value + " 分"] };
  }
  if (field >= block.texts.length) throw new Error("文字位置超出范围");
  return { ...block, texts: block.texts.with(field, String(scalar.parse(data))) };
}

export function bindPage(config: LandingPageConfig, results: Map<string, unknown>) {
  const invalid = new Set<string>();
  function bind(zone: LandingZone): LandingZone {
    return { ...zone, items: zone.items.map(block => {
      if (block.container) return { ...block, container: bind(block.container) };
      if (!block.binding || !results.has(block.binding.source)) return block;
      try { return bindBlock(block, results.get(block.binding.source)); }
      catch {
        invalid.add(block.id);
        return block;
      }
    }) };
  }
  const page = { ...config };
  for (const area of landingRegions[config.variant]) {
    const zone = config[area];
    if (zone) page[area] = bind(zone);
  }
  return { page, invalid };
}
