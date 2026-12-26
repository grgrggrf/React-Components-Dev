import light from "../../uiComponents/VideoPlayer/coast-poster.webp?inline";
import ship from "../../uiComponents/ContentTagSystem/art/ship.svg?inline";
import forest from "../../uiComponents/ContentTagSystem/art/forest.svg?inline";
import tower from "../../uiComponents/ContentTagSystem/art/tower.svg?inline";
import fruit from "../../uiComponents/ContentTagSystem/art/fruit.svg?inline";
import sea from "../../uiComponents/UserProfileCard/art/sea.svg?inline";
import evening from "../../uiComponents/UserProfileCard/art/evening.svg?inline";
import avatar from "../../uiComponents/UserProfileCard/art/lin.svg?inline";
import { emptyFavorites, folderColors, type FavoriteWork } from "../../shared/favorites";
import type { ExampleOptions } from "./Example";

export const defaults: ExampleOptions = {
  accent: "#2367e9", radius: 16, icon: "star", showCount: true, quick: true, showCovers: true, compact: false,
  allowPublic: true, allowNotes: true, batch: true, emptyText: "还没有收藏任何内容，遇到喜欢的内容就收藏起来吧！",
};
const featured: FavoriteWork = { id: "coast", name: "海岸来信 04 · 灯塔守夜人", type: "视频", author: "南岸影像",
  count: 328, cover: light, meta: "24:36" };
const samples = [
  ["islands","风起时，驶向群岛","视频","风帆计划",ship,"18:25","weekend,trip"],
  ["letters","落日森林的回信","小说","林屿",forest,"第 32 章","books","适合在火车上读"],
  ["moon","月光下的钟楼","漫画","栗子画社",tower,"更新至 18 话","books"],
  ["summer","夏天的 12 种吃法","视频","一颗西柚",fruit,"09:48","default,weekend"],
  ["shore","沿海小城漫游手记","文章","向海而生",sea,"8 分钟阅读","trip","下个月去"],
  ["sunset","把黄昏装进相机","视频","山雀日记",evening,"12:06","default"],
  ["snow","山谷里的第一场雪","小说","木舟",forest,"已完结","default,books"],
  ["port","旧港口的声音地图","视频","岛屿广播",ship,"已下架","weekend"],
];

export const scenes = {
  normal: "正常", empty: "暂无收藏", emptyFolder: "单个收藏夹为空", defaultOnly: "仅默认夹 · 有收藏",
  first: "首次使用 · 仅默认空夹", unavailable: "全部作品已失效", guest: "未登录", loading: "加载中",
  offline: "网络断开", network: "连接失败", timeout: "加载超时", server: "服务器异常", save: "保存失败", lost: "提交结果待核对",
};
export type Scene = keyof typeof scenes;
export function sampleFor(scene: Scene) {
  const data = emptyFavorites();
  const simple = scene === "first" || scene === "defaultOnly";
  if (!simple) data.folders.push(
    { id: "weekend", name: "周末片单", color: folderColors[1], public: true },
    { id: "trip", name: "旅行灵感", color: folderColors[2], public: false },
    { id: "books", name: "小说与漫画", color: folderColors[3], public: false },
  );
  if (scene !== "first" && scene !== "empty") data.entries = samples.map(([id,name,type,author,cover,meta,groups,note], i) => ({
    work: { id, name, type, author, cover, meta, count: 375 + i * 47,
      unavailable: id === "port" || scene === "unavailable" ? "作品已下架" : undefined },
    folderIds: simple ? ["default"] : groups.split(","), note: note ?? "",
  }));
  if (scene === "emptyFolder") data.folders.push({ id: "new", name: "想看的纪录片", color: folderColors[4], public: false });
  return { data, featured, avatar };
}
