# 收藏与收藏夹

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

在工作台 `/favorites` 切换「作品详情 · 收藏到」「我的收藏」和「基础列表」。前两项共用一个账号的数据，后一项保留原来的单分组接口。一个页面可以只装[收藏按钮](../FavoriteButton/README.md)、[收藏夹选择器](../FavoritePicker/README.md)或管理列表。需要联动时在父级创建一次 `useFavoriteLibrary`，把返回值传给需要的组件。

## 多收藏夹最小示例

```tsx
import { useState } from "react";
import { createFavoriteMock, useFavoriteLibrary } from "./shared/favorites";
import { FavoriteButton } from "./uiComponents/FavoriteButton";
import { FavoritePicker } from "./uiComponents/FavoritePicker";
import { Favorites } from "./uiComponents/Favorites";

const work = { id: "video-42", name: "海岸来信", type: "视频", author: "南岸影像", count: 328 };

export default function Collection() {
  const [source] = useState(() => createFavoriteMock());
  const library = useFavoriteLibrary(source);
  const [open, setOpen] = useState(false);
  return <>
    <FavoriteButton library={library} work={work} expanded={open} onChoose={() => setOpen(true)} />
    {open && <FavoritePicker library={library} work={work} showWork onClose={() => setOpen(false)} />}
    <Favorites library={library} onOpen={item => console.log(item.id)} />
  </>;
}
```

只使用管理列表时保留 `source`、`library` 和 `<Favorites library={library} />` 即可。默认按最近收藏排序，每页 6 项。列表接收 `FavoriteLibraryProps`。

| 参数 | 效果 |
| --- | --- |
| `library` | 必填，包含数据、加载状态、提交、撤销、核对和重试方法。同一账号使用稳定的 source，切换账号时按账号设置父级 key 并更换数据源。 |
| `initialFolder` | 初始收藏夹 ID。无效或省略时显示全部。 |
| `batch`、`emptyText` | 默认开启批量管理。空库使用自定义提示。单夹为空、无失效项和搜索无匹配有各自提示。 |
| `onOpen(work)`、`onDiscover()` | 点击有效作品时导航，省略时打开管理面板。空库有 onDiscover 才展示推荐入口。 |
| `allowNotes`、`allowPublic`、`showCovers` | 默认均开启。分别控制备注编辑与搜索、创建或编辑时的公开选项、选择器中的收藏夹封面。关闭开关不会清空历史备注或更改已公开的夹。 |
| `theme`、`accent`、`radius`、`compact` | 跟随宿主色系 auto，或指定 light / dark。默认主题色 #2367e9，六位十六进制。面板圆角默认 16，范围 6 至 26 px。紧凑间距默认关闭。 |

### 数据与操作规则

- [FavoriteData](../../shared/favorites/model.ts) 包含非负版本号 `revision`、独立的 `folders` 和按最近收藏在前排列的 `entries`。空库使用 `emptyFavorites()`，始终保留私密的 `default`。示例最多 24 个夹，名称去空白后限 1 至 20 个字符，颜色为六位十六进制。
- 作品由全局唯一的 `work.id` 识别，另需 `name` 和 `type`。可补充 `author / cover / meta / count / unavailable`。count 表示除当前用户以外的收藏人数。失效原因写入 unavailable，仍能整理已有记录。每部作品只有一条记录，`folderIds` 至少一项，私密 `note` 最多 100 个字符。
- 加入保留已有归属。从单夹移动只替换当前归属，从全部或失效列表移动会先确认替换全部归属。移出或删除夹后无归属的作品转入默认夹。取消收藏会删除所有归属和备注。批量全选只选本页，切换筛选会清空选择。清理失效内容只作用于当前筛选结果。
- 「业务状态」可模拟暂无收藏、仅默认夹、首次使用、单夹为空、全部失效、游客及加载和提交故障。输入不存在的关键词可查看无匹配。切换场景或重新加载示例会还原 [samples.ts](../../pages/FavoritesShowcase/samples.ts) 中的初始数据。复制使用初始样例、封面和外观参数，排除调试故障、游客状态和用户临时输入。

### 接入 HTTP

[内存 Mock](../../shared/favorites/mock.ts) 只在当前实例中保留数据。使用真实服务时将 source 替换为业务适配器。以下接口路径是示例，返回值直接为 JSON。使用项目 [Axios 封装](../../services/axios.ts)，带信号以便取消请求。只配置 base URL 不会切走 Mock。

```ts
import { axiosGet, axiosPost } from "./services/axios";
import type { FavoriteSource, FavoriteData, FavoriteReceipt, FavoriteCommand } from "./shared/favorites";

export const source: FavoriteSource = {
  load: signal => axiosGet<FavoriteData>("/me/favorites", undefined, { signal }),
  save: (command, signal) =>
    axiosPost<FavoriteReceipt, FavoriteCommand>("/me/favorites/actions", command, { signal }),
  check: (requestId, signal) =>
    axiosGet<FavoriteReceipt | "pending" | "missing">(
      "/me/favorites/actions/" + encodeURIComponent(requestId), undefined, { signal }),
};
```

1. 服务端按登录账号校验所有权、可见性、作品有效性、名称和数量。按作品 ID 从可信记录读取展示信息和人数。公开查询必须过滤私密夹、下架作品与备注，禁止向访客下发完整个人快照。
2. 写入 `{ requestId, revision, action }`。同一账号按 requestId 幂等处理，先查回执再比较 revision。原子提交后返回 `{ requestId, data }`，data 是版本已递增的完整快照。新建夹需保留命令中的夹 ID。冲突返回 409，重新加载后再修改。
3. 默认超时 10 秒，可用 `useFavoriteLibrary(source, timeoutMs)` 调整。超时、连接中断或异常回执时先核对。已执行返回原回执，处理中返回 `"pending"`，确定未执行才返回 `"missing"`，之后沿用原请求编号重试。撤销发送 `{ type: "undo", previousRequestId }`，服务端只允许撤销该用户最近一次有效变更。

### 独立迁移

保留所需组件目录、`src/shared/favorites`、`src/shared/network/context.ts`、`src/shared/records`、`src/utils/{network,delay,clampFinite,clamp}`。按钮还需 `src/shared/icons/ratingMarks.ts`。依赖项目已有的 React、@ant-design/icons、es-toolkit 和 CSS Modules，沿用项目 TypeScript 的 allowImportingTsExtensions。采用上述 HTTP 示例时另保留 Axios 封装。无需 pages、路由、工作台或额外 Provider。弹层使用原生 dialog，布局使用容器查询和 light-dark()，面向现代浏览器。

## 基础列表与旧接口

不传 `library` 时沿用 `FavoritesProps`、`items / load / save / check` 和[共享数据面板约定](../../shared/records/README.md)。单一 group 无法表达多夹归属、独立空夹或备注，升级时由业务层显式映射，不自动更改旧数据。

批量移动只处理当前筛选范围中勾选的条目，目标分组通过顶部输入框指定。

```tsx
import { Favorites } from "./uiComponents/Favorites";

export default function Example() {
  return (
    <Favorites
      items={[
        { id: "1", name: "产品设计指南", group: "文档" },
        { id: "2", name: "周末徒步路线", group: "生活" },
        { id: "3", name: "项目说明", group: "文档" },
      ]}
    />
  );
}
```

### 基础列表数据及参数

```ts
interface FavoritesItem {
  id: string;
  name: string;
  group: string;
}
```

- `batch` 启用批量操作，默认 `true`
- `groupName` 默认分组，默认 `默认收藏`
- `emptyText` 默认显示「还没有收藏任何内容，遇到喜欢的内容就收藏起来吧！」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
