# 选集

在工作台的「导航与布局 → 选集」或 `/episodes` 调整参数。「复制组件」会生成完整 TSX，包含当前配置、示例数据源和选择回调。将示例放在本项目的 `src` 下即可使用。默认演示 240 集，每组 50 集，最后一组是 201–240。切换到 750 集可预览 15 个标签，12,000 集可预览长目录。

## 分集标签

在「分集标签 → 每组集数」输入 20，按回车或移出输入框，即可显示 `1 - 20`、`21 - 40`、`41 - 60` 等标签。代码中使用 `<EpisodeDirectory items={episodes} bandSize={20} />`。选集、分话和章节共用这个参数。独立迁移时一并保留 [getPageRange](../../utils/getPageRange/getPageRange.ts)。

- 点击标签只切换目录范围，选中具体条目才触发 `onSelect`。跳号和「定位当前」会切到目标所在组。未指定 `initialNumber` 时，分组目录首次打开优先显示已选条目所在组。
- 标签随容器宽度换行，空目录或仅一组时隐藏。超过 40 组时按批切换标签。倒序保留相同的区间边界。共 103 集、每组 20 集时，倒序第一组为 101–103，显示 103、102、101。
- 分页和懒加载都限制在当前组内。每组 50 集且每页 20 集时，51–100 组分三页，最后一页显示 91–100。远端请求的 `offset` 仍按整个目录排序计算，`limit` 在组末截短。
- 关闭「显示分集标签」或传 `showBandTabs={false}` 可恢复整目录分页与懒加载，长目录继续使用区间下拉定位。旧工作台收藏沿用原有下拉模式和区间跨度。

## 使用本地数据

```tsx
import { EpisodeDirectory, type EpisodeItem } from "./uiComponents/EpisodeDirectory";

const episodes: EpisodeItem[] = [
  { id: "s1-e1", title: "码头的来信", badge: "free" },
  { id: "s1-e2", title: "退潮之后", badge: "extra" },
  { id: "s1-e3", title: "雾里的灯塔", locked: true, lockedReason: "本集尚未开放" },
];

export default function SeasonOne() {
  return <EpisodeDirectory
    directoryKey="海岸来信-第一季"
    title="海岸来信 · 第一季"
    media="video"
    items={episodes}
    itemWidth={96}
    itemHeight={48}
    defaultSelectedNumber={1}
    badges={{ extra: { label: "番外", background: "#e8e0f3", color: "#594477" } }}
  />;
}
```

按正序传入 `items`。每条使用稳定且唯一的 `id`。用户点击可访问条目时触发 `onSelect(item, number)`，外层页面可用 `item.id` 切换视频或加载章节正文。点击受限条目触发 `onRestricted(item, number)`，保留原选择。`badge` 只决定展示，`locked` 决定点击行为。预设徽记键为 `free`、`new`、`locked`。

## 数据规模与样式

| 参数 | 行为 |
| --- | --- |
| `media`、`title` | 视频网格 `video`、漫画分话卡片 `comic`、小说章节列表 `novel`，可指定作品或季卷标题 |
| `layout`、`longThreshold` | 默认 `auto`，目录总数 ≥ 100 时显示长目录工具。可以变更阈值或固定 `short` / `long` |
| `loading`、`pageSize` | `page` 分页或 `lazy` 懒加载。每页或每批 1–1000 条，默认 100 |
| `pageIndicator`、`lazyIndicator` | 分别设置分页等待和懒加载等待的样式，两组设置可同时传入 |
| `batchUnit`、`batchPages` | 懒加载默认按 `items`；选 `pages` 时每批为 `pageSize × batchPages`，尾批取剩余条数。滚到底部自动追加，也可以点击加载按钮 |
| `showBandTabs`、`bandSize` | 默认开启分集标签，每组 50 条。组大小为正整数，非法值回退到 50。关闭标签后，组大小控制长目录的下拉区间跨度 |
| `columns`、`maxHeight` | 视频网格默认最多 6 列，按容器宽度缩减。滚动区最大高度默认 335 px |
| `itemWidth`、`itemHeight` | 单个集、话或章按钮的宽高，可分别设置为 32–2000 px。默认按列均分宽度，视频和漫画高 56 px，小说高 43 px。固定宽度时按可用空间减少列数，单列仍放不下时收窄至容器宽度。6 px 行间距另计，加载骨架沿用按钮尺寸 |
| `showSort`、`showJump`、`showLocate` | 控制排序、长目录跳号、定位当前集的入口 |
| `background`、`color`、`selectedBackground`、`selectedColor` | 未选中和选中条目的底色与字色。省略时使用设计稿配色 |
| `showBadges`、`badges`、`badgeShape` | 控制徽记显示，按键配置文字、背景和字色。形状支持 `corner`、`pill` |
| `selectedNumber`、`defaultSelectedNumber` | 受控或非受控的一基序号，0 表示尚未选择。序号始终对应正序目录 |
| `order`、`defaultOrder`、`onOrderChange` | 受控或非受控的 `asc` / `desc`。排序只改变浏览顺序 |
| `initialNumber`、`directoryKey`、`emptyText` | 指定首次定位序号、独立作品或季卷的身份、空目录提示 |

## 接后端

传 `source` 可按范围读取数据。下面的接口地址是接入示例，工作台使用本地生成的数据。

```tsx
import { EpisodeDirectory, type EpisodeItem, type EpisodeSource } from "./uiComponents/EpisodeDirectory";
import { axiosGet } from "./services/axios";

export default function RemoteSeason({ seasonId, total }: { seasonId: string; total: number }) {
  const source: EpisodeSource = {
    key: "season:" + seasonId,
    total,
    loadRange({ offset, limit, order, signal }) {
      return axiosGet<EpisodeItem[]>("/episodes", { seasonId, offset, limit, order }, { signal });
    },
  };
  return <EpisodeDirectory
    source={source}
    media="video"
    loading="lazy"
    pageSize={100}
    pageIndicator={{ kind: "skeleton", skeletonRows: 3 }}
    lazyIndicator={{ kind: "icon-text", shape: "pulse-dots", text: "正在读取选集…" }}
  />;
}
```

`total` 来自当前目录。后端先按 `order` 稳定排序，再按零基 `offset` 和 `limit` 取数，返回恰好 `limit` 条。组件会按总数截短尾批。跳到远端集数时直接读取目标所在范围。首次读取和追加失败均可重试，后端适配器可将 `signal` 交给请求库以取消过期请求。总数变化时同步更新 `total`，作品、筛选、用户权限或内容版本变化时更新 `source.key`，以区分缓存。

组件使用 TanStack Query 和 `@rc-component/virtual-list`。同一应用有 QueryClientProvider 时共享其中的客户端。列表按行虚拟滚动，加载的记录数与页面中挂载的按钮数分别管理。

### 配置等待样式

两组参数都支持以下四种 `kind`。

| `kind` | 效果 |
| --- | --- |
| `icon-text` | 默认显示动画图标与提示文字，`shape` 可选加载器图标，`text` 可自定义文案 |
| `icon` | 只显示图标，读屏器仍可读到提示 |
| `text` | 只显示提示文字。省略 `text` 时按首次读取、翻页或追加显示对应文案 |
| `skeleton` | 按视频、漫画或小说的实际列数排列集数占位，`skeletonRows` 控制最多显示几行，尾批按剩余条数截短 |

分页读取新页时在集数区域显示等待样式。懒加载触底或点击「加载下一批」时在已加载条目下方显示，「加载前一批」时在列表上方显示。等待结束后展示数据或重试入口。本地数组和已命中的缓存可直接显示。

在工作台切换「加载形式」可分别调整两组参数。「预览加载样式」可以随时查看当前配置。工作台为新请求模拟 650 毫秒等待，复制出的组件随实际请求进度显示加载状态。

在「图标加文字」或「仅图标」模式下，「图标来源」支持预设加载器、图标库、字符和图片。分页和触底加载各自保存图标。图标库支持分类、搜索和粘贴组件代码；上传图片会内嵌到复制示例中，也支持动画 GIF。

业务代码可以直接向 `icon` 传 React 节点。省略时沿用 `shape` 预设。`iconSize` 默认 28 px，`iconColor` 控制预设图标、字符和继承文字颜色的图形。固定配色的图片保留原色。

```tsx
import { CommonIcon } from "./uiComponents/CommonIcon";
import type { EpisodeLoadingIndicator } from "./uiComponents/EpisodeDirectory";

const pageIndicator: EpisodeLoadingIndicator = {
  kind: "icon-text",
  icon: <CommonIcon name="star" size={32} />,
  iconSize: 32,
  iconColor: "#087991",
  text: "正在读取本页…",
};
const lazyIndicator: EpisodeLoadingIndicator = {
  kind: "icon",
  icon: "✦",
  iconSize: 24,
  text: "正在追加选集…",
};
```

将这两项传入 `<EpisodeDirectory source={source} pageIndicator={pageIndicator} lazyIndicator={lazyIndicator} />`。
