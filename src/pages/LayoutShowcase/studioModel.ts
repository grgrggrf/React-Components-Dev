import { z } from "zod";
import { businessConfig, businessDefaults, pageTypes, type PageType } from "./businessTemplates";
import { contentConfig, contentDefaults, contentExamples } from "./contentTemplates";
import { appConfig, appDefaults, appExamples } from "./appTemplates";
import { imageName, pointList, productInfo, records, resultList, seriesEntries } from "../../uiComponents/ResponsiveLayout/bindings";
import type { LandingBackground, LandingBlock, LandingKind, LandingPageConfig, LandingRegion, LandingZone } from "../../uiComponents/ResponsiveLayout";
import { readStoredJson } from "../../utils/readStoredJson/readStoredJson";

export type Area = LandingRegion | "page";
export type LayerState = { locked?: boolean; hidden?: boolean };
export type DocumentConfig = LandingPageConfig & { sider: LandingZone; layers?: Record<string, LayerState> };
export type Selection = { area: Area; id?: string; field?: number };
export type Frame = { config: DocumentConfig; selection: Selection };
export type Draft = { id: string; name: string; type: PageType; now: Frame; past: Frame[]; future: Frame[] };
const examples = { admin: "云川制造 · 工单", dashboard: "云川零售 · 销售", ...contentExamples, ...appExamples };
export const protectedPages = new Set(["travel", ...Object.keys(examples)]);
export interface Book { current: string; pages: Draft[]; removed?: Draft }

export const regions = { page: "整页", header: "页头", content: "主体", footer: "页脚", sider: "侧栏" };
export const labels = {
  video: "视频选集", reader: "章节阅读", comments: "评论区", product: "商品详情", results: "检索列表",
  profile: "个人资料", form: "申请表单", auth: "登录注册", chat: "聊天框", code: "代码示例",
  container: "容器",
  menu: "侧栏导航", table: "业务表格", metric: "指标卡", chart: "趋势图", progress: "目标进度",
  brand: "品牌", nav: "导航", search: "搜索框", avatar: "头像", hero: "轮播图", cards: "图文组",
  heading: "标题", text: "正文", image: "图片", button: "按钮", rating: "评分", line: "分隔线",
};
export const scenes = { lake: "暮色山湖", cape: "海岬灯塔", alpine: "雪山初晴", forest: "晨雾松林" };
export const fields: Partial<Record<LandingKind, string[]>> = {
  video: ["作品名称", "选集标题"], reader: ["作品名称", "目录标题"], comments: ["评论区标题"],
  product: ["商品名称", "商品描述", "购物车按钮", "购买按钮"], results: ["列表标题", "搜索提示"],
  profile: ["用户昵称", "个人介绍", "收藏标签", "历史标签", "设置标签"],
  form: ["表单标题", "填写步骤", "确认步骤", "提交按钮", "成功提示"],
  auth: ["品牌名称", "登录标题", "注册标题"], chat: ["客服或助手名称", "用户昵称"], code: ["示例标题", "代码内容"],
  metric: ["指标名称", "显示值", "对比说明"], chart: ["图表标题", "单位"],
  progress: ["进度标题", "单位"], table: ["表格标题", "记录称呼"],
  nav: ["导航一", "导航二", "导航三"], search: ["占位文字"], avatar: ["头像文字"],
  hero: ["栏目", "主标题", "介绍", "按钮文字"],
  cards: ["栏目", "更多", "路线一", "简介一", "路线二", "简介二", "路线三", "简介三"],
  image: ["图片说明"],
};
const defaults: Record<LandingKind, Omit<LandingBlock, "id" | "kind">> = {
  ...contentDefaults, ...appDefaults,
  ...businessDefaults(),
  container: { width: "full", texts: [], radius: 8 },
  brand: { texts: ["山屿志"], width: "auto" },
  nav: { texts: ["首页", "目的地", "旅行手记"], width: "auto" },
  search: { texts: ["搜索目的地"], width: "grow" },
  avatar: { texts: ["林"], width: "auto", size: 32 },
  hero: {
    width: "full", images: ["lake", "cape", "forest"], height: 238, radius: 10,
    texts: [
      "山野特辑   /   VOL. 07", "在山湖间，等一场日落", "沿着松林走到湖畔，在暮色里慢慢划一段。", "探索路线",
      "岛屿特辑   /   VOL. 08", "循着海风，去看灯塔", "在海边住两天，坐上第一班去岛上的船。", "探索海岛",
      "山林特辑   /   VOL. 09", "走进山林的清晨", "趁雾还没有散，沿着杉木栈道出发。", "漫游森林",
    ],
  },
  cards: { width: "full", images: ["cape", "alpine", "forest"], texts: ["本周精选", "全部路线", "海风吹过灯塔", "东极岛 · 沿海漫步", "雪山脚下的蓝湖", "川西 · 高山徒步", "走进晨雾森林", "松阳 · 森林漫游"] },
  heading: { width: "full", texts: ["下一站，去哪里？"], size: 23 },
  text: { width: "auto", texts: ["写下沿途的故事。"] },
  image: { width: "full", texts: ["山野与湖泊"], images: ["lake"], radius: 9 },
  button: { width: "auto", texts: ["查看行程"], radius: 20 },
  rating: { width: "auto", texts: ["5 分"], score: 5 },
  line: { width: "full", texts: [] },
};
let serial = 0;
export const newId = () => "n" + Date.now().toString(36) + "-" + (++serial);
export function makeBlock(kind: LandingKind, custom?: Partial<LandingBlock>): LandingBlock {
  const id = newId();
  const item: LandingBlock = { ...defaults[kind], kind, ...(kind === "container" && { container: zone("stack", 12, []) }), ...custom, id };
  if (item.discussion && !item.discussion.contentId) item.discussion = { ...item.discussion, contentId: id };
  return item;
}
const background = (): LandingBackground =>
  ({ mode: "none", color: "#eef4fc", end: "#fff4e5", image: "forest", opacity: 100 });
function zone(flow: LandingZone["flow"], gap: number, items: LandingBlock[]): LandingZone {
  return { flow, padding: 16, gap, items, align: "start", columns: 2, background: background() };
}
export function makeDraft(name: string, id = newId(), type: PageType = "landing", blank = false): Draft {
  const example = id === "travel" || id === "practice";
  const config: DocumentConfig = {
    variant: "stack", background: background(), brand: "#186d66", siderWidth: 148,
    header: zone("row", 18, example ? [makeBlock("brand"), makeBlock("nav"), makeBlock("search")] : []),
    content: zone("stack", 20, example ? [makeBlock("hero"), makeBlock("cards")] : []),
    footer: { ...zone("row", 12, example ? ["© 2026 山屿志", "关于我们", "联系我们"].map(t => makeBlock("text", { texts: [t] })) : []), align: "space-between" },
    sider: { ...zone("stack", 12, example ? [
      makeBlock("heading", { texts: ["旅行指南"], size: 16 }),
      makeBlock("nav", { texts: ["今日推荐", "全部路线", "旅行手记"], width: "full" }),
      makeBlock("line"), makeBlock("image", { texts: ["东极岛 · 海岬灯塔"], images: ["cape"] }),
    ] : []), padding: 14 },
  };
  if (id === "travel") config.header.items.push(makeBlock("avatar"));
  if (id === "practice") config.content.items = [makeBlock("heading", { texts: ["海边旅行手记"] }), makeBlock("text", { texts: ["这里是练习页，操作不会改动你的页面。"] })];
  const page = type === "landing" || blank ? config :
    type === "dashboard" || type === "admin" ? businessConfig(type === "dashboard", makeBlock, config) :
    type === "home" || type === "video" || type === "reading" ? contentConfig(type, makeBlock, config) :
    appConfig(type, makeBlock, config);
  return { id, name, type, now: { config: page, selection: { area: type === "landing" ? "header" : "content" } }, past: [], future: [] };
}
export type Source = { kind: LandingKind } | { from: LandingRegion; id: string };

export const storageKey = "layout-studio.v1";
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const image = imageName;
export const rowSchema = records;
export const formFields = z.array(z.object({
  key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/).refine(k => !Object.hasOwn(Object.prototype, k)),
  label: z.string().trim().min(1), type: z.enum(["text", "textarea", "select", "email", "file"]),
  required: z.boolean(), options: z.array(z.string().trim().min(1)).optional(),
})).min(1).refine(list => new Set(list.map(f => f.key)).size === list.length &&
  list.every(f => f.type !== "select" || f.options?.length), "字段名不能重复，下拉框需要选项");
const tableSchema = z.object({
  fields: z.array(z.object({
    key: z.string(), label: z.string(), type: z.enum(["text", "number", "money", "date", "select"]),
    options: z.array(z.string()).optional(), required: z.boolean().optional(),
  })),
  rows: rowSchema, statusKey: z.string().optional(), pageSize: z.number().int().positive(),
  striped: z.boolean(), editable: z.boolean(),
});
const bgSchema = z.object({
  mode: z.enum(["none", "solid", "gradient", "image"]), color, end: color, image, opacity: z.number().min(0).max(100),
});
const zoneSchema: z.ZodType<LandingZone> = z.object({
  flow: z.enum(["row", "stack", "grid"]), align: z.enum(["start", "center", "end", "space-between"]),
  padding: z.number().min(0).max(44), gap: z.number().min(0).max(40), columns: z.number().int().min(1).max(4),
  background: bgSchema, color: color.optional(),
  items: z.array(z.object({
    id: z.string(), kind: z.enum(Object.keys(labels) as LandingKind[]),
    texts: z.array(z.string()), images: z.array(image).optional(), width: z.enum(["auto", "full", "grow", "half", "third"]),
    color: color.optional(), fill: color.optional(), size: z.number().optional(), height: z.number().optional(),
    radius: z.number().optional(), score: z.number().optional(),
    widthPx: z.number().positive().optional(), minHeight: z.number().nonnegative().optional(),
    container: z.lazy(() => zoneSchema).optional(),
    targets: z.array(z.string()).optional(), trend: z.enum(["up", "down", "flat"]).optional(),
    chart: z.object({ type: z.enum(["bar", "line"]), points: pointList }).optional(),
    series: z.object({ entries: seriesEntries.min(1), start: z.number().int().positive(),
      directory: z.boolean(), mode: z.enum(["novel", "comic", "article"]) }).optional(),
    discussion: z.object({ contentId: z.string(), pageSize: z.number().int().positive().max(100), readOnly: z.boolean(),
      initialComments: z.array(z.object({ author: z.string(), text: z.string() })).optional() }).optional(),
    product: productInfo.optional(),
    results: z.object({ items: resultList, pageSize: z.number().int().positive().max(100), columns: z.number().int().min(1).max(6) }).optional(),
    form: z.object({ fields: formFields, route: z.string() }).optional(),
    preset: z.enum(["landscape", "mobile", "paper"]).optional(),
    chat: z.enum(["peer", "support", "assistant"]).optional(),
    events: z.record(z.string().regex(/^(?:more|[0-9]+)$/), z.object({
      kind: z.enum(["link", "dialog", "section", "none", "emit"]), value: z.string(),
    })).optional(),
    binding: z.object({ source: z.string(), path: z.string(), field: z.number().int().nonnegative().optional() }).optional(),
    progress: z.object({ value: z.number().nonnegative(), total: z.number().positive(), thickness: z.number().positive() }).optional(),
    table: tableSchema.optional(),
  })),
});
export const pageSchema = z.object({
  id: z.string(), name: z.string(), type: z.enum(Object.keys(pageTypes) as PageType[]).optional(), config: z.object({
    sources: z.array(z.object({ id: z.string(), name: z.string(), mode: z.enum(["mock", "api"]), endpoint: z.string(), mock: z.string() })).optional(),
    variant: z.enum(["stack", "left", "right", "full-height-left"]), brand: color, background: bgSchema, siderWidth: z.number(),
    header: zoneSchema, footer: zoneSchema, content: zoneSchema, sider: zoneSchema,
    layers: z.record(z.string(), z.object({ hidden: z.boolean().optional(), locked: z.boolean().optional() })).optional(),
  }),
});
const bookSchema = z.object({ current: z.string(), pages: z.array(pageSchema), removed: pageSchema.optional() });
export function loadBook(): Book {
  const saved = readStoredJson<z.infer<typeof bookSchema> | null>(storageKey, { fallback: null, schema: bookSchema });
  const restore = ({ id, name, config, type = "landing" }: z.infer<typeof pageSchema>): Draft =>
    ({ id, name, type, now: { config, selection: { area: type === "landing" ? "header" : "content" } }, past: [], future: [] });
  const pages = saved?.pages.map(restore) ?? [makeDraft("自定义 · 空白起步", "custom")];
  if (!pages.some(p => p.id === "travel")) pages.unshift(makeDraft("山屿志 · 落地页", "travel"));
  for (const [type, name] of Object.entries(examples)) {
    if (!pages.some(p => p.id === type)) pages.push(makeDraft(name, type, type as PageType));
  }
  return {
    current: saved && pages.some(p => p.id === saved.current) ? saved.current : "travel",
    pages, removed: saved?.removed && restore(saved.removed),
  };
}
export function saveBook(book: Book) {
  const compact = (d: Draft) => ({ id: d.id, name: d.name, type: d.type, config: d.now.config });
  localStorage.setItem(storageKey, JSON.stringify({
    current: book.current, pages: book.pages.map(compact), removed: book.removed && compact(book.removed),
  }));
}
