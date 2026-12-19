import type { LandingBlock, LandingKind } from "../../uiComponents/ResponsiveLayout";
import type { DocumentConfig } from "./studioModel";
import type { CreateBlock } from "./contentTemplates";

export const appNames = {
  product: "电商详情", results: "搜索结果", profile: "个人中心", form: "表单页面",
  auth: "登录注册", chat: "聊天页面", docs: "文档页面",
};
export const appExamples = {
  product: "纸间书店 · 商品", results: "风物集 · 站内检索", profile: "风物集 · 我的",
  form: "云川 · 活动申请", auth: "行间 · 会员入口", chat: "纸间书店 · 客服", docs: "云川 · 接入指南",
};
const library = [
  ["灯塔映像", "视频", "cape", "沿海摄影手记 · 12 分钟"],
  ["雪线以北", "文章", "alpine", "摄影师阿岚的高原日记"],
  ["风把湖水吹向西", "图集", "lake", "暮色中的湖畔 · 18 张"],
  ["松林里的清晨", "文章", "forest", "在山里度过一场雨"],
  ["塔顶的夜班", "文章", "cape", "灯塔值守者的第十年"],
  ["山湖来信", "视频", "lake", "纪录片 · 26 分钟"],
  ["雪山的春天", "图集", "alpine", "山谷采风 · 24 张"],
  ["森林电台", "视频", "forest", "自然观察 · 15 分钟"],
].map(([title, category, image, note]) => ({ title, category, image, note }));
export const appDefaults = {
  product: {
    width: "full", texts: ["山海之间 · 风景摄影集", "林舟 著　/　全彩印刷　/　176 页", "加入购物车", "立即购买"],
    images: ["cape", "forest", "alpine"], product: { price: 128, stock: 26, variants: ["平装", "精装", "签名版"] },
  },
  results: { width: "full", texts: ["探索风物", "搜索标题、分类或简介"], results: { items: library, pageSize: 6, columns: 3 } },
  profile: { width: "full", texts: ["林舟", "山海摄影师 · 杭州", "我的收藏", "浏览历史", "偏好设置"] },
  form: { width: "full", texts: ["活动报名", "填写资料", "确认提交", "提交申请", "已收到申请"], form: {
    route: "apply", fields: [
      { key: "name", label: "姓名", type: "text", required: true },
      { key: "email", label: "联系邮箱", type: "email", required: true },
      { key: "track", label: "报名场次", type: "select", required: true, options: ["周六 · 湖畔摄影", "周日 · 自然观察"] },
      { key: "note", label: "补充说明", type: "textarea", required: false },
      { key: "file", label: "作品附件", type: "file", required: false },
    ],
  } },
  auth: { width: "full", texts: ["行间书屋", "欢迎回来", "加入行间书屋"], preset: "paper" },
  chat: { width: "full", texts: ["纸间书店", "林舟"], chat: "support", height: 560 },
  code: { width: "full", texts: ["读取目录", "GET /api/catalog?page=1\n\n{\n  \"total\": 2,\n  \"items\": [\"海岛来信\", \"山海之间\"]\n}"] },
} satisfies Partial<Record<LandingKind, Partial<LandingBlock>>>;

export function appConfig(type: keyof typeof appNames, make: CreateBlock, base: DocumentConfig): DocumentConfig {
  const page = { ...base, brand: ({
    product: "#aa4931", results: "#177560", profile: "#4460af", form: "#2459ab",
    auth: "#6d5198", chat: "#16796c", docs: "#255eae",
  })[type] };
  const brand = { product: "纸间书店", results: "风物集", profile: "风物集", form: "云川活动",
    auth: "行间书屋", chat: "纸间书店", docs: "云川开发者中心" }[type];
  const heading = (title: string) => make("heading", { texts: [title] });
  const paragraph = (body: string) => make("text", { texts: [body], width: "full" });
  page.header = { ...base.header, align: "space-between", items: [
    make("brand", { texts: [brand] }), ...(type === "auth" ? [] : [make("avatar")]),
  ] };
  page.footer = { ...base.footer, items: [paragraph("© 2026 " + brand)] };
  const content = { ...base.content, items: [] as LandingBlock[] };
  page.content = content;
  if (type === "docs") {
    const intro = heading("快速开始"), query = heading("查询作品"), faq = heading("常见问题");
    page.variant = "left";
    page.siderWidth = 180;
    page.sider = { ...base.sider, items: [make("menu", {
      texts: ["快速开始", "查询作品", "常见问题"], targets: [intro.id, query.id, faq.id],
    })] };
    content.items = [intro, paragraph("目录接口可以一次获取一页作品。先通过项目的请求实例发起查询，再将响应中的 items 传给列表。"),
      query, paragraph("page 从 1 开始。total 表示符合查询条件的作品总数。"), make("code"),
      make("line"), faq, paragraph("为什么列表为空？\n请确认请求的页码没有超出范围，并检查当前账号是否有权访问该栏目。"),
      make("button", { texts: ["回到开头"], events: { 0: { kind: "section", value: intro.id } } })];
    return page;
  }
  content.items = [make(type)];
  if (type === "product") content.items.push(make("rating", { texts: ["4.5 分"], score: 4.5 }), make("comments", {
    texts: ["商品评价"], discussion: { contentId: "", pageSize: 4, readOnly: false, initialComments: [
      { author: "顾青", text: "买的精装版，跨页照片能摊平，灯塔那张特别喜欢。" },
      { author: "白露", text: "包装很结实，书角完好。比想象中厚，适合放在家里慢慢翻。" },
    ] },
  }));
  if (type === "profile") content.items.push(make("cards", { texts: ["为你推荐", "全部", "海岛来信", "连载", "雪山以北", "图集", "林间邮局", "短篇"] }));
  if (type === "form" || type === "auth") {
    content.align = "center";
    content.padding = 24;
    content.background = { ...content.background, mode: "image", image: type === "auth" ? "lake" : "forest", opacity: 22 };
  }
  return page;
}
