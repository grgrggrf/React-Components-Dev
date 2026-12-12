import { createLocalHistoryStore } from "../../uiComponents/BrowsingHistory/localStore";
import type { HistoryVisit } from "../../uiComponents/BrowsingHistory/types";
import coast from "../../uiComponents/VideoPlayer/coast-poster.webp";
import dragon from "../../shared/icons/characters/anime-chatgpt-unselected.webp";
import comic from "../../shared/icons/characters/anime-qwen.webp";

// 示例数据有独立的存储空间和记录开关。链接均指向工作台中对应的实际页面。
const samples: (HistoryVisit & { daysAgo: number })[] = [
  { daysAgo: 0, type: "video", title: "海岸来信 · 第 06 集", href: "/video-player", source: "海岸纪行", cover: coast, progress: 100, durationSeconds: 1282 },
  { daysAgo: 0, type: "article", title: "在移动端编排内容", href: "/layout", source: "设计手记", description: "从单列阅读到多列卡片，给长标题留出空间。" },
  { daysAgo: 1, type: "image", title: "白龙绘集 · 角色立绘", href: "/icons", source: "白龙画室", cover: dragon },
  { daysAgo: 1, type: "doc", title: "分页与增量加载", href: "/pagination", source: "组件文档" },
  { daysAgo: 2, type: "comic", title: "山风手记 · 第 12 话", href: "/episodes", source: "山风画室", cover: comic },
  { daysAgo: 3, type: "article", title: "日间与夜间的配色", href: "/theme", source: "设计手记", description: "记录阅读背景、文字和交互颜色的搭配。" },
  { daysAgo: 5, type: "video", title: "海岸来信 · 第 05 集", href: "/video-player", source: "海岸纪行", cover: coast, progress: 42, durationSeconds: 2610 },
  { daysAgo: 6, type: "video", title: "海岸来信 · 预告片", href: "/video-player", source: "海岸纪行", cover: coast, durationSeconds: 183 },
  { daysAgo: 38, type: "video", title: "海岸来信 · 长篇特辑", href: "/video-player", source: "海岸纪行", cover: coast, durationSeconds: 4350 },
  { daysAgo: 8, type: "doc", title: "用步骤条组织长表单", href: "/steps", source: "组件文档" },
  { daysAgo: 14, type: "image", title: "角色表情与动作", href: "/icons", source: "插画图鉴", cover: comic },
  { daysAgo: 26, type: "doc", title: "搜索建议与键盘导航", href: "/search", source: "组件文档" },
  { daysAgo: 46, type: "page", title: "工作台首页", href: "/", source: "组件工作台" },
  { daysAgo: 103, type: "comic", title: "山风手记 · 第一话", href: "/episodes", source: "山风画室" },
];

export const sampleHistory = createLocalHistoryStore("component-workbench-samples", {
  lookupVideoDuration: entry => samples.find(sample => sample.type === "video" && sample.href === entry.href && sample.title === entry.title)?.durationSeconds,
  initialVisits: () => samples.map(({ daysAgo, ...visit }, index) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return { ...visit, visitedAt: date.getTime() - (index + 1) * 60000 };
  }),
});
