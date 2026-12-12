import { lazy } from "react";
import type { ComponentType } from "react";
import type { CommonIconName } from "../uiComponents";
// 用按需导入发现实际存在的页面。删去某个调试页时，它会从目录和路由同时消失。
const pages = import.meta.glob<{ default: ComponentType }>([
  "../pages/*/*Showcase.tsx",
  "../pages/IconLibrary/IconLibrary.tsx",
  "../pages/*.tsx",
]);

export const categoryColors = {
  外观与图标: "light-dark(#7254c6, #b69cf5)",
  导航与布局: "light-dark(#3269b0, #91bbf2)",
  输入与选择: "light-dark(#067b76, #73cec4)",
  加载与反馈: "light-dark(#ab641b, #eab078)",
  实用工具: "light-dark(#4a7489, #9dc7d8)",
};

export interface ShowcaseEntry {
  path: string;
  label: string;
  category: keyof typeof categoryColors;
  icon: CommonIconName;
  aliases?: string[];
  Page: ComponentType;
}

// 每个页面在这里登记一次，路由、分类、搜索和面包屑共用此清单。
const entries: (Omit<ShowcaseEntry, "Page"> & { file: string })[] = [
  { path: "/comments", label: "评论区", category: "输入与选择", icon: "chapters", aliases: ["讨论", "回复", "举报", "comments", "CommentSection"], file: "CommentSectionShowcase/CommentSectionShowcase" },
  { path: "/watermark", label: "水印", category: "外观与图标", icon: "image", aliases: ["文字水印", "图片水印", "平铺", "版权标记", "Watermark"], file: "WatermarkShowcase/WatermarkShowcase" },
  { path: "/avatar", label: "头像", category: "外观与图标", icon: "image", aliases: ["成员头像", "用户头像", "头像组", "拍照", "裁剪", "avatar", "MemberAvatar"], file: "AvatarShowcase/AvatarShowcase" },
  { path: "/business-table", label: "业务表格", category: "实用工具", icon: "receipt", aliases: ["表格", "管理表格", "可编辑工作表", "数据表格", "订单", "Excel", "电商零售", "MES 制造执行", "WMS 仓储", "IT 服务台", "ERP 采购管理", "CRM 客户管理", "HR 人力资源", "财务系统", "OA 协同办公", "QMS 质量管理", "设备管理", "视频网站后台", "系统管理", "Ant Design Table", "AG Grid", "BusinessTable", "WorksheetTable"], file: "BusinessTableShowcase/BusinessTableShowcase" },
  { path: "/carousel", label: "走马灯", category: "导航与布局", icon: "image", aliases: ["轮播", "轮播图", "幻灯片", "carousel", "slider", "slideshow"], file: "CarouselShowcase/CarouselShowcase" },
  { path: "/browsing-history", label: "浏览历史", category: "导航与布局", icon: "history", aliases: ["历史记录", "访问记录", "浏览记录", "history", "browsing history"], file: "BrowsingHistoryShowcase/BrowsingHistoryShowcase" },
  { path: "/episodes", label: "选集", category: "导航与布局", icon: "chapters", aliases: ["视频选集","分集","漫画","小说章节","目录","episodes","playlist"], file: "EpisodeDirectoryShowcase/EpisodeDirectoryShowcase" },
  { path: "/video-player", label: "视频播放器", category: "实用工具", icon: "play", aliases: ["播放器", "弹幕", "清晰度", "倍速", "video", "player", "hls"], file: "VideoPlayerShowcase/VideoPlayerShowcase" },
  { path: "/theme", label: "主题", category: "外观与图标", icon: "sun", file: "ThemeShowcase/ThemeShowcase" },
  { path: "/icons", label: "图标库", category: "外观与图标", icon: "palette", file: "IconLibrary/IconLibrary" },
  { path: "/sidebar", label: "侧边栏", category: "导航与布局", icon: "menu", file: "SidebarShowcase/SidebarShowcase" },
  { path: "/", label: "多标签栏", category: "导航与布局", icon: "chapters", aliases: ["tabs"], file: "TabsShowcase/TabsShowcase" },
  { path: "/layout", label: "布局", category: "导航与布局", icon: "comic-panels", file: "LayoutShowcase/LayoutShowcase" },
  { path: "/pagination", label: "分页", category: "导航与布局", icon: "chapters", aliases: ["pagination", "上一页", "下一页", "懒加载", "加载更多"], file: "PaginationShowcase/PaginationShowcase" },
  { path: "/steps", label: "步骤条", category: "导航与布局", icon: "milestone", aliases: ["步骤", "流程", "step", "stepper", "wizard", "进度步骤"], file: "StepFlowShowcase/StepFlowShowcase" },
  { path: "/scrollbar", label: "滚动条", category: "导航与布局", icon: "arrow-down", aliases: ["scrollbar", "scroll area", "图标滑块", "滚动区域"], file: "ScrollAreaShowcase/ScrollAreaShowcase" },
  { path: "/search", label: "搜索框", category: "输入与选择", icon: "search", file: "SearchShowcase/SearchShowcase" },
  { path: "/auth", label: "登录与注册", category: "输入与选择", icon: "log-in", aliases: ["登陆", "注册账号", "身份验证", "验证码", "login", "register", "auth"], file: "AuthFormShowcase/AuthFormShowcase" },
  { path: "/dropdown", label: "下拉框", category: "输入与选择", icon: "arrow-down", aliases: ["select"], file: "DropdownShowcase/DropdownShowcase" },
  { path: "/rating", label: "评分", category: "输入与选择", icon: "sparkles", aliases: ["star"], file: "RatingShowcase/RatingShowcase" },
  { path: "/floating-button", label: "悬浮图标按钮", category: "输入与选择", icon: "arrow-down", aliases: ["悬浮按钮", "拖拽按钮", "floating action button", "fab"], file: "FloatingButtonShowcase/FloatingButtonShowcase" },
  { path: "/skeleton", label: "骨架屏", category: "加载与反馈", icon: "layers", file: "SkeletonShowcase/SkeletonShowcase" },
  { path: "/bubble-message", label: "气泡消息", category: "加载与反馈", icon: "circle-info", aliases: ["汽泡消息弹出框", "消息提示", "轻提示", "toast", "message"], file: "BubbleMessageShowcase/BubbleMessageShowcase" },
  { path: "/loader", label: "加载器", category: "加载与反馈", icon: "refresh", aliases: ["loading"], file: "LoaderShowcase/LoaderShowcase" },
  { path: "/progress", label: "进度条", category: "加载与反馈", icon: "timer", aliases: ["progress bar", "slider", "滑动进度", "模拟进度", "上传进度", "缓冲进度", "分阶段"], file: "ProgressShowcase/ProgressShowcase" },
  { path: "/http-status", label: "状态码页面", category: "加载与反馈", icon: "status-cartoon-500", aliases: ["HTTP", "错误页", "状态页", "401", "403", "404", "410", "429", "500", "502", "503", "504"], file: "HttpStatusShowcase/HttpStatusShowcase" },
  { path: "/compress-image", label: "图片压缩", category: "实用工具", icon: "image", aliases: ["image compression"], file: "ImageCompressionDemo" },
  { path: "/utility-test", label: "工具函数测试", category: "实用工具", icon: "timer", aliases: ["clampFinite", "delay", "downloadBlob", "formatBytes"], file: "UtilityFunctionTest" },
];

export const showcaseCatalog: ShowcaseEntry[] = entries.flatMap(({ file, ...entry }) => {
  const load = pages[`../pages/${file}.tsx`];
  return load ? [{ ...entry, Page: lazy(load) }] : [];
});
