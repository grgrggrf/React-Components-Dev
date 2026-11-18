import { createSearchIndex } from "../utils";

interface SearchRecord {
  id: string;
  title: string;
  category: string;
  description: string;
  aliases?: string[];
}

/** 搜索与联想共用 Mock 数据，后续可在页面替换为 API 请求。 */
export const searchRecords: SearchRecord[] = [
  { id: "watermelon", title: "西瓜", category: "水果", description: "清甜多汁的西瓜。", aliases: ["watermelon"] },
  { id: "seedless-watermelon", title: "无籽西瓜", category: "水果", description: "适合切块分享的无籽西瓜。", aliases: ["seedless watermelon"] },
  { id: "watermelon-juice", title: "西瓜汁", category: "饮品", description: "鲜榨西瓜汁。", aliases: ["watermelon juice"] },
  { id: "apple", title: "苹果", category: "水果", description: "清脆的苹果。", aliases: ["apple"] },
  { id: "website", title: "品牌官网改版", category: "项目", description: "品牌故事、产品介绍和首页设计。" },
  { id: "guide", title: "品牌视觉规范", category: "文档", description: "配色、标志与页面排版规则。" },
  { id: "type", title: "品牌字体手册", category: "文档", description: "中英文字体、字号与行距说明。" },
  { id: "mobile", title: "移动端阅读体验", category: "项目", description: "手机和平板上的书架及阅读页面。" },
];

/** 模块加载时建索引，输入过程复用。数据更新时重新创建索引。 */
const suggestionIndex = createSearchIndex(searchRecords, {
  getText: item => item.title,
  getAliases: item => item.aliases ?? [],
});
const resultIndex = createSearchIndex(searchRecords, {
  getText: item => item.title,
  getAliases: item => [...(item.aliases ?? []), item.category, item.description],
});

export function getSearchSuggestions(keyword: string) {
  return suggestionIndex.search(keyword).map(item => ({
    value: item.title,
    description: [item.category, ...(item.aliases ?? [])].join(" · "),
  }));
}

export async function mockSearch(keyword: string) {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { keyword, items: resultIndex.search(keyword, Infinity) };
}
