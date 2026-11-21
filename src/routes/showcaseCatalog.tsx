import { lazy } from "react";
import type { ComponentType } from "react";
import type { CommonIconName } from "../uiComponents";
import ThemeShowcase from "../pages/ThemeShowcase/ThemeShowcase";
import IconLibrary from "../pages/IconLibrary/IconLibrary";
import SidebarShowcase from "../pages/SidebarShowcase/SidebarShowcase";
import TabsShowcase from "../pages/TabsShowcase/TabsShowcase";
import LayoutShowcase from "../pages/LayoutShowcase/LayoutShowcase";
import SearchShowcase from "../pages/SearchShowcase/SearchShowcase";
import SkeletonShowcase from "../pages/SkeletonShowcase/SkeletonShowcase";
import LoaderShowcase from "../pages/LoaderShowcase/LoaderShowcase";
import ImageCompressionDemo from "../pages/ImageCompressionDemo";

const DropdownShowcase = lazy(() => import("../pages/DropdownShowcase/DropdownShowcase"));
const RatingShowcase = lazy(() => import("../pages/RatingShowcase/RatingShowcase"));
const FloatingButtonShowcase = lazy(() => import("../pages/FloatingButtonShowcase/FloatingButtonShowcase"));
const ProgressShowcase = lazy(() => import("../pages/ProgressShowcase/ProgressShowcase"));
const PaginationShowcase = lazy(() => import("../pages/PaginationShowcase/PaginationShowcase"));
const ScrollAreaShowcase = lazy(() => import("../pages/ScrollAreaShowcase/ScrollAreaShowcase"));
const HttpStatusShowcase = lazy(() => import("../pages/HttpStatusShowcase/HttpStatusShowcase"));
const AuthFormShowcase = lazy(() => import("../pages/AuthFormShowcase/AuthFormShowcase"));
const UtilityFunctionTest = lazy(() => import("../pages/UtilityFunctionTest"));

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
export const showcaseCatalog: ShowcaseEntry[] = [
  { path: "/theme", label: "主题", category: "外观与图标", icon: "sun", Page: ThemeShowcase },
  { path: "/icons", label: "图标库", category: "外观与图标", icon: "palette", Page: IconLibrary },
  { path: "/sidebar", label: "侧边栏", category: "导航与布局", icon: "menu", Page: SidebarShowcase },
  { path: "/", label: "多标签栏", category: "导航与布局", icon: "chapters", aliases: ["tabs"], Page: TabsShowcase },
  { path: "/layout", label: "布局", category: "导航与布局", icon: "comic-panels", Page: LayoutShowcase },
  { path: "/pagination", label: "分页", category: "导航与布局", icon: "chapters", aliases: ["pagination", "上一页", "下一页", "懒加载", "加载更多"], Page: PaginationShowcase },
  { path: "/scrollbar", label: "滚动条", category: "导航与布局", icon: "arrow-down", aliases: ["scrollbar", "scroll area", "图标滑块", "滚动区域"], Page: ScrollAreaShowcase },
  { path: "/search", label: "搜索框", category: "输入与选择", icon: "search", Page: SearchShowcase },
  { path: "/auth", label: "登录与注册", category: "输入与选择", icon: "log-in", aliases: ["登陆", "注册账号", "身份验证", "验证码", "login", "register", "auth"], Page: AuthFormShowcase },
  { path: "/dropdown", label: "下拉框", category: "输入与选择", icon: "arrow-down", aliases: ["select"], Page: DropdownShowcase },
  { path: "/rating", label: "评分", category: "输入与选择", icon: "sparkles", aliases: ["star"], Page: RatingShowcase },
  { path: "/floating-button", label: "悬浮图标按钮", category: "输入与选择", icon: "arrow-down", aliases: ["悬浮按钮", "拖拽按钮", "floating action button", "fab"], Page: FloatingButtonShowcase },
  { path: "/skeleton", label: "骨架屏", category: "加载与反馈", icon: "layers", Page: SkeletonShowcase },
  { path: "/loader", label: "加载器", category: "加载与反馈", icon: "refresh", aliases: ["loading"], Page: LoaderShowcase },
  { path: "/progress", label: "进度条", category: "加载与反馈", icon: "timer", aliases: ["progress bar", "slider", "滑动进度", "模拟进度", "上传进度", "缓冲进度", "分阶段"], Page: ProgressShowcase },
  { path: "/http-status", label: "状态码页面", category: "加载与反馈", icon: "status-cartoon-500", aliases: ["HTTP", "错误页", "状态页", "401", "403", "404", "410", "429", "500", "502", "503", "504"], Page: HttpStatusShowcase },
  { path: "/compress-image", label: "图片压缩", category: "实用工具", icon: "image", aliases: ["image compression"], Page: ImageCompressionDemo },
  { path: "/utility-test", label: "工具函数测试", category: "实用工具", icon: "timer", aliases: ["clampFinite", "delay", "downloadBlob", "formatBytes"], Page: UtilityFunctionTest },
];
