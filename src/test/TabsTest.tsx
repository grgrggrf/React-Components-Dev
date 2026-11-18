import { Activity, lazy, Suspense } from "react";
import { useLocation, useNavigate } from "react-router";
import { ResponsiveTabs, ThemeToggle, useAppTheme } from "../uiComponents";
import TabsShowcase from "../pages/TabsShowcase/TabsShowcase";
import LoaderShowcase from "../pages/LoaderShowcase/LoaderShowcase";
import LayoutShowcase from "../pages/LayoutShowcase/LayoutShowcase";
import SearchShowcase from "../pages/SearchShowcase/SearchShowcase";
import SidebarShowcase from "../pages/SidebarShowcase/SidebarShowcase";
import IconLibrary from "../pages/IconLibrary/IconLibrary";
import SkeletonShowcase from "../pages/SkeletonShowcase/SkeletonShowcase";
import ThemeShowcase from "../pages/ThemeShowcase/ThemeShowcase";
const RatingShowcase = lazy(() => import("../pages/RatingShowcase/RatingShowcase"));
const DropdownShowcase = lazy(() => import("../pages/DropdownShowcase/DropdownShowcase"));

// 页面节点保持稳定；主题按钮更新不重建所有标签页，已有页面状态继续保留。
const showcaseItems = [
  { key: "theme", label: "主题", children: <ThemeShowcase /> },
  { key: "rating", label: "评分", children: <Suspense fallback={<p role="status">正在加载评分组件…</p>}><RatingShowcase /></Suspense> },
  { key: "dropdown", label: "下拉框", children: <Suspense fallback={<p role="status">正在加载下拉框…</p>}><DropdownShowcase /></Suspense> },
  { key: "skeleton", label: "骨架屏", children: <SkeletonShowcase /> },
  { key: "icons", label: "图标库", children: <IconLibrary /> },
  { key: "sidebar", label: "侧边栏", children: <SidebarShowcase /> },
  { key: "search", label: "搜索框", children: <SearchShowcase /> },
  { key: "tabs", label: "多标签栏", children: <TabsShowcase /> },
  { key: "loader", label: "加载器", children: <LoaderShowcase /> },
  { key: "layout", label: "布局", children: <LayoutShowcase /> },
];

function ThemeToolbar() {
  const navigate = useNavigate();
  const { mode, settings, setMode } = useAppTheme();
  return <header className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--app-radius)] border border-app-border bg-app-surface px-4 py-3">
    <button
      type="button"
      className="inline-flex cursor-pointer items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-app-primary"
      onClick={() => navigate("/theme")}
    >
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="24" height="24" className="shrink-0">
        <g fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
          <rect x="3" y="4" width="7" height="7" rx="1.6" />
          <rect x="3" y="14" width="7" height="7" rx="1.6" />
          <rect x="13" y="14" width="7" height="7" rx="1.6" />
        </g>
        <rect x="13.8" y="3.2" width="6.8" height="6.8" rx="1.45" transform="rotate(12 17.2 6.6)" fill="var(--component-mark-accent, var(--app-primary, currentColor))" />
      </svg>
      <strong>组件工作台</strong>
      <span className="ml-1 text-xs text-app-secondary">主题设置</span>
    </button>
    <ThemeToggle {...settings.toggle} mode={mode} onChange={setMode} />
  </header>;
}

/** 用公共标签栏承载组件测试页，浏览器返回和直接地址均可切换页面。 */
export default function TabsTest() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const activeKey = pathname === "/" ? "tabs" : pathname.slice(1);
  return (
    <div className="min-h-dvh min-w-0 bg-app-page p-2 text-app-text sm:p-4">
      <ThemeToolbar />
      <ResponsiveTabs
        activeKey={activeKey}
        onChange={(key) => navigate(key === "tabs" ? "/" : "/" + key)}
        // Activity 保留页面状态，将隐藏页面的渲染降为低优先级，并暂停其 Effects。
        items={showcaseItems.map(item => ({
          ...item,
          children: <Activity mode={item.key === activeKey ? "visible" : "hidden"}>{item.children}</Activity>,
        }))}
      />
    </div>
  );
}
