# 分页

工作台入口为「导航与布局 → 分页」。两种模式分别设置条数，接受大于零的安全整数。演示页的「复制组件」包含当前配置、文档列表、翻页状态和示例数据源，复制到项目的 `src` 目录即可使用。

## 基础分页

从 `./uiComponents` 导入 `Pagination`，传入 `total`、`pageSize`、从 1 开始的 `page` 及 `onPageChange`。父组件按当前页切分本地列表或请求对应页的数据。改变每页条数时，演示页回到第 1 页。

单独迁移分页器时一并复制 [src/utils/getPageRange](../../utils/getPageRange/README.md)。父组件可以用同一函数计算接口偏移量或本地切片范围。

| 参数 | 可选值或用途 |
| --- | --- |
| navigation | `icon` 左右箭头、`text` 文字、`both` 图文 |
| previousLabel、nextLabel | 自定义翻页文案，默认「上一条」「下一条」 |
| shape | `rounded` 圆角、`square` 方形、`circle` 圆形（文字按钮为胶囊形） |
| backgroundColor、textColor | 页码和翻页按钮的背景色、文字或图标色。省略时跟随主题。 |

## 懒加载

`LazyPagination` 使用 TanStack Query。提供 `QueryClientProvider` 时会复用项目的查询客户端，独立使用时组件会创建自己的客户端。传入 `batchSize`、`queryKey`、`loadPage`、`itemKey` 和 `renderItem`。可选的 `total` 用于展示总量，`maxHeight` 控制列表滚动区域的高度。

- `trigger="auto"` 在底部进入可视区域时追加，首批未填满时继续加载。设为 `manual` 则显示「加载更多」。
- `loadPage(offset, limit, signal)` 返回包含 `items` 和 `nextOffset` 的 Promise。首批从 0 开始，后续使用接口返回的偏移量，结束时返回 `nextOffset: null`。将 signal 传给实际请求以支持取消。
- 将业务列表和筛选条件放进 `queryKey`。组件会额外把每批条数加入查询键。用 `itemKey` 返回稳定且唯一的记录标识。
- 追加失败会保留已有条目并显示重试按钮。示例使用 24 篇本地文档模拟接口。
