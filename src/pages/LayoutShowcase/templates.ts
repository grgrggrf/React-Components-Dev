import { z } from "zod";
import { landingBlocks, type LandingBlock, type LandingZone } from "../../uiComponents/ResponsiveLayout";
import { isEndpoint, isWebAddress } from "../../uiComponents/ResponsiveLayout/bindings";
import { newId, pageSchema, type DocumentConfig, type Draft } from "./studioModel";
import { remapLinks } from "./studioTree";

export const templateLimit = 2 * 1024 * 1024;
const schema = z.object({ format: z.literal("layout-studio"), version: z.literal(1), page: pageSchema });
const areas = ["header", "sider", "content", "footer"] as const;
export function encodeTemplate(draft: Draft) {
  const { id, name, type, now } = draft;
  return JSON.stringify({ format: "layout-studio", version: 1, page: { id, name, type, config: now.config } });
}

/** 先限制嵌套与规模，避免递归校验过深的外来 JSON。 */
function checkDepth(value: unknown, depth = 0) {
  if (depth > 80) throw new Error("模板嵌套过深");
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) checkDepth(child, depth + 1);
  }
}
function validateItem(block: LandingBlock) {
  const { kind, images, texts, table } = block;
  const required = {
    table, chart: block.chart, progress: block.progress, container: block.container,
    comments: block.discussion,
    product: block.product, results: block.results, chat: block.chat, auth: block.preset, form: block.form,
  };
  if ((kind === "video" || kind === "reader") !== !!block.series ||
      Object.entries(required).some(([key, value]) => (key === kind) !== !!value)) {
    throw new Error("组件配置不完整");
  }
  if (kind === "hero" && (!images?.length || texts.length !== images.length * 4) ||
      kind === "cards" && (!images || texts.length !== 2 + images.length * 2) ||
      (kind === "product" || kind === "image") && !images?.length ||
      kind === "menu" && block.targets?.length !== texts.length ||
      block.series && block.series.start > block.series.entries.length ||
      block.binding?.field != null && block.binding.field >= texts.length) throw new Error("组件条目与配置不符");
  if (table && (!table.fields.length || table.fields.some(f => !f.key || Object.hasOwn(Object.prototype, f.key))
    || new Set(table.fields.map(f => f.key)).size !== table.fields.length)) throw new Error("表格字段无效");
  if (kind === "video" && block.series?.entries.some(e => e.content && !isWebAddress(e.content))) throw new Error("不支持的视频地址");
  for (const event of Object.values(block.events ?? {})) {
    if (event.kind === "link" && event.value && !isWebAddress(event.value)) throw new Error("无效的页面链接");
  }
}

export function decodeTemplate(text: string, pages: Draft[]): Draft {
  const raw: unknown = JSON.parse(text);
  checkDepth(raw);
  const result = schema.safeParse(raw);
  if (!result.success) throw new Error("模板版本或字段不符合要求，请使用本搭建器导出的 JSON");
  const { name, config, type = "landing" } = result.data.page;
  const sources = new Set<string>();
  for (const source of config.sources ?? []) {
    if (!source.id || sources.has(source.id) || (source.mode === "api" && !isEndpoint(source.endpoint))) {
      throw new Error("数据源编号重复或接口路径无效");
    }
    sources.add(source.id);
    JSON.parse(source.mock);
  }
  const ids = new Map<string, string>();
  for (const area of areas) for (const item of landingBlocks(config[area].items)) {
    if (!item.id || ids.has(item.id)) throw new Error("图层编号为空或重复");
    if (item.binding && !sources.has(item.binding.source)) throw new Error("找不到绑定的数据源");
    validateItem(item);
    ids.set(item.id, newId());
  }
  const layers: NonNullable<DocumentConfig["layers"]> = {};
  function rebuild(zone: LandingZone): LandingZone {
    return { ...zone, items: zone.items.map(item => {
      const block = { ...remapLinks(item, key => ids.get(key) ?? "") };
      const id = ids.get(item.id)!;
      const state = config.layers?.[item.id];
      if (state && Object.hasOwn(config.layers!, item.id)) layers[id] = state;
      if (block.container) block.container = rebuild(block.container);
      if (block.discussion?.contentId === item.id) block.discussion = { ...block.discussion, contentId: id };
      return { ...block, id };
    }) };
  }
  const next: DocumentConfig = { ...config, layers };
  for (const area of areas) next[area] = rebuild(config[area]);
  const base = name.trim() || "导入页面";
  let unique = base, count = 0;
  while (pages.some(p => p.name === unique)) unique = base + " · 副本 " + ++count;
  return { id: newId(), name: unique, type, past: [], future: [], now: { config: next, selection: { area: "content" } } };
}
