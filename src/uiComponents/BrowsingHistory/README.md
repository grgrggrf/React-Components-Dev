# 浏览历史

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

`BrowsingHistory` 展示和管理站内访问记录。`useRecordPageVisit` 在站点路由布局里采集访问。二者共用同一个存储实例，可以分别挂载。组件使用自己的样式、查询缓存和已安装的 Ant Design 控件，可直接从 `uiComponents/BrowsingHistory` 引入。

## 接入页面

单独迁移组件时，保留 `src/shared/network/context.ts` 以及 `src/utils/` 下的 `network`、`delay`、`getPageRange`、`formatDuration`、`resolveHttpUrl`、`clampFinite` 和 `clamp` 目录。使用 React、Ant Design、`@ant-design/icons`、TanStack Query、`es-toolkit` 和 CSS Modules。组件自带查询客户端，工作台复制的路由示例还需在 React Router 下使用。片长按累计分钟显示，历史链接仅允许同源页面。依赖安装见[工具迁移指南](../../utils/MIGRATION.md)。

下面以 React Router 为例。将 `SiteLayout` 挂为父路由，将 `HistoryPage` 挂在子路由 `/history`。每个需要记录的路由在 `handle.history` 提供标题和类型，业务页面也可以直接调用 `store.record(visit)`。

```tsx
import { Outlet, useLocation, useMatches, useNavigate } from "react-router";
import {
  BrowsingHistory, createLocalHistoryStore, useRecordPageVisit, type HistoryVisit,
} from "./uiComponents/BrowsingHistory";

const store = createLocalHistoryStore("my-site:guest");

// 路由示例：
// { path: "watch/:id", handle: { history: { title: "海岸来信", type: "video", durationSeconds: 1282, cover: "/posters/coast.webp" } }, ... }
export function SiteLayout() {
  const location = useLocation();
  const matches = useMatches();
  const handle = matches.at(-1)?.handle as { history?: Omit<HistoryVisit, "href"> } | undefined;
  const visit = handle?.history;
  useRecordPageVisit(visit ? { ...visit, href: location.pathname } : null, location.key, store);
  return <Outlet />;
}

export function HistoryPage() {
  const navigate = useNavigate();
  return <BrowsingHistory store={store} layout="masonry" columns={2}
    loading="lazy" pageSize={12} onOpen={entry => navigate(entry.href)} />;
}
```

挂载一次采集逻辑即可覆盖直达、回访、前进和后退。每次独立导航生成一条记录。传入 `null` 可跳过历史页、登录回调等页面。异步获取标题或视频信息时，在元数据就绪前传入 `null`。如业务用查询参数定位内容，可在 `href` 中保留章节、作品 ID 等必要参数。记录链接支持同源 HTTP(S) 地址，未提供 `onOpen` 时通过普通链接回访。

## 参数

| 参数 | 默认值 | 用途 |
| --- | --- | --- |
| `layout`、`columns`、`gap` | `masonry`、2、14 px | 纵向时间列表 `list`、等宽网格 `grid` 或瀑布流 `masonry`。网格与瀑布流最多 6 列，按容器宽度收窄。 |
| `theme` | `teal` | 青绿、海蓝 `blue`、暮紫 `violet`、石墨 `slate`。 |
| `appearance` | `auto` | 视频、图片和漫画可显示封面；`default` 统一显示图标和文字。 |
| `loading`、`pageSize` | `page`、6 | 分页或 `lazy` 触底分批加载。每批条数为正整数，懒加载另有键盘可操作的加载按钮。 |
| `defaultPeriod` | `"30"` | 初始时间范围，支持 `"7"`、`"30"`、`"90"`、`"half"`。用户也可选最近半年内的日期区间。 |
| `defaultVideoDuration` | `"all"` | 选中视频类型时的初始片长档位。支持 `under5`、`5to30`、`30to60`、`60plus`。`onVideoDurationChange` 可接收档位变更。 |
| `store` | 默认访客本地存储 | 向历史页和记录逻辑传同一实例。 |
| `onOpen`、`onRecordingChange` | 可选 | 自定义站内跳转，或接收首次读取及后续变化的记录偏好。 |

`HistoryVisit` 必填 `title` 和 `href`。可选 `type` 为 `video / image / comic / article / doc / page`，还可传 `cover`、`source`、`description` 和视频进度 `progress`（0 至 100）。视频业务提供实际封面和进度，列表负责展示。搜索匹配标题和路径，可与日期、类型和时间排序组合。

选择“视频”时，会在最近半年内按视频总时长筛选；切回其他类型或全部类型会恢复上次选择的访问日期。用 `durationSeconds` 传入以秒为单位的总片长。四个区间依次为小于 300 秒、300 至不足 1800 秒、1800 至不足 3600 秒，以及 3600 秒及以上。未知片长或直播仅进入“全部时长”。同一次访问可以在媒体元数据加载后将实际片长传给 `useRecordPageVisit`，本地存储会更新原记录。

接入后端时，仅当 `query.type === "video"` 且传入 `query.videoDuration` 时按对应区间过滤。先过滤，再计算总数和分页。若支持异步补全片长，在 `record(visit, onSaved)` 成功提交后调用 `onSaved?.(id)`，并实现 `setVideoDuration(id, seconds)` 更新当前账号的该条记录。

## 存储与用户

本地实现使用 IndexedDB，默认为开启记录。开关持久保存，写入时与新增记录在同一事务中检查。关闭期间的导航不会补录。清空只删除当前存储空间的访问记录，保留开关偏好。再次访问或查询时会清理早于六个自然月的记录。当前标签页立即收到更新，其他同源标签页通过存储变更通知刷新。

登录后，按用户 ID 创建稳定实例，例如在外层组件中使用 `useMemo(() => createLocalHistoryStore("my-site:" + userId), [userId])`。再将它同时传给历史页和记录逻辑。`defaultRecording` 只决定第一次创建这个空间的开关值。

跨设备同步可以传入实现 `BrowsingHistoryStore` 的 API 适配器。`list(query, signal)` 返回当前页的 `entries` 和筛选后的 `total`，页码从 1 开始，时间为按本地日界计算的毫秒时间戳，首尾均包含。服务端按访问时间和唯一 ID 稳定排序，并按登录身份执行记录、删除、清空和偏好读写。写入端同样需要检查记录开关。`subscribe` 可选，适合将其他页面或设备的更新通知当前列表。组件无需依赖任何调试页。
