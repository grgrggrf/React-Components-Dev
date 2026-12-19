import type { LandingBlock, LandingKind } from "../../uiComponents/ResponsiveLayout";
import type { DocumentConfig } from "./studioModel";

export const contentNames = { home: "网站首页", video: "视频详情", reading: "阅读页面" };
export const contentExamples = { home: "风物集 · 首页", video: "风物放映室 · 海岸", reading: "行间 · 海岛来信" };
export type CreateBlock = (kind: LandingKind, custom?: Partial<LandingBlock>) => LandingBlock;

export const contentDefaults = {
  video: {
    width: "full", texts: ["海岸来信 · 第一季", "选集"], series: {
      start: 1, directory: true, mode: "article",
      entries: [
        { title: "第 1 集 · 追逐海浪", image: "cape", content: "https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-720p.mp4" },
        { title: "第 2 集 · 花开时节", image: "forest", content: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" },
        { title: "第 3 集 · 出发", image: "alpine", content: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4" },
      ],
    },
  },
  reader: {
    width: "full", texts: ["海岛来信", "章节目录"], size: 17, radius: 12, series: {
      start: 1, directory: true, mode: "article",
      entries: [
        { title: "第一章　灯塔值班室", image: "cape", content: "渡船靠岸的时候，岛上的路灯刚好亮起来。船长把一封信递给我，信封上的地址只有五个字，灯塔值班室。\n\n我沿着防波堤往北走。屋里没有人，桌上却放着两杯还冒着热气的茶。窗子开了一条缝，海风翻动着一本旧航海日志。\n\n最后一页是今天的日期。下面一行小字，写的竟然是我的名字。" },
        { title: "第二章　山那边的湖", image: "lake", content: "第二天一早，守塔人把一张地图摊在窗台上。湖面被人用蓝墨水描过，最深处还画着一只小船。\n\n“要赶在起雾以前过去。”他说着，把一串钥匙放到我手里。" },
        { title: "第三章　林间邮局", image: "forest", content: "林子走到尽头，邮局露出绿色的屋顶。柜台上方挂着一排信箱，每一格都标着不同的年份。\n\n我试了最后一把钥匙。门轻轻开了，里面躺着一张寄往明天的明信片。" },
      ],
    },
  },
  comments: { width: "full", texts: ["评论区"], discussion: { contentId: "", pageSize: 4, readOnly: false } },
} satisfies Partial<Record<LandingKind, Partial<LandingBlock>>>;

export function contentConfig(type: keyof typeof contentNames, make: CreateBlock, base: DocumentConfig): DocumentConfig {
  const home = type === "home", video = type === "video";
  const brand = home ? "#126858" : video ? "#1969ba" : "#976335";
  const heading = make("brand", { texts: [home ? "风物集" : video ? "风物放映室" : "行间书屋"] });
  const page = { ...base, brand };
  const note = make("text", { texts: [home ? "风物集　·　影像与文字" : video ? "风物放映室　·　自然影像" : "行间书屋　·　海岛来信"] });
  page.footer = { ...base.footer, items: [note] };
  if (home) {
    const films = make("cards", { texts: ["影像精选", "全部影像", "灯塔与海", "纪录片 · 3 集", "山谷回声", "旅行 · 18 分钟", "林间来客", "自然 · 9 分钟"] });
    const books = make("cards", { images: ["lake", "forest", "cape"], texts: ["连载阅读", "更多作品", "风把湖水吹向西", "随笔 · 已完结", "松枝邮局", "小说 · 更新至第 8 章", "海岛来信", "图文 · 3 章"] });
    const hero = make("hero", { height: 285, texts: [
      "风物特写    /    01", "湖畔的最后一班船", "沿着水面，去找山谷尽头的第一盏灯。", "浏览影像",
      "海岛连载    /    02", "写给灯塔的三封信", "从一间深夜还亮着灯的值班室读起。", "翻开连载",
      "自然影像    /    03", "雨停以后，走进森林", "听针叶上的雨滴慢慢落到脚边。", "浏览影像",
    ], events: { 3: { kind: "section", value: films.id }, 7: { kind: "section", value: books.id }, 11: { kind: "section", value: films.id } } });
    const nav = make("nav", { texts: ["精选", "影像", "阅读"], events: {
      0: { kind: "section", value: hero.id }, 1: { kind: "section", value: films.id }, 2: { kind: "section", value: books.id },
    } });
    page.header = { ...base.header, items: [heading, nav, make("search", { texts: ["搜索影像、作品或栏目"] }), make("avatar")] };
    page.content = { ...base.content, items: [hero, films, books] };
  } else {
    const main = make(video ? "video" : "reader");
    const rating = make("rating", { score: 4.5, texts: ["4.5 分"] });
    const comments = make("comments", { texts: [video ? "观众讨论" : "书友讨论"],
      discussion: { contentId: "", pageSize: 4, readOnly: false, initialComments: video ? undefined : [
        { author: "陈川", text: "重新看了一遍才发现，桌上有两杯热茶。守塔人一直在等他。" },
        { author: "阿禾", text: "最喜欢林间邮局那段，我也想给明天的自己写张明信片。" },
      ] },
    });
    const menu = make("menu", { texts: [video ? "视频与选集" : "正文与目录", "作品评分", "参与讨论"], targets: [main.id, rating.id, comments.id] });
    page.header = { ...base.header, align: "space-between", items: [heading, make("avatar")] };
    page.variant = video ? "right" : "left";
    page.siderWidth = 192;
    page.sider = { ...base.sider, items: [make("heading", { texts: [video ? "本期导览" : "阅读导航"], size: 16 }), menu,
      make("line"), make("text", { texts: [video ? "片单 · 自然与远行" : "作者 · 林舟"] }),
      make("image", { images: [video ? "alpine" : "lake"], texts: [video ? "山海之间" : "海岛来信 · 全三章"] })] };
    page.content = { ...base.content, items: [main, rating, comments] };
  }
  return page;
}
