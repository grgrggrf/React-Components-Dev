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
  文件与资源: "light-dark(#096986, #8addf1)",
  企业管理: "light-dark(#4e42a3, #c0bfff)",
  数据展示: "light-dark(#057552, #89e5c0)",
  社区互动: "light-dark(#9f3479, #efa3ce)",
  电商交易: "light-dark(#ac4618, #ffbf93)",
  企业办公: "light-dark(#2362a0, #9fd5fc)",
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
  { path: "/chat", label: "聊天框", category: "输入与选择", icon: "chat", aliases: ["聊天", "私聊", "群聊", "人与人", "客服", "机器人", "AI 对话", "PeerChat", "SupportChat", "AIChat", "chat"], file: "ChatShowcase/ChatShowcase" },
  { path: "/comments", label: "评论区", category: "输入与选择", icon: "speech-bubble", aliases: ["讨论", "回复", "举报", "comments", "CommentSection"], file: "CommentSectionShowcase/CommentSectionShowcase" },
  { path: "/watermark", label: "水印", category: "外观与图标", icon: "watermark", aliases: ["文字水印", "图片水印", "平铺", "版权标记", "Watermark"], file: "WatermarkShowcase/WatermarkShowcase" },
  { path: "/avatar", label: "头像", category: "外观与图标", icon: "user", aliases: ["成员头像", "用户头像", "头像组", "拍照", "裁剪", "avatar", "MemberAvatar"], file: "AvatarShowcase/AvatarShowcase" },
  { path: "/business-table", label: "业务表格", category: "实用工具", icon: "table", aliases: ["表格", "管理表格", "可编辑工作表", "数据表格", "订单", "Excel", "电商零售", "MES 制造执行", "WMS 仓储", "IT 服务台", "ERP 采购管理", "CRM 客户管理", "HR 人力资源", "财务系统", "OA 协同办公", "QMS 质量管理", "设备管理", "视频网站后台", "系统管理", "Ant Design Table", "AG Grid", "BusinessTable", "WorksheetTable"], file: "BusinessTableShowcase/BusinessTableShowcase" },
  { path: "/carousel", label: "走马灯", category: "导航与布局", icon: "carousel", aliases: ["MediaCarousel", "轮播", "轮播图", "幻灯片", "carousel", "slider", "slideshow"], file: "CarouselShowcase/CarouselShowcase" },
  { path: "/browsing-history", label: "浏览历史", category: "导航与布局", icon: "history", aliases: ["历史记录", "访问记录", "浏览记录", "history", "browsing history"], file: "BrowsingHistoryShowcase/BrowsingHistoryShowcase" },
  { path: "/episodes", label: "选集", category: "导航与布局", icon: "chapters", aliases: ["视频选集","分集","漫画","小说章节","目录","episodes","playlist"], file: "EpisodeDirectoryShowcase/EpisodeDirectoryShowcase" },
  { path: "/video-player", label: "视频播放器", category: "实用工具", icon: "play", aliases: ["播放器", "弹幕", "清晰度", "倍速", "video", "player", "hls"], file: "VideoPlayerShowcase/VideoPlayerShowcase" },
  { path: "/theme", label: "主题", category: "外观与图标", icon: "sun", aliases: ["ThemeToggle", "ThemeProvider"], file: "ThemeShowcase/ThemeShowcase" },
  { path: "/icons", label: "图标库", category: "外观与图标", icon: "palette", aliases: ["CommonIcon"], file: "IconLibrary/IconLibrary" },
  { path: "/sidebar", label: "侧边栏", category: "导航与布局", icon: "sidebar", aliases: ["ResponsiveSidebar"], file: "SidebarShowcase/SidebarShowcase" },
  { path: "/", label: "多标签栏", category: "导航与布局", icon: "tabs", aliases: ["ResponsiveTabs", "tabs"], file: "TabsShowcase/TabsShowcase" },
  { path: "/layout", label: "布局", category: "导航与布局", icon: "layout", aliases: ["落地页", "后台管理", "数据看板", "页面搭建", "可视化搭建", "低代码", "页面编辑器", "网站首页", "视频详情", "阅读页面", "电商详情", "搜索结果", "个人中心", "表单页面", "登录注册页", "聊天页面", "文档页面", "数据源", "事件绑定", "模板导入导出", "landing page", "admin", "dashboard", "layout"], file: "LayoutShowcase/LayoutShowcase" },
  { path: "/pagination", label: "分页", category: "导航与布局", icon: "pagination", aliases: ["LazyPagination", "pagination", "上一页", "下一页", "懒加载", "加载更多"], file: "PaginationShowcase/PaginationShowcase" },
  { path: "/steps", label: "步骤条", category: "导航与布局", icon: "milestone", aliases: ["步骤", "流程", "step", "stepper", "wizard", "进度步骤"], file: "StepFlowShowcase/StepFlowShowcase" },
  { path: "/scrollbar", label: "滚动条", category: "导航与布局", icon: "scrollbar", aliases: ["scrollbar", "scroll area", "图标滑块", "滚动区域"], file: "ScrollAreaShowcase/ScrollAreaShowcase" },
  { path: "/search", label: "搜索框", category: "输入与选择", icon: "search", aliases: ["SearchInput"], file: "SearchShowcase/SearchShowcase" },
  { path: "/auth", label: "登录与注册", category: "输入与选择", icon: "log-in", aliases: ["登陆", "注册账号", "身份验证", "验证码", "login", "register", "auth"], file: "AuthFormShowcase/AuthFormShowcase" },
  { path: "/dropdown", label: "下拉框", category: "输入与选择", icon: "chevron-down", aliases: ["select"], file: "DropdownShowcase/DropdownShowcase" },
  { path: "/rating", label: "评分", category: "输入与选择", icon: "star", aliases: ["RatingPublisher", "RatingSummary", "star"], file: "RatingShowcase/RatingShowcase" },
  { path: "/floating-button", label: "悬浮图标按钮", category: "输入与选择", icon: "floating-button", aliases: ["悬浮按钮", "拖拽按钮", "floating action button", "fab"], file: "FloatingButtonShowcase/FloatingButtonShowcase" },
  { path: "/skeleton", label: "骨架屏", category: "加载与反馈", icon: "skeleton", aliases: ["ResponsiveSkeleton"], file: "SkeletonShowcase/SkeletonShowcase" },
  { path: "/countdown-button", label: "倒计时按钮", category: "加载与反馈", icon: "timer", aliases: ["CountdownButton", "开屏", "跳过广告", "视频片头", "激励广告", "倒计时", "防篡改"], file: "CountdownButtonShowcase/CountdownButtonShowcase" },
  { path: "/bubble-message", label: "气泡消息", category: "加载与反馈", icon: "circle-info", aliases: ["汽泡消息弹出框", "消息提示", "轻提示", "toast", "message"], file: "BubbleMessageShowcase/BubbleMessageShowcase" },
  { path: "/loader", label: "加载器", category: "加载与反馈", icon: "refresh", aliases: ["CartoonLoader", "CartoonLoadingButton", "loading"], file: "LoaderShowcase/LoaderShowcase" },
  { path: "/progress", label: "进度条", category: "加载与反馈", icon: "progress", aliases: ["progress bar", "slider", "滑动进度", "模拟进度", "上传进度", "缓冲进度", "分阶段"], file: "ProgressShowcase/ProgressShowcase" },
  { path: "/http-status", label: "状态码页面", category: "加载与反馈", icon: "status-cartoon-500", aliases: ["HttpStatusPage", "HTTP", "错误页", "状态页", "401", "403", "404", "410", "429", "500", "502", "503", "504"], file: "HttpStatusShowcase/HttpStatusShowcase" },
  { path: "/file-uploader", label: "文件上传", category: "文件与资源", icon: "upload", aliases: ["FileUploader"], file: "FileUploaderShowcase/FileUploaderShowcase" },
  { path: "/image-viewer", label: "图片查看器", category: "文件与资源", icon: "image", aliases: ["ImageViewer"], file: "ImageViewerShowcase/ImageViewerShowcase" },
  { path: "/file-preview", label: "文件预览", category: "文件与资源", icon: "file-search", aliases: ["FilePreview"], file: "FilePreviewShowcase/FilePreviewShowcase" },
  { path: "/dynamic-form", label: "动态表单", category: "企业管理", icon: "form", aliases: ["DynamicForm"], file: "DynamicFormShowcase/DynamicFormShowcase" },
  { path: "/query-builder", label: "高级筛选器", category: "企业管理", icon: "filter", aliases: ["QueryBuilder"], file: "QueryBuilderShowcase/QueryBuilderShowcase" },
  { path: "/tree-picker", label: "树形选择器", category: "企业管理", icon: "tree", aliases: ["TreePicker"], file: "TreePickerShowcase/TreePickerShowcase" },
  { path: "/detail-view", label: "业务详情", category: "企业管理", icon: "file-text", aliases: ["DetailView"], file: "DetailViewShowcase/DetailViewShowcase" },
  { path: "/statistic-card", label: "数据统计卡片", category: "数据展示", icon: "trend", aliases: ["StatisticCard"], file: "StatisticCardShowcase/StatisticCardShowcase" },
  { path: "/data-chart", label: "通用图表", category: "数据展示", icon: "bar-chart", aliases: ["DataChart"], file: "DataChartShowcase/DataChartShowcase" },
  { path: "/ranking-list", label: "排名榜", category: "数据展示", icon: "ranking", aliases: ["RankingList"], file: "RankingListShowcase/RankingListShowcase" },
  { path: "/notification-center", label: "消息通知中心", category: "社区互动", icon: "bell", aliases: ["NotificationCenter"], file: "NotificationCenterShowcase/NotificationCenterShowcase" },
  { path: "/favorites", label: "收藏夹", category: "社区互动", icon: "bookmark", aliases: ["Favorites"], file: "FavoritesShowcase/FavoritesShowcase" },
  { path: "/interaction-bar", label: "互动操作栏", category: "社区互动", icon: "thumbs-up", aliases: ["InteractionBar"], file: "InteractionBarShowcase/InteractionBarShowcase" },
  { path: "/content-publisher", label: "内容发布器", category: "社区互动", icon: "edit", aliases: ["ContentPublisher"], file: "ContentPublisherShowcase/ContentPublisherShowcase" },
  { path: "/product-card", label: "商品卡片", category: "电商交易", icon: "shopping-bag", aliases: ["ProductCard"], file: "ProductCardShowcase/ProductCardShowcase" },
  { path: "/sku-selector", label: "商品规格选择器", category: "电商交易", icon: "sku", aliases: ["SkuSelector"], file: "SkuSelectorShowcase/SkuSelectorShowcase" },
  { path: "/shopping-cart", label: "购物车", category: "电商交易", icon: "cart", aliases: ["ShoppingCart"], file: "ShoppingCartShowcase/ShoppingCartShowcase" },
  { path: "/order-card", label: "订单卡片", category: "电商交易", icon: "receipt", aliases: ["OrderCard"], file: "OrderCardShowcase/OrderCardShowcase" },
  { path: "/schedule-calendar", label: "日历与日程", category: "企业办公", icon: "calendar", aliases: ["ScheduleCalendar"], file: "ScheduleCalendarShowcase/ScheduleCalendarShowcase" },
  { path: "/kanban-board", label: "拖拽看板", category: "企业办公", icon: "kanban", aliases: ["KanbanBoard"], file: "KanbanBoardShowcase/KanbanBoardShowcase" },
  { path: "/approval-flow", label: "审批流程", category: "企业办公", icon: "approval", aliases: ["ApprovalFlow"], file: "ApprovalFlowShowcase/ApprovalFlowShowcase" },
  { path: "/print-preview", label: "打印预览", category: "企业办公", icon: "printer", aliases: ["PrintPreview"], file: "PrintPreviewShowcase/PrintPreviewShowcase" },
  { path: "/compress-image", label: "图片压缩", category: "实用工具", icon: "image-compress", aliases: ["image compression"], file: "ImageCompressionDemo" },
  { path: "/utility-test", label: "工具函数测试", category: "实用工具", icon: "tools", aliases: ["clampFinite", "delay", "downloadBlob", "formatBytes"], file: "UtilityFunctionTest" },
];

export const showcaseCatalog: ShowcaseEntry[] = entries.flatMap(({ file, ...entry }) => {
  const load = pages[`../pages/${file}.tsx`];
  return load ? [{ ...entry, Page: lazy(load) }] : [];
});
