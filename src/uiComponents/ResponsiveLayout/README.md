# 布局与页面搭建

在工作台打开「布局 → 页面搭建」，用顶部的页面类型下拉框切换 13 种模板。各类页面都可混用左侧组件库中的区块。选择「基础布局」可查看原有的 Header、Content、Sider 和 Footer 示例。

## 第三至第五阶段的页面模板

| 页面类型 | 可用功能 | 独立运行截图 |
| --- | --- | --- |
| 网站首页 | 导航、轮播、图文推荐和站内搜索 | [电脑](./previews/home-desktop.jpg) · [手机](./previews/home-mobile.jpg) |
| 视频详情 | 片源、选集、评分、评论和侧栏导览 | [电脑](./previews/video-desktop.jpg) · [手机](./previews/video-mobile.jpg) |
| 阅读页面 | 图文、小说、漫画、章节目录、阅读字号与纸张配色 | [电脑](./previews/reading-desktop.jpg) · [手机](./previews/reading-mobile.jpg) |
| 电商详情 | 商品图、规格、库存、数量、模拟下单和评价 | [电脑](./previews/product-desktop.jpg) · [手机](./previews/product-mobile.jpg) |
| 搜索结果 | 关键词、分类、排序、清空筛选和分页 | [电脑](./previews/results-desktop.jpg) · [手机](./previews/results-mobile.jpg) |
| 个人中心 | 头像、收藏、浏览历史和偏好设置 | [电脑](./previews/profile-desktop.jpg) · [手机](./previews/profile-mobile.jpg) |
| 表单页面 | 自定义字段、下拉选项、附件、校验、确认与提交 | [电脑](./previews/form-desktop.jpg) · [手机](./previews/form-mobile.jpg) |
| 登录注册 | 工作台、手机与邮箱三套风格及本地模拟验证 | [电脑](./previews/auth-desktop.jpg) · [手机](./previews/auth-mobile.jpg) |
| 聊天页面 | 好友、客服与 AI 会话，初始为客服模式 | [电脑](./previews/chat-desktop.jpg) · [手机](./previews/chat-mobile.jpg) |
| 文档页面 | 目录定位、示例代码复制和返回开头 | [电脑](./previews/docs-desktop.jpg) · [手机](./previews/docs-mobile.jpg) |

点击「预览」体验交互。视频在点击播放后才请求片源，内置链接是第三方公开样片。上线前应换成自己的媒体地址。选集和阅读目录可分别关闭，关闭后复制的 TSX 会省略目录组件。视频的文件地址使用普通 HTTP(S) 地址或以 `/` 开头的站内路径，HLS 地址以 `.m3u8` 标识。

商品购买仅显示模拟订单。收藏和偏好设置在当前会话中生效。浏览历史示例使用独立的 IndexedDB 存储空间。聊天、评论及登录注册默认使用模拟数据。生产应用应给相应插槽提供真实业务适配器，例如用接入鉴权服务的 `AuthForm` 替换 `slots.auth` 中的 `DemoAuthForm`。表单在本地演示时不会发送附件。

## 第六阶段的模板、数据与动作

1. **导出模板** 会保存当前页的 JSON 配置、组件编号、锁定和隐藏状态、数据源以及事件。文件不含撤销历史、表单输入或其他页面。格式为 `layout-studio` 版本 1，最大 2 MB。请使用虚构的示例资料，勿在地址或 JSON 中写入凭据。
2. **导入模板** 会校验版本和结构，在确认后创建独立副本。每个图层都会获得新编号，同时重建页内链接。导入后先检查地址再预览。**复制组件** 则生成可运行的 TSX，只包含可见图层和用到的数据源。
3. **数据源** 可从选中组件的示例生成 Mock JSON。保存后在右侧「数据绑定」选择来源。路径留空时读取整体，`data.items` 读取嵌套字段，`data.0.title` 读取首项标题。多个区块可共享一个源。编辑态使用 Mock，预览和复制页才按 API 模式读取。每个来源独立加载。预览和运行时若请求失败或字段不匹配，只在相关区块显示提示和重试入口，以免误用示例数据。编辑时保留原值。
4. **事件绑定** 支持逐个设置导航项、轮播按钮、图文卡片及商品操作。可定位组件、跳转站内或 HTTP(S) 地址、打开文字弹窗、触发项目事件或关闭动作。默认事件通过 `onEvent` 接入命名动作。显式提供 `onAction` 会接管整个页面的动作分发。

### 绑定值示例

| 组件 | 绑定路径指向的数据 |
| --- | --- |
| 标题、正文、指标卡、指定文案 | 字符串或数字，例如 `"本周上新"` |
| 评分 | 0 到 5 的数字 |
| 图文组 | `[{"title":"林间","note":"随笔","image":"forest"}]` |
| 检索列表 | `[{"title":"海岛","note":"三章","category":"文章","image":"cape"}]` |
| 视频或阅读页 | `[{"title":"第一章","image":"lake","content":"正文"}]`，视频的 `content` 填片源 |
| 商品 | `{"price":128,"stock":26,"variants":["平装","签名版"]}` |
| 趋势图 | `[{"label":"周一","value":32}]` |
| 目标进度 | `{"value":32,"total":100}` |
| 业务表格 | `[{"id":"a1","values":{"quantity":32}}]`，键名应与表格字段一致 |

内置配图键为 `lake`、`cape`、`forest`、`alpine`。绑定只替换显示数据，不改变图层、事件或操作权限。

### 接入业务服务

API 模式使用 `services/axios.ts` 中的 Axios 实例。接口路径填写 `/catalog` 时，默认请求 `/api/catalog`，可通过 `VITE_API_BASE_URL` 改基础地址。宿主也可传入 `loadData(path, signal)` 自行转换响应。后端语言不限。表单通过 `onSubmit` 提交，只有成功后才执行绑定事件。以下示例假设复制出的 TSX 保存在 `Application.tsx`，示例提交标识为 `apply`。

```tsx
import Application from "./Application";
import { axiosPost } from "./services/axios";

export function Enrollment() {
  return <Application
    onSubmit={async (route, fields, _block, { signal, requestId }) => {
      if (route !== "apply") throw new Error("未配置此表单");
      const body = new FormData();
      for (const [key, value] of Object.entries(fields)) body.append(key, value);
      body.append("requestId", requestId);
      await axiosPost("/enrollments", body, { signal, timeout: 60000 });
    }}
    onEvent={(name, action) => {
      if (name === "openDetail") console.log(action.value, action.data);
    }}
  />;
}
```

在服务端校验登录身份、操作权限、字段、文件和商品价格。提交失败时抛出异常，页面会保留输入并允许重试。

## 后台管理与数据看板

| 页面类型 | 内置示例 | 预览时可用的功能 |
| --- | --- | --- |
| 后台管理 | 云川制造的生产工单 | 侧栏定位、搜索、筛选、分页、工单详情和增删改、产量柱状图、当班目标 |
| 数据看板 | 云川零售的销售分析 | 四项经营指标、销售折线图、目标进度、近期订单查询和分页。订单默认只读 |

以下截图来自脱离 `pages` 独立运行的复制示例。`previews` 目录仅用于文档，运行组件时可省略。

| 模板 | 电脑 · 1280 px | 手机 · 375 px |
| --- | --- | --- |
| 后台管理 | [电脑预览](./previews/admin-desktop.png) | [手机预览](./previews/admin-mobile.png) |
| 数据看板 | [电脑预览](./previews/dashboard-desktop.png) | [手机预览](./previews/dashboard-mobile.png) |

1. 点击页面名称旁的「＋」可从对应的业务模板创建一份新草稿，也可以选择空白起步。切换类型时保留各自的草稿和撤销记录。原有未标记类型的草稿按落地页读取。
2. 从「业务组件」拖入侧栏导航、指标卡、趋势图、目标进度或业务表格。选中侧栏导航后，在「编辑文案」切换菜单项，给每项指定页面内的跳转目标。隐藏目标时链接停用，恢复图层后重新生效。
3. 指标卡可改名称、数值、比较文字、方向和字号。趋势图可切换柱状图和折线图，编辑非负数值和横轴标签，增删数据点。目标进度可改完成量、目标、单位、粗细和颜色。
4. 选中业务表格可改每页条数、斑马纹、增删改开关、表格标题和列名。点击「编辑示例数据」，保存记录后点击「应用数据」，再复制组件。编辑区的示例数据会保存到本机草稿并进入 TSX，请使用虚构内容。

**数据范围**　预览中直接增删改的记录仅在当前预览有效，重新打开时恢复草稿。指标、图表和进度是独立的示例数据，修改表格不会自动重算。窄屏时图表与进度卡分行，宽表格可在表格内横向滚动。

## 在项目里使用

点击「复制组件」得到一份 TSX。将它放在与 `uiComponents` 同级的文件中，或根据实际目录调整导入路径。配置包含当前页面用到的区域，其他草稿和编辑工具不会进入页面。

- 保留 `ResponsiveLayout` 目录内的组件、CSS Modules 和 `landscapes` 图片。运行环境使用 React、Ant Design、`zod` 和 `@ant-design/icons`，打包器需支持 CSS Modules 和 WebP 导入。
- 新模板根据实际区块传入播放器、选集、评论、步骤条、历史、登录和聊天插槽。可只保留生成文件引用的控件及其依赖。跨项目迁移时注意相应组件使用的 `shared`、`utils`、`services` 以及静态资源。聊天模式切换后重新复制，只会引用所选模式。
- 复制结果通过 `slots` 按需传入 `MemberAvatar`、`SearchInput`、`Rating`、`BusinessTable` 和 `ProgressBar`。只使用布局模块时，可以移除对应的导入和插槽，改用内置的文字头像、搜索框、星级展示、只读表格和进度条。需要表格增删改时保留业务表格插槽。
- 跨项目迁移时保留所用控件的目录和依赖。业务表格依赖 `shared/businessTable`，并使用 `utils` 下的 `debounce`、`downloadBlob`、`formatCurrency`、`getPageRange`、`readStoredJson`、`prepareAttachmentForUpload`、`resolveHttpUrl`、`compressVideo` 和 `compressImage`。即使模板关闭了附件和 Excel 入口，构建工具仍会解析这些模块及其依赖。请保留相应的 `exceljs`、`mediabunny` 和 `browser-image-compression` 包。
- `LandingPage` 不需要 `pages`、工作台路由、草稿缓存或全局样式。项目主题变量可覆盖默认颜色。原有的 `ResponsiveLayout` 参数和用法保持不变。

## 编辑与预览

1. 拖动组件到页头、主体、侧栏或页脚，也可以先选区域再点组件。手机上选中已有组件后按住蓝色手柄移动。属性面板也可以移动、前移、后移或复制组件。
2. 双击文字，在原位置输入，按 Enter 保存，按 Esc 取消。属性面板可以编辑搜索占位文字、轮播各张文案和图文组的标题与简介。
3. 按 Del 或点击 × 删除。Ctrl / Cmd + Z 撤销，Ctrl / Cmd + Shift + Z 重做。帮助内的练习使用独立草稿。
4. 点击「预览」使用导航、搜索和轮播。左右侧栏位于页头和页脚之间，通高侧栏位于整页左侧。预览容器宽度小于 450 px 时侧栏折叠。编辑时保持展开方便拖放。

草稿保存在当前浏览器的 `layout-studio.v1`。撤销历史按页面保留最近 48 次修改，只在当前会话内有效。示例页受保护，可恢复最近删除的一页。上下布局隐藏侧栏，切回侧栏时保留配置。

## 容器、图层与尺寸

- 在「组件库」添加「容器」，再拖入标题、图片或其他容器。选中容器后，可设置独立背景、圆角、间距、对齐和横排、纵排或网格。点画布上方的路径可返回任一级容器。
- 切换到「图层」可折叠分组、拖动排序或跨层移动。容器边缘可用于同级插入。手机上也可用属性里的「移动到」以及前移、后移按钮。容器不能移入自身和子树。
- 眼睛按钮隐藏整层，草稿保留原内容。锁定会保护该层和全部子项，删除包含锁定项的容器前需要先解锁。复制容器会为所有子项分配新编号。
- 拖动右侧、底部或右下角方块，或在属性中输入宽度和最小高度。尺寸针对组件的布局区域，头像大小、文字大小仍可单独设置。窄屏会限制宽度，内容过多时会撑开高度。「恢复自适应尺寸」恢复宽度预设和默认高度。
- 默认开启「智能吸附」。调整尺寸时，靠近同级组件的尺寸、边缘或可用宽度的整行、半行、三分之一行时会吸附，距离为 6 px。按住 Alt 暂停吸附，Esc 取消本次拖动。每次拖动只记录一次撤销。

复制后的 TSX 只包含可见内容。锁定状态、辅助线、拖动手柄和图层树仅用于编辑。旧版配置仍可使用，新增的 `widthPx` 优先于 `width`，`minHeight` 是布局区域的最小高度，轮播图沿用 `height`。容器的 `container` 使用和根区域相同的 `LandingZone`。

```tsx
import type { LandingBlock } from "./uiComponents/ResponsiveLayout";

const intro: LandingBlock = {
  id: "intro", kind: "container", texts: [], width: "full", widthPx: 640, minHeight: 160, radius: 12,
  container: {
    flow: "stack", align: "start", padding: 20, gap: 12, columns: 2,
    background: { mode: "solid", color: "#edf6f5", end: "#ffffff", image: "lake", opacity: 100 },
    color: "#163c39",
    items: [
      { id: "title", kind: "heading", width: "full", texts: ["周末路线"] },
      { id: "desc", kind: "text", width: "full", texts: ["从山湖出发，沿着松林走到海边。"] },
    ],
  },
};
```

将 `intro` 加入 `config.content.items` 即可。所有区域和容器中的组件编号都需要在整页内唯一。

## 接入业务

复制结果中的 `config` 是可序列化的 `LandingPageConfig`。整页和各区域的 `background` 支持默认、纯色、渐变和图片。图片可使用 `lake`、`cape`、`alpine`、`forest` 四个内置名称，也可在业务配置中填入已审核的图片 URL。每个组件需要稳定且唯一的 `id`。

页面搜索默认定位并查询第一张可见业务表格。没有表格时检索图文组的标题和简介。传入 `onAction` 后由宿主接管导航、搜索、个人主页和详情等事件，侧栏导航的事件类型为 `section`，其 `value` 是目标组件编号。

接入后端时，由业务页面取回数据并替换对应块的 `table.rows`、`chart.points`、`progress` 或指标卡 `texts`。表格的每行使用唯一的字符串 `id` 和按字段键组织的 `values`。通过 `onRowsChange(blockId, rows)` 接收修改后的完整列表，保存失败时抛出异常可保留原数据。下面的例子使用业务页面传入的保存函数，保留默认搜索和导航。

```tsx
import type { LandingRecord } from "./uiComponents/ResponsiveLayout";

type SaveTable = (blockId: string, rows: LandingRecord[]) => Promise<void>;

export function Workbench({ saveTable }: { saveTable: SaveTable }) {
  return <LandingPage config={config} slots={{
    table: BusinessTable, progress: ProgressBar, avatar: MemberAvatar, search: SearchInput,
  }} onRowsChange={saveTable} />;
}
```

如需远程分页，可替换 `slots.table`，由宿主组件接入业务表格的 `source`。下面是落地页使用自定义搜索路由的例子。

```tsx
<LandingPage
  config={config}
  slots={{ avatar: MemberAvatar, search: SearchInput, rating: Rating }}
  onAction={({ type, value, block, index }) => {
    if (type === "search") {
      window.location.assign("/search?q=" + encodeURIComponent(value));
    } else {
      console.log(type, block.id, index);
    }
  }}
>
  <p>放在主体末尾的业务内容</p>
</LandingPage>
```

如需按组件 ID 替换某块内容，可传入 `renderBlock(block, region, content)`，没有命中的组件直接返回 `content`。需要外部控制轮播时使用 `slideIndices` 和 `onSlideChange`。
