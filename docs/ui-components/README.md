# UI 组件流向图与后端接入指南

[营收分析 RevenueAnalytics](index.html#RevenueAnalytics) 在[调试页](../../src/pages/RevenueAnalyticsShowcase/RevenueAnalyticsShowcase.tsx)按部门和产品筛选，切换月度或季度、同比或环比，导出 Excel、PDF、PNG 和 CSV。见[数据口径与独立接入说明](../../src/uiComponents/RevenueAnalytics/README.md)。

[二维码](index.html#QRCode) 在[调试页](../../src/pages/QRCodeShowcase/QRCodeShowcase.tsx)提供七个场景。可分别复制基础码、APP 下载与引导、登录与交易会话、视频与个人名片。详见[接入说明](../../src/uiComponents/QRCode/README.md)。

[颜色库 ColorPalette](index.html#ColorPalette) 可在[颜色库调试页](../../src/pages/ColorPaletteShowcase/ColorPaletteShowcase.tsx)切换色板总览、色阶详情和组件内取色。[独立接入说明](../../src/uiComponents/ColorPalette/README.md)包含色值格式、剪贴板回退和图标预览插槽。

[二次确认弹窗 ConfirmDialog](index.html#ConfirmDialog) 提供 13 个场景、5 种确认条件，以及断网、拒绝和超时核对模拟。在[调试页](../../src/pages/ConfirmDialogShowcase/ConfirmDialogShowcase.tsx)双击文字或图标即可修改。见[独立接入、操作编号与重试规则](../../src/uiComponents/ConfirmDialog/README.md)。

**工作台方案收藏**　顶部「我的收藏」和各复制区的「收藏方案」保存调试参数与生成代码。接入新调试页时请查看[项目接入说明](../../src/components/WorkbenchPresets/README.md)和[通用方案列表](../../src/shared/presets/README.md)。复制业务组件时无需携带这两部分。下方的三个公开收藏组件服务于用户收藏作品，数据各自独立。

在[收藏与收藏夹调试页](../../src/pages/FavoritesShowcase/FavoritesShowcase.tsx)切换「作品详情 · 收藏到」和「我的收藏」。[收藏按钮 FavoriteButton](index.html#FavoriteButton)、[收藏夹选择器 FavoritePicker](index.html#FavoritePicker) 和[收藏夹 Favorites](index.html#Favorites) 可分别使用，也可以由页面共享同一份数据。参见[空收藏夹、私密备注、接口与迁移说明](../../src/uiComponents/Favorites/README.md)。

[个人信息卡 UserProfileCard](index.html#UserProfileCard) 支持本人编辑、字段隐私预览和点击头像查看名片。可在[个人信息卡调试页](../../src/pages/UserProfileCardShowcase/UserProfileCardShowcase.tsx)试用，也可在[评论区](index.html#CommentSection)通过 `renderIdentity` 组合。见[隐私裁剪与业务 API 接入](../../src/uiComponents/UserProfileCard/README.md)。

[倒计时按钮 CountdownButton](index.html#CountdownButton) 支持开屏、视频片头和激励广告。可在[调试页](../../src/pages/CountdownButtonShowcase/CountdownButtonShowcase.tsx)切换场景，按[接入说明](../../src/uiComponents/CountdownButton/README.md)配置服务端计时和回执验证。

查看[空数据模拟入口与预期表现](../../src/uiComponents/empty-states.md)，了解哪些参数可以直接复制，以及首次发布后如何从空状态切换到正常展示。

[发布评分 RatingPublisher](index.html#RatingPublisher) 支持加载、发布和核对结果。[评分摘要](index.html#Rating) 支持按分档模拟无人评分。异常恢复参数见[网络异常模拟与接入](../../src/shared/network/README.md)。

用浏览器打开 [index.html](index.html) 即可离线查阅。按组件名、参数名、文件名或目标效果搜索，例如 `onRowsChange`、`选集`、`mockSource.ts`、`半分`。选中组件后，先看流程分支，再看「常用改法」「Mock 位置与后端接入」「参数速查」。路径旁的「复制路径」可用于编辑器快速打开。单独复制 HTML 仍能看图，打开源码链接需保留目录结构。

**工作台入口**　每个调试页均可点击悬浮书本，在新标签页打开当前指南。多个组件共用路由时，可从标题下的「同页组件」切换。按钮能拖到内容区两侧的留白，避开可见的顶部导航和面包屑。目录占满屏幕时暂时隐藏，收起目录或向下滚动后恢复。点击 × 关闭，刷新工作台后恢复。业务组件参数区的内嵌说明仍可展开。

**覆盖范围**　按[公共导出](../../src/uiComponents/index.ts)和[演示目录](../../src/routes/showcaseCatalog.tsx)整理，覆盖 57 个组件调试页。63 个组件目录共收录 72 个公开 UI 组件、1268 条顶层参数记录，另列 `useBubbleMessage` 的 9 个选项。共用和继承的参数按组件计数。另保留[图片压缩](index.html#compressImage)和[工具函数测试](index.html#UtilityFunctionTest)两个工具页的说明，工作台仅在对应页面文件存在时注册入口。

**排查页面仍显示假数据时**，先看每张图的「当前数据从哪里来」。目录标签只标主要接入方式，同一个组件可以既有 HTTP 适配器又有 Mock。比如 [评论区](index.html#CommentSection/data) 省略 `source` 会回退到模拟数据，[登录表单](index.html#AuthForm/data) 关掉 `demoTools` 仍会使用原来的适配器，[配置式页面](index.html#LandingPage/data) 在编辑态始终读取 Mock。

## 六个阶段新增的业务组件

下面 22 个组件都已收录在离线指南中。点击组件名查看流程、参数与数据来源，点击「迁移说明」查看独立使用示例。各页的「模拟空数据」和网络故障设置用于演示。接入真实数据前请阅读[共享数据接入和异常处理](../../src/shared/records/README.md)。

切换账号或业务对象时请同步更新 `scopeKey`，并保持同一对象的 `load` 引用稳定。10 个通过共享面板保存的组件支持按原请求编号取回正式记录。可在 [动态表单](index.html#DynamicForm) 打开「模拟账号与回执」，按[模拟步骤](../../src/shared/network/README.md#动态表单与共享记录面板)检查切换、回执丢失和读取恢复。收藏夹的共享面板参数仅用于基础列表。

| 阶段 | 组件与说明 | 路由与调试源码 | 可模拟操作 |
| --- | --- | --- | --- |
| 1 | [文件上传 `FileUploader`](index.html#FileUploader) · [迁移说明](../../src/uiComponents/FileUploader/README.md) | [`/file-uploader`](../../src/pages/FileUploaderShowcase/FileUploaderShowcase.tsx) | 加载、上传 |
| 1 | [图片查看器 `ImageViewer`](index.html#ImageViewer) · [迁移说明](../../src/uiComponents/ImageViewer/README.md) | [`/image-viewer`](../../src/pages/ImageViewerShowcase/ImageViewerShowcase.tsx) | 加载 |
| 1 | [文件预览 `FilePreview`](index.html#FilePreview) · [迁移说明](../../src/uiComponents/FilePreview/README.md) | [`/file-preview`](../../src/pages/FilePreviewShowcase/FilePreviewShowcase.tsx) | 加载 |
| 2 | [动态表单 `DynamicForm`](index.html#DynamicForm) · [迁移说明](../../src/uiComponents/DynamicForm/README.md) | [`/dynamic-form`](../../src/pages/DynamicFormShowcase/DynamicFormShowcase.tsx) | 切换账号、加载、保存、核对、重新获取结果 |
| 2 | [高级筛选器 `QueryBuilder`](index.html#QueryBuilder) · [迁移说明](../../src/uiComponents/QueryBuilder/README.md) | [`/query-builder`](../../src/pages/QueryBuilderShowcase/QueryBuilderShowcase.tsx) | 加载 |
| 2 | [树形选择器 `TreePicker`](index.html#TreePicker) · [迁移说明](../../src/uiComponents/TreePicker/README.md) | [`/tree-picker`](../../src/pages/TreePickerShowcase/TreePickerShowcase.tsx) | 加载 |
| 2 | [业务详情 `DetailView`](index.html#DetailView) · [迁移说明](../../src/uiComponents/DetailView/README.md) | [`/detail-view`](../../src/pages/DetailViewShowcase/DetailViewShowcase.tsx) | 加载 |
| 3 | [数据统计卡片 `StatisticCard`](index.html#StatisticCard) · [迁移说明](../../src/uiComponents/StatisticCard/README.md) | [`/statistic-card`](../../src/pages/StatisticCardShowcase/StatisticCardShowcase.tsx) | 加载 |
| 3 | [通用图表 `DataChart`](index.html#DataChart) · [迁移说明](../../src/uiComponents/DataChart/README.md) | [`/data-chart`](../../src/pages/DataChartShowcase/DataChartShowcase.tsx) | 加载 |
| 3 | [排名榜 `RankingList`](index.html#RankingList) · [迁移说明](../../src/uiComponents/RankingList/README.md) | [`/ranking-list`](../../src/pages/RankingListShowcase/RankingListShowcase.tsx) | 加载 |
| 4 | [消息通知中心 `NotificationCenter`](index.html#NotificationCenter) · [迁移说明](../../src/uiComponents/NotificationCenter/README.md) | [`/notification-center`](../../src/pages/NotificationCenterShowcase/NotificationCenterShowcase.tsx) | 加载、保存、核对 |
| 4 | [收藏夹 `Favorites`](index.html#Favorites) · [收藏按钮](index.html#FavoriteButton) · [选择器](index.html#FavoritePicker) · [迁移说明](../../src/uiComponents/Favorites/README.md) | [`/favorites`](../../src/pages/FavoritesShowcase/FavoritesShowcase.tsx) | 加载、保存、核对、撤销 |
| 4 | [互动操作栏 `InteractionBar`](index.html#InteractionBar) · [迁移说明](../../src/uiComponents/InteractionBar/README.md) | [`/interaction-bar`](../../src/pages/InteractionBarShowcase/InteractionBarShowcase.tsx) | 加载、保存、核对 |
| 4 | [内容发布器 `ContentPublisher`](index.html#ContentPublisher) · [迁移说明](../../src/uiComponents/ContentPublisher/README.md) | [`/content-publisher`](../../src/pages/ContentPublisherShowcase/ContentPublisherShowcase.tsx) | 加载、保存、核对 |
| 5 | [商品卡片 `ProductCard`](index.html#ProductCard) · [迁移说明](../../src/uiComponents/ProductCard/README.md) | [`/product-card`](../../src/pages/ProductCardShowcase/ProductCardShowcase.tsx) | 加载 |
| 5 | [商品规格选择器 `SkuSelector`](index.html#SkuSelector) · [迁移说明](../../src/uiComponents/SkuSelector/README.md) | [`/sku-selector`](../../src/pages/SkuSelectorShowcase/SkuSelectorShowcase.tsx) | 加载 |
| 5 | [购物车 `ShoppingCart`](index.html#ShoppingCart) · [迁移说明](../../src/uiComponents/ShoppingCart/README.md) | [`/shopping-cart`](../../src/pages/ShoppingCartShowcase/ShoppingCartShowcase.tsx) | 加载、保存、核对 |
| 5 | [订单卡片 `OrderCard`](index.html#OrderCard) · [迁移说明](../../src/uiComponents/OrderCard/README.md) | [`/order-card`](../../src/pages/OrderCardShowcase/OrderCardShowcase.tsx) | 加载、保存、核对 |
| 6 | [日历与日程 `ScheduleCalendar`](index.html#ScheduleCalendar) · [迁移说明](../../src/uiComponents/ScheduleCalendar/README.md) | [`/schedule-calendar`](../../src/pages/ScheduleCalendarShowcase/ScheduleCalendarShowcase.tsx) | 加载、保存、核对 |
| 6 | [拖拽看板 `KanbanBoard`](index.html#KanbanBoard) · [迁移说明](../../src/uiComponents/KanbanBoard/README.md) | [`/kanban-board`](../../src/pages/KanbanBoardShowcase/KanbanBoardShowcase.tsx) | 加载、保存、核对 |
| 6 | [审批流程 `ApprovalFlow`](index.html#ApprovalFlow) · [迁移说明](../../src/uiComponents/ApprovalFlow/README.md) | [`/approval-flow`](../../src/pages/ApprovalFlowShowcase/ApprovalFlowShowcase.tsx) | 加载、保存、核对 |
| 6 | [打印预览 `PrintPreview`](index.html#PrintPreview) · [迁移说明](../../src/uiComponents/PrintPreview/README.md) | [`/print-preview`](../../src/pages/PrintPreviewShowcase/PrintPreviewShowcase.tsx) | 加载 |


## 先选改动位置

| 目标 | 优先改哪里 | 怎样判断改对了 |
| --- | --- | --- |
| 修改单个页面的文案、布局、尺寸或颜色 | 调用页传入 Props。参数里的 JSX 片段要和该组件必填项一起使用 | 目标页面生效，其他使用同一组件的页面保持原样 |
| 打开选择、分页、展开等交互 | 调用页同步维护受控值和对应回调，例如 `page + onPageChange` | 交互后父状态和 UI 一起更新。只想设初值时用相应的 `default*` |
| 修改演示样例 | 在 `src/pages` 找到设置对象和复制代码生成处，再找对应的样例文件 | 切换演示控件后，实际预览和复制出的配置一致 |
| 换成后端数据 | 业务页传 `source`、`adapter`、`store`、`loadPage` 或回调，在 `src/api` 做协议转换 | 请求确实发出。写操作成功后重新读取仍能看到结果，失败时不显示已保存 |
| 修改所有使用方的默认行为 | 先查对应类型、组件实现和 `src/shared` 共享实现，再检查调用点 | 新旧配置、手机、平板、桌面均符合预期，其他组件不受意外影响 |

```mermaid
flowchart LR
  A["需要改什么"] --> B{"修改范围"}
  B -->|外观和交互| C["页面 Props 与回调"]
  B -->|示例内容| D["演示页配置或 Mock"]
  B -->|真实业务| E["数据源或事件适配器"]
  D --> C
  E --> F["请求与响应校验"]
  F --> G["Java / C# / Go / Node.js"]
  G --> H{"响应是否有效"}
  H -->|成功| I["更新状态或刷新查询"]
  H -->|失败| J["保留输入并提供重试"]
  I --> C
  J --> C
```

## 组件索引

第一列可从本地浏览器直达组件，最后一列链接到演示页源码。Git 托管平台若只显示 HTML 源文，请在检出目录打开图表。第三列也包含静态图标、预设和占位配置，这些一般无需替换成 API。

### 沟通与账号

| 组件流向图 | 从调用处改这些参数 | 示例、配置或数据入口 | 演示路由 |
| --- | --- | --- | --- |
| [个人信息卡 `UserProfileCard`](index.html#UserProfileCard) | `userId · source · trigger · variant` | [createProfileMock](../../src/uiComponents/UserProfileCard/mock.ts#L57) | [`/user-profile-card`](../../src/pages/UserProfileCardShowcase/UserProfileCardShowcase.tsx) |
| [内容标签系统 `ContentTagSystem`](index.html#ContentTagSystem) | `mode · source · workId · rule` | [createContentTagMock](../../src/uiComponents/ContentTagSystem/mock.ts#L107) · [接入与权限](../../src/uiComponents/ContentTagSystem/README.md) | [`/content-tag-system`](../../src/pages/ContentTagSystemShowcase/ContentTagSystemShowcase.tsx) |
| [评论与回复 `CommentSection`](index.html#CommentSection) | `source · contentId · viewer · renderIdentity` | [createCommentMockSource](../../src/uiComponents/CommentSection/mockSource.ts#L149) | [`/comments`](../../src/pages/CommentSectionShowcase/CommentSectionShowcase.tsx) |
| [私聊与群聊 `PeerChat`](index.html#PeerChat) | `source · mode` | [mockRooms](../../src/uiComponents/PeerChat/index.tsx#L81) | [`/chat`](../../src/pages/ChatShowcase/ChatShowcase.tsx) |
| [客服会话 `SupportChat`](index.html#SupportChat) | `source · order · mode` | [createMock](../../src/uiComponents/SupportChat/index.tsx#L36) | [`/chat`](../../src/pages/ChatShowcase/ChatShowcase.tsx) |
| [AI 对话 `AIChat`](index.html#AIChat) | `source · replyStyle` | [mock](../../src/uiComponents/AIChat/index.tsx#L28) | [`/chat`](../../src/pages/ChatShowcase/ChatShowcase.tsx) |
| [登录与注册 `AuthForm`](index.html#AuthForm) | `adapter · config` | [createDemoAuthAdapter](../../src/uiComponents/AuthForm/adapter.ts#L54) | [`/auth`](../../src/pages/AuthFormShowcase/AuthFormShowcase.tsx) |
| [成员头像 `MemberAvatar`](index.html#MemberAvatar) | `src · onSubmit · review` | [onSubmit](../../src/pages/AvatarShowcase/AvatarExample.tsx#L87) | [`/avatar`](../../src/pages/AvatarShowcase/AvatarShowcase.tsx) |
| [头像组 `MemberAvatarGroup`](index.html#MemberAvatarGroup) | `members · maxVisible` | [peers](../../src/pages/AvatarShowcase/AvatarExample.tsx#L41) | [`/avatar`](../../src/pages/AvatarShowcase/AvatarShowcase.tsx) |

### 数据与媒体

| 组件流向图 | 从调用处改这些参数 | 示例、配置或数据入口 | 演示路由 |
| --- | --- | --- | --- |
| [业务表格 `BusinessTable`](index.html#BusinessTable) | `fields · source · query` | [shopRows](../../src/pages/BusinessTableShowcase/scenes.ts#L5) | [`/business-table`](../../src/pages/BusinessTableShowcase/BusinessTableShowcase.tsx) |
| [可编辑工作表 `WorksheetTable`](index.html#WorksheetTable) | `source · sheetEditing` | [BusinessTableShowcase.tsx L250](../../src/pages/BusinessTableShowcase/BusinessTableShowcase.tsx#L250) | [`/business-table`](../../src/pages/BusinessTableShowcase/BusinessTableShowcase.tsx) |
| [页码分页 `Pagination`](index.html#Pagination) | `page · pageSize · total` | [samples](../../src/pages/PaginationShowcase/DocumentPreview.tsx#L14) | [`/pagination`](../../src/pages/PaginationShowcase/PaginationShowcase.tsx) |
| [懒加载分页 `LazyPagination`](index.html#LazyPagination) | `queryKey · loadPage` | [loadDocuments](../../src/pages/PaginationShowcase/DocumentPreview.tsx#L49) | [`/pagination`](../../src/pages/PaginationShowcase/PaginationShowcase.tsx) |
| [浏览历史 `BrowsingHistory`](index.html#BrowsingHistory) | `store · useRecordPageVisit` | [sampleHistory](../../src/pages/BrowsingHistoryShowcase/samples.ts#L25) | [`/browsing-history`](../../src/pages/BrowsingHistoryShowcase/BrowsingHistoryShowcase.tsx) |
| [选集与章节 `EpisodeDirectory`](index.html#EpisodeDirectory) | `items 或 source · bandSize · showBandTabs` | [createEpisodeSource](../../src/pages/EpisodeDirectoryShowcase/demoSource.ts#L15) | [`/episodes`](../../src/pages/EpisodeDirectoryShowcase/EpisodeDirectoryShowcase.tsx) |
| [视频播放器 `VideoPlayer`](index.html#VideoPlayer) | `source · allowDownload · availability · feedback · onSend` | [样片](../../src/pages/VideoPlayerShowcase/demoEpisodes.ts#L17)、[播放状态模拟](../../src/pages/VideoPlayerShowcase/FeedbackPreview.tsx) | [`/video-player`](../../src/pages/VideoPlayerShowcase/VideoPlayerShowcase.tsx) |
| [图片轮播 `MediaCarousel`](index.html#MediaCarousel) | `items · autoPlay` | [sampleItems](../../src/pages/CarouselShowcase/config.ts#L17) | [`/carousel`](../../src/pages/CarouselShowcase/CarouselShowcase.tsx) |

### 布局与导航

| 组件流向图 | 从调用处改这些参数 | 示例、配置或数据入口 | 演示路由 |
| --- | --- | --- | --- |
| [响应式布局 `ResponsiveLayout`](index.html#ResponsiveLayout) | `variant · sider · children` | [BasicLayout](../../src/pages/LayoutShowcase/LayoutShowcase.tsx#L36) | [`/layout`](../../src/pages/LayoutShowcase/LayoutShowcase.tsx) |
| [配置式页面 `LandingPage`](index.html#LandingPage) | `config.sources · loadData · slots` | [DataSources.tsx L25](../../src/pages/LayoutShowcase/DataSources.tsx#L25) | [`/layout`](../../src/pages/LayoutShowcase/LayoutShowcase.tsx) |
| [多级侧边栏 `ResponsiveSidebar`](index.html#ResponsiveSidebar) | `items · selectedKey · onSelect` | [sidebarItems](../../src/mocks/sidebar.ts#L3) | [`/sidebar`](../../src/pages/SidebarShowcase/SidebarShowcase.tsx) |
| [多标签栏 `ResponsiveTabs`](index.html#ResponsiveTabs) | `items · activeKey · onChange` | [mockTabs](../../src/mocks/tabs.ts#L2) | [`/`](../../src/pages/TabsShowcase/TabsShowcase.tsx) |
| [步骤条 `StepFlow`](index.html#StepFlow) | `items · current · onChange` | [initialSteps](../../src/pages/StepFlowShowcase/StepFlowShowcase.tsx#L11) | [`/steps`](../../src/pages/StepFlowShowcase/StepFlowShowcase.tsx) |
| [滚动区域 `ScrollArea`](index.html#ScrollArea) | `children · height · axis` | [titles](../../src/pages/ScrollAreaShowcase/ScrollPreview.tsx#L6) | [`/scrollbar`](../../src/pages/ScrollAreaShowcase/ScrollAreaShowcase.tsx) |
| [悬浮按钮 `FloatingActionButton`](index.html#FloatingActionButton) | `mode · scope · onClick · onClose · tooltip` | [工作台帮助入口](../../src/test/WorkbenchGuide.tsx) | [`/floating-button`](../../src/pages/FloatingButtonShowcase/FloatingButtonShowcase.tsx) |
| [悬浮图标 `FloatingIcon`](index.html#FloatingIcon) | `name · variant` | [icons](../../src/shared/floatingIcons/FloatingIcon.tsx#L8) | [`/floating-button`](../../src/pages/FloatingButtonShowcase/FloatingButtonShowcase.tsx) |

### 输入与选择

| 组件流向图 | 从调用处改这些参数 | 示例、配置或数据入口 | 演示路由 |
| --- | --- | --- | --- |
| [搜索与联想 `SearchInput`](index.html#SearchInput) | `onChange · onSearch · suggestions` | [searchRecords](../../src/mocks/search.ts#L12) | [`/search`](../../src/pages/SearchShowcase/SearchShowcase.tsx) |
| [下拉选择 `DropdownSelect`](index.html#DropdownSelect) | `options · value · onChange` | [priorities](../../src/pages/DropdownShowcase/DropdownShowcase.tsx#L7) | [`/dropdown`](../../src/pages/DropdownShowcase/DropdownShowcase.tsx) |
| [评分与摘要 `Rating`](index.html#Rating) | `value · onChange 或 summary` | [initialSummary](../../src/pages/RatingShowcase/RatingShowcase.tsx#L63) | [`/rating`](../../src/pages/RatingShowcase/RatingShowcase.tsx) |
| [发布评分 `RatingPublisher`](index.html#RatingPublisher) | `source · mockEmpty · mockStarCounts` | [createRatingMock](../../src/uiComponents/Rating/source.ts#L50) | [`/rating`](../../src/pages/RatingShowcase/RatingShowcase.tsx) |

### 主题与图形

| 组件流向图 | 从调用处改这些参数 | 示例、配置或数据入口 | 演示路由 |
| --- | --- | --- | --- |
| [主题上下文 `ThemeProvider`](index.html#ThemeProvider) | `settings · getServerTime` | [useThemeClock.ts L81](../../src/uiComponents/Theme/useThemeClock.ts#L81) | [`/theme`](../../src/pages/ThemeShowcase/ThemeShowcase.tsx) |
| [明暗切换开关 `ThemeToggle`](index.html#ThemeToggle) | `mode · onChange` | [defaultThemeSettings](../../src/uiComponents/Theme/themeSettings.ts#L5) | [`/theme`](../../src/pages/ThemeShowcase/ThemeShowcase.tsx) |
| [公共图标 `CommonIcon`](index.html#CommonIcon) · [按组件查找与迁移](../../src/uiComponents/CommonIcon/README.md) | `name · size · selected` | [commonIconCatalog](../../src/shared/icons/commonIconCatalog.ts) | [`/icons`](../../src/pages/IconLibrary/IconLibrary.tsx) |
| [颜色库 `ColorPalette`](index.html#ColorPalette) · [取色与应用](../../src/uiComponents/ColorPalette/README.md) | `view · value · format · onApply` | [Open Color 色板](../../src/uiComponents/ColorPalette/openColor.ts) | [`/colors`](../../src/pages/ColorPaletteShowcase/ColorPaletteShowcase.tsx) |
| [营收分析 `RevenueAnalytics`](index.html#RevenueAnalytics) | `records · source · defaultView · formats · beforeExport` | [月度数据与故障模拟](../../src/uiComponents/RevenueAnalytics/demo.ts) | [`/revenue-analytics`](../../src/pages/RevenueAnalyticsShowcase/RevenueAnalyticsShowcase.tsx) |
| [文本翻译 `TextTranslator`](index.html#TextTranslator) | `variant · source · from · to` | [翻译来源](../../src/uiComponents/TextTranslator/source.ts) | [`/text-translator`](../../src/pages/TextTranslatorShowcase/TextTranslatorShowcase.tsx) |
| [语言切换 `LanguageSwitcher`](index.html#LanguageSwitcher) | `mode · hints · priority · onResolved` | [自动判断](../../src/shared/language/locales.ts) | [`/language-switcher`](../../src/pages/LanguageSwitcherShowcase/LanguageSwitcherShowcase.tsx) |
| [二维码 `QRCode`](index.html#QRCode) | `value · status · states` | [默认状态](../../src/uiComponents/QRCode/model.ts) | [`/qr-code`](../../src/pages/QRCodeShowcase/QRCodeShowcase.tsx) |
| [APP 下载 `QRDownload`](index.html#QRDownload) | `config · view · platform` | [分流与下载](../../src/uiComponents/QRCode/download.ts) | [`/qr-code`](../../src/pages/QRCodeShowcase/QRCodeShowcase.tsx) |
| [登录、验票、支付 `QRSession`](index.html#QRSession) | `source · onChange` | [createQRDemo](../../src/uiComponents/QRCode/mock.ts) | [`/qr-code`](../../src/pages/QRCodeShowcase/QRCodeShowcase.tsx) |
| [视频与名片 `QRShare`](index.html#QRShare) | `config · onProgressChange` | [分享链接](../../src/uiComponents/QRCode/QRShare.tsx) | [`/qr-code`](../../src/pages/QRCodeShowcase/QRCodeShowcase.tsx) |
| [水印 `Watermark`](index.html#Watermark) | `content · image · opacity` | [defaultText](../../src/uiComponents/Watermark/Watermark.tsx#L29) | [`/watermark`](../../src/pages/WatermarkShowcase/WatermarkShowcase.tsx) |

### 加载与反馈

| 组件流向图 | 从调用处改这些参数 | 示例、配置或数据入口 | 演示路由 |
| --- | --- | --- | --- |
| [倒计时按钮 `CountdownButton`](index.html#CountdownButton) | `mode · taskId · source · seconds` | [createCountdownMock](../../src/uiComponents/CountdownButton/mock.ts#L15) | [`/countdown-button`](../../src/pages/CountdownButtonShowcase/CountdownButtonShowcase.tsx) |
| [加载器与遮罩 `CartoonLoader`](index.html#CartoonLoader) | `loading · status` | [mockLoadContent](../../src/mocks/loader.ts#L4) | [`/loader`](../../src/pages/LoaderShowcase/LoaderShowcase.tsx) |
| [异步加载按钮 `CartoonLoadingButton`](index.html#CartoonLoadingButton) | `onAction · loading` | [mockLoadContent](../../src/mocks/loader.ts#L4) | [`/loader`](../../src/pages/LoaderShowcase/LoaderShowcase.tsx) |
| [骨架屏 `ResponsiveSkeleton`](index.html#ResponsiveSkeleton) | `loading · variant · layout` | [initialLayout](../../src/pages/SkeletonShowcase/SkeletonShowcase.tsx#L26) | [`/skeleton`](../../src/pages/SkeletonShowcase/SkeletonShowcase.tsx) |
| [任务进度 `ProgressBar`](index.html#ProgressBar) | `mode · value · total` | [Simulation](../../src/uiComponents/ProgressBar/ProgressBar.tsx#L54) | [`/progress`](../../src/pages/ProgressShowcase/ProgressShowcase.tsx) |
| [气泡消息 `BubbleMessage`](index.html#BubbleMessage) | `kind · text · useBubbleMessage` | [initialSettings](../../src/pages/BubbleMessageShowcase/config.tsx#L43) | [`/bubble-message`](../../src/pages/BubbleMessageShowcase/BubbleMessageShowcase.tsx) |
| [二次确认弹窗 `ConfirmDialog`](index.html#ConfirmDialog) | `open · gate · onConfirm · onCheck` | [createMock](../../src/pages/ConfirmDialogShowcase/mock.ts#L13) · [接入说明](../../src/uiComponents/ConfirmDialog/README.md) | [`/confirm-dialog`](../../src/pages/ConfirmDialogShowcase/ConfirmDialogShowcase.tsx) |
| [HTTP 状态页 `HttpStatusPage`](index.html#HttpStatusPage) | `code · onAction` | [StatusExample](../../src/pages/HttpStatusShowcase/StatusExample.tsx#L10) | [`/http-status`](../../src/pages/HttpStatusShowcase/HttpStatusShowcase.tsx) |

## 哪些接口已经有前端实现

「已有 HTTP」表示能找到前端请求代码。后端地址、路由部署和真实数据仍需由项目提供。当前 [Vite 配置](../../vite.config.ts) 只为视频转写声明了开发代理，其他 `/api` 路径需由业务环境提供。修改 `VITE_API_BASE_URL` 不会自动替换组件内置 Mock。

| 功能与现有实现 | 如何切换 | 请求与响应要点 |
| --- | --- | --- |
| [评论](../../src/api/comments.ts) | 注入 `createHttpCommentSource()`，传真实 `contentId`、`authorId`、`viewer` | 走共享 Axios。默认在 `/api/comments` 下 POST。登录后还会请求 `activity`。响应经过 [Zod 校验](../../src/types/commentApi.ts) |
| [登录注册](../../src/uiComponents/AuthForm/httpAdapter.ts) | 用 `createHttpAuthAdapter({baseUrl:'/api/auth'})` 替换 `createDemoAuthAdapter()`，生产页关闭 `demoTools` | 此工厂使用 fetch，自带 `baseUrl` 和可选 `paths`。默认 POST `challenges`、`challenges/verify`、`codes`、`login`、`register`、`password/reset`。挑战回 `204` 或 `{challenge}`，验证回 `{ticket}`，发码回 `{resendAt}` 毫秒时间戳 |
| [主题校时](../../src/api/themeTime.ts) | `policy='server'`，填写 `schedule.serverUrl` 和时区，并注入 `getThemeServerTime` | GET 以当前站点为基址，附带 `_themeTime`。返回 `{"utcTime":"2026-12-18T03:00:00Z"}`。空地址使用设备时间模拟 |
| [视频转写](../../src/uiComponents/VideoPlayer/transcribeCaptions.ts) | `captionTranslationMode="speech"` 和 `transcriptionMode="http"`，设置 `transcriptionEndpoint` | 示例路径 `/api/video/transcribe` 按文档基址解析，POST `{videoId,source}`，返回 `{lang,vtt}`。VTT 需以 WEBVTT 开头且含时间轴。示例服务另有 [媒体映射](../../services/video-transcription/media.json) |
| [表格授权](../../src/shared/businessTable/governanceHttp.ts) | `governance.adapter` 传 `createGovernanceAdapter('/api/tables')` | 默认 fetch。GET 与 POST `/api/tables/{tableId}/governance` 均回 [GovernanceSnapshot](../../src/shared/businessTable/governance.ts)。行查询与保存仍需 `TableSource`，详见 [授权规则](../../src/shared/businessTable/GOVERNANCE.md) |

### 示例一　评论区从演示数据切到 HTTP

在业务页面中保持 `source` 实例稳定。以位于 `src/pages` 下的 TSX 文件为例，按实际目录调整相对路径。页面应从会话和作品详情中传入真实身份。游客显式传 `null`。服务端根据已认证会话判断权限与归属。

```tsx
import { createHttpCommentSource } from "../api/comments";
import { CommentSection, type CommentUser } from "../uiComponents";

const source = createHttpCommentSource();

type Props = { contentId: string; authorId: string; viewer: CommentUser | null };

export function ArticleComments({ contentId, authorId, viewer }: Props) {
  return (
    <CommentSection
      source={source}
      contentId={contentId}
      authorId={authorId}
      viewer={viewer}
      pageSize={20}
      replyPreview={2}
    />
  );
}
```

第一批默认按热度排序，可用下面的请求核对。选「最新」后把 `sort` 改为 `latest`。域名和鉴权由部署环境提供。没有评论时，`items` 为空数组且 `next` 为 `null`，不要用 `0` 表示结束。

```http
POST /api/comments/list HTTP/1.1
Content-Type: application/json

{"contentId":"article-42","filter":{"search":"","authorOnly":false,"sort":"hot"},"offset":0,"limit":20,"preview":2}
```

```json
{"items":[],"total":0,"next":null}
```

| 路径后缀 | 除 contentId 外的请求字段 | 预期结果 |
| --- | --- | --- |
| `list` | `filter, offset, limit, preview` | `{items: CommentThread[], total, next}` |
| `replies` | `parentId, filter, offset, limit` | `{items: CommentItem[], next}` |
| `locate` | `id, preview` | `CommentThread`、`null` 或 204 |
| `activity` | 无 | `{muted, notifications, reports, nextPostAt:{main,reply}}` |
| `act` | `command`，发布命令包含 `submissionId` | 204 或 `{id}`。同一次发布重试保留提交标识 |
| `upload` | multipart 表单，字段 `file` 和 `contentId` | `{url,name}` |

评论 ID 用字符串，时间用毫秒。返回非空 `next` 时必须有条目且游标严格增大。如果服务端统一返回 `{code,data}`，在适配器内按约定解包后再校验。直接返回包装层会使现有解析失败。

## 哪些功能需要自己对接数据源

新请求优先放到 `src/api`，复用 [共享 Axios](../../src/services/axios.ts)。请求与响应类型放在 `src/types`。`axiosGet` 和 `axiosPost` 已返回 `response.data`，需要检查 204 或读取响应头时使用 `axiosInstance`。传输或格式错误应让 Promise 拒绝，取消信号传给请求配置。保留示例页供预览，业务页面用自己的数据源。

| 场景 | 应实现的约定 | 常见遗漏 |
| --- | --- | --- |
| [业务表、工作表](../../src/shared/businessTable/types.ts#L232) | `source.load(query,signal,summary)` 回 `{rows,total}`，行格式为 `{id,version?,values}`。`save(change,context)` 保存后完成，批处理可回 `{succeeded,failed}` | 数据字段名对应 `fields[].key`。跨页合计按筛选的全部结果计算。工作表需校验 `versions`、`worksheetFields`。授权、附件、回收站、导出分别接对应能力 |
| [三类聊天](../../src/shared/chat/types.ts#L67) | `load` 返回房间，`send(request,emit,signal)` 发送消息。`subscribe` 接收推送并返回退订函数。`action` 处理撤回、转人工等 | 省略 source 仍是 Mock。同一轮流式回复始终用一个 `replyId`，每次传累计全文。客服订单另传 `order`。附件要上传并持久化远端地址 |
| [业务组件的列表和操作](../../src/shared/records/README.md) | `scopeKey` 隔离账号与对象，`load(signal)` 返回数组，编辑型组件另接 `save(next, operation)` 和 `check(operation)`。上传使用 `upload` | 结果不明时复用 `requestId` 核对，推荐返回 `{ requestId, rows }`。处理中返回 `"pending"`，明确未执行才返回 `false` 或 `"missing"` |
| [发布评分](index.html#RatingPublisher/data) | 实现 `load` 和 `publish`，返回个人分值、十分制均分、总人数及可选的五分制分布 | 个人分值为 0 表示未评分，同一用户改分不增加人数。核对时使用 `lastRequestId` |
| [倒计时按钮](index.html#CountdownButton/data) | 远端模式需要 `open`、`claim` 和 `check`。服务端维护任务截止时间和会话 | 不以客户端倒计时或回调作为授权依据，激励场景还需服务端核验平台回执 |
| [浏览历史](../../src/uiComponents/BrowsingHistory/types.ts) | 列表和 `useRecordPageVisit` 使用相同的账号级 `store`，实现 `record/list/remove/clear/getRecording/setRecording` | 默认 guest 存在 IndexedDB。关闭记录时写入端也要检查开关。演示初始记录与真实浏览记录分属不同存储范围 |
| [选集](../../src/uiComponents/EpisodeDirectory/types.ts) | `source={{key,total,loadRange}}`。按 `order` 排序再从 0 起取 `offset,limit`，直接返回数组 | 不同时传 `items`。返回数量要等于本批 limit。换作品、季或数据版本要换 key。选择回调仍给出正序的一基集号 |
| [配置式页面](../../src/uiComponents/ResponsiveLayout/usePageData.ts) | `config.sources` 中设置 `mode:'api'`，提供 `loadData(endpoint,signal)`。按 [binding.path 和区块类型](../../src/uiComponents/ResponsiveLayout/bindings.ts) 校验并绑定 | 编辑态只读 Mock。布局插槽中的 [DemoAuthForm、DemoHistory、聊天与评论](../../src/pages/LayoutShowcase/landingCode.ts) 需分别替换。没有 `onSubmit` 也可能显示完成，购买与自定义事件也有模拟分支 |
| 头像、评分、搜索、菜单等 | 页面把响应转成 `src`、`members`、`value`、`suggestions` 或 `items`。上传和评分在回调里保存 | 图片预览不等于保存。修改受控值必须写回。远程筛选后的建议用 `filterSuggestions={false}` |
| 播放器下载 | [按清晰度下载](../../src/uiComponents/VideoPlayer/README.md#按清晰度下载)，全局 `allowDownload` 和每集 `authorAllowsDownload` 共同控制下载权限 | 文件默认使用 `source.variants`，`source.downloads` 可指定单独的下载档位。未开放或无文件时显示锁徽记。HLS 需提供完整文件。大文件推荐同源接口，跨域需配置 CORS，权限由服务端校验 |
| 播放器加载与异常 | [按集传片源状态、替换图标与文字](../../src/uiComponents/VideoPlayer/README.md#加载重试和片源状态) | `availability` 由业务端明确指定。传 `feedback` 自定义提示，`onContactAuthor` 和 `onContactSupport` 接入业务服务，示例仅预览草稿 |
| 播放器互动 | 弹幕传 `comments`、`onSend`、`onDanmakuAction`，屏蔽词传 `blockedWordsApi`，竖屏互动传 `portraitSocial` | 只切换转写接口仍会使用本地屏蔽词。样例的弹幕、竖屏点赞数、评论和字幕来自 [VideoPlaylist](../../src/pages/VideoPlayerShowcase/VideoPlaylist.tsx) |

### 示例二　Java、C#、Go、Node.js 共用懒加载接口

以下 `GET /api/documents` 是建议约定，仓库只提供了 [loadDocuments 本地示例](../../src/pages/PaginationShowcase/DocumentPreview.tsx#L49)。无论后端选哪种语言，前端只需一个适配函数。约定按稳定顺序返回记录，首批 `offset=0`。以查询到两条数据、每批一条为例。

| 请求 | 响应体 |
| --- | --- |
| `GET /api/documents?offset=0&limit=1` | `{"items":[{"id":"101","title":"入库单"}],"nextOffset":1}` |
| `GET /api/documents?offset=1&limit=1` | `{"items":[{"id":"102","title":"出库单"}],"nextOffset":null}` |

| 后端 | 文档 id | nextOffset | 序列化核对 |
| --- | --- | --- | --- |
| Java | `String` | `Long` | 允许末批输出 null，字段名保持 nextOffset |
| C# | `string` | `long?` | 对外 JSON 使用 camelCase，保留 null |
| Go | `string` | `*int64` | JSON 标签使用 `nextOffset`，不要省略 nil 字段。空列表输出 [] |
| Node.js | `string` | `number 或 null` | 末批显式给 null，避免 undefined 丢字段。偏移限制为安全整数 |

以下为 `src/api/documents.ts` 的示例。用项目已有的 Zod 验证响应，保留默认 Axios 基址 `/api`。

```ts
import { z } from "zod";
import { axiosGet } from "../services/axios";

const documentPage = z.object({
  items: z.array(z.object({ id: z.string().min(1), title: z.string() })),
  nextOffset: z.number().int().nonnegative().nullable(),
});

export async function loadDocuments(offset: number, limit: number, signal: AbortSignal) {
  const raw = await axiosGet<unknown>("documents", { offset, limit }, { signal });
  const page = documentPage.parse(raw);
  if (page.nextOffset !== null && (page.nextOffset <= offset || page.items.length === 0)) {
    throw new Error("文档接口返回了无效的下一批位置");
  }
  return page;
}
```

在 `src/pages` 下的业务页面接入。这里用每批一条方便对照以上请求。实际使用可增大 `batchSize`，增加筛选时将条件同时传入请求和 `queryKey`。演示页的 `documentRow` 读取 `name` 和 `category`，而示例接口只返回 `title`。需同步改渲染函数，并去掉演示总数 `documents.length`。后端提供准确总数时再传 `total`。

```tsx
import { loadDocuments } from "../api/documents";
import { LazyPagination } from "../uiComponents";

export function DocumentList({ userId }: { userId: string }) {
  return (
    <LazyPagination
      queryKey={["documents", userId]}
      batchSize={1}
      trigger="manual"
      loadPage={loadDocuments}
      itemKey={doc => doc.id}
      renderItem={doc => doc.title}
    />
  );
}
```

按上面的两次响应，首屏应显示“入库单”和“加载更多”。点击后保留首条、追加“出库单”并显示“已全部加载”。第二批失败时应保留首条并允许重试。

## 修改后怎样检查

1. **核对参数组合**　看必填项和互斥项，检查 `value` 与 `onChange` 是否同步。普通页码从 1 开始，懒加载的 offset 和步骤下标从 0 开始。清空选项时保留合法的数字 0。
2. **核对读取**　查看网络请求的实际 URL、查询条件和返回体。用零条、一条、最后一批和快速切换筛选项确认空态、翻页和旧请求取消。
3. **核对写入**　分别检查成功、重复点击、服务端拒绝、版本冲突及断网。确认错误时草稿还在，重试不会重复提交，刷新后能读到已保存的数据。
4. **核对身份与权限**　让服务端执行权限判断。切换账号、作品或房间，确认缓存、订阅、旧回调与数据归属一致。检查导出和隐藏列是否遵循权限。
5. **核对展示**　在不同容器宽度检查布局、键盘焦点和触屏操作。对照演示面板、实际预览和可复制 JSX。改动共享逻辑时也检查其他调用者。

## 维护图表

本指南基于 2026-12-19 的工作区快照。`index.html` 内的 `catalog` 区块按组件存储数据，其他部分负责显示与检索。变更公共参数时，同步更新 `props` 中的名称、类型、说明、默认值、约束和声明位置。增加组件或改变数据来源时，同步调整 `flow`、`decision`、`refs`、`recipes` 与本页索引。行号可能随代码移动，优先用文件名与符号定位。

启动工作台后，可在已提供 Playwright 和 Chrome 的环境运行 `node tests/workbench-guide.mjs`，用 `STUDIO_URL` 指定工作台地址。脚本在电脑、平板、手机宽度逐页核对入口，在电脑宽度逐项打开指南并检查路由和参数表，另测触摸拖动、页头展开、滚动和关闭后刷新。
