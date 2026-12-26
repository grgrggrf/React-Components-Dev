# 业务组件的数据与操作约定

[组件目录及对应调试入口](../../../docs/ui-components/README.md)

## 迁移

1. 从工作台复制 TSX 放在目标项目的 src 下。复制组件自己的目录、src/shared/records、src/shared/network/context.ts、src/utils/network/request.ts、src/utils/delay 以及组件 README 列出的工具和静态资源。保留相对路径。
2. 共享部分需要支持 useEffectEvent 的 React 版本（本项目 React 19.3）、es-toolkit 及 CSS 导入支持。字体和日夜配色继承宿主。TreePicker 依赖 Ant Design，暗色模式由宿主 ConfigProvider 控制。DataChart 使用 echarts，KanbanBoard 使用 @dnd-kit/react，FilePreview 使用 exceljs。
3. 复制的 TSX 使用 items 初始值。load、save、check 与 upload 不依赖工作台，无需带上 pages、Studio、NetworkLab 或模拟器。写入组件默认只在当前实例修改。上传默认本地演示。
4. 将 signal 传给项目 Axios 实例。在业务适配器里校验和映射接口返回的数据。

## 切换账号或业务对象

给使用共享面板的组件传入稳定的 `scopeKey`，例如 `scopeKey={JSON.stringify([tenantId, userId, orderId])}`。登录、退出或更换对象时，同步变更标识与数据源。原有按对象设置 React `key` 的做法仍然有效。组件无法从相同的字段、空列表或同一个读取函数推断账号。不要用令牌、随机数或当前时间作为标识。

- 变更 `scopeKey` 或替换 `load` 会重建编辑区，清掉上个对象的快照、选项、未保存输入和待核对操作。新读取期间或失败后只展示当前对象的状态。请保持同一对象的 `load` 引用稳定，例如放在组件外或使用 `useCallback`。
- 本地模式下 `items` 是初始值。未传 `scopeKey` 时，换成内容不同的新数组会重新初始化。只更换数组引用且内容相同会保留输入。传了 `scopeKey` 时请在更换对象时更新它，并避免原地修改数据。
- 切换会停止等待旧请求，迟到的结果不会覆盖新对象。已经到达服务端的写入仍可能完成。若需跨刷新、切换或退出后继续核对，业务层应在发送前按账号和对象保存 `requestId`，再由原账号查询。

## 以收藏夹的基础列表为例

以下示例对应「基础列表」。使用多收藏夹、私密备注和撤销时请参考[收藏夹的 FavoriteSource 接口](../../uiComponents/Favorites/README.md)。

列表响应为数组，成功返回空数组会显示空文案并保留添加入口。读取失败提供重试。示例复用项目的 [Axios 实例](../../services/axios.ts)，默认基础路径为 `/api`。请按实际后端调整接口路径和数据映射。

```tsx
import { Favorites, type FavoritesProps, type FavoritesItem } from "./uiComponents/Favorites"
import { axiosInstance as api } from "./services/axios"
import type { RecordCheckResult } from "./shared/records/Panel"

const source: FavoritesProps = {
  async load(signal) {
    const response = await api.get<FavoritesItem[]>("/favorites", { signal })
    return response.data
  },
  async save(items, { requestId, signal }) {
    const response = await api.put<FavoritesItem[]>("/favorites", { items, requestId }, { signal })
    return response.data
  },
  async check({ requestId, signal }) {
    const response = await api.get<RecordCheckResult<FavoritesItem>>(
      "/operations/" + encodeURIComponent(requestId), { signal }
    )
    return response.data
  }
}

export default function SavedItems({ tenantId, userId }: { tenantId: string; userId: string }) {
  return <Favorites {...source} scopeKey={JSON.stringify([tenantId, userId, "favorites"])} emptyText="还没有收藏" />
}
```

- save 接收候选列表和操作标识，成功返回服务端的新列表或无返回值。需要按单条操作提交时，请由业务适配器提取发生变化的记录。服务端核验登录身份、权限和版本，不能直接信任客户端传来的价格、库存、计数或审批结果。
- 共享参数 compact 控制间距，accent 控制强调色，emptyText 设置首次为空时的提示。请选与白色前景有足够对比度的强调色。
- 文件上传需要额外保留 utils/prepareAttachmentForUpload、compressImage、compressVideo 及其依赖。浏览器本地的文件校验不能替代服务端校验。请只用可信文件验证本地工作簿预览。

## 已提交但没有收到回执

提供 `save` 的 10 个编辑型组件共用以下约定，收藏夹仅指基础列表。上传文件走独立的 `upload` 接口。服务端需按登录身份、业务对象和 `requestId` 去重并校验核对权限。对同一编号和内容返回同一结果，拒绝用该编号写入不同内容。

超时、请求途中断网、执行后丢失回执或写入结果不明时，组件保留输入并阻止继续写入。点击「核对结果」调用 `check({ requestId, signal })`，核对失败可再次查询。请求前断网或明确拒绝写入时可直接用原编号重试。

| check 返回值 | 界面如何恢复 |
| --- | --- |
| `{ requestId, rows }` | 推荐。核对编号和列表格式后应用正式记录，包含服务端生成的 ID、价格和状态。`rows: []` 表示正式结果为空。 |
| `true` | 兼容布尔接口。配置了 `load` 时重新读取，失败只显示「重新获取结果」。没有 `load` 时保留提交值并提示尚未获取最新记录。 |
| `"pending"` | 仍在处理，只能继续核对。暂时查不到结果时也应返回这个值。 |
| `"missing"` 或 `false` | 服务端明确确认没有执行，允许使用原编号和原内容重试。 |
| 编号不一致、格式错误或查询异常 | 保留原输入，继续核对，不当作提交成功或未执行。 |

未配置 `check` 时会显示请求编号，请先在业务系统核实。确认已提交且有 `load` 时选择「已核实提交，获取结果」，只有确认未提交时才选择重试。本地演示没有 `save`，由当前实例记录操作编号。演示数据和上传队列不会跨实例保留。

## 调试与回归

进入调试页，切换「模拟空数据」查看首次使用。展开「网络与异常模拟」，指定操作、故障类型、延迟和次数，应用后点击「重新加载示例」检查读取。写入测试直接操作预览。设置前几次失败为 1 后，下一次重试应恢复。仅用模拟数据测试回执丢失。

从仓库根目录执行 `node --test tests/*.test.mjs`。以下脚本使用独立测试环境中的 Playwright 和 Chrome，运行时需保证 Node 可解析 playwright。可将 STUDIO_URL 设为预览地址，默认 http://127.0.0.1:5186。

| 脚本 | 检查内容 |
| --- | --- |
| `node tests/studio-matrix.mjs` | 13 种布局，手机、平板和 PC 的主题切换、空数据、请求错误、恢复 |
| `node tests/studio-actions.mjs` | 上传、表单、联动、购物车、审批、打印等实际操作，打印回调在隔离的 iframe 内替换 |
| `node tests/studio-boundaries.mjs` | 跨列拖拽、文件大小与重复校验、取消上传、慢响应、零值、负数、移动端触摸操作 |
| `node tests/studio-copy.mjs` | 捕获复制按钮写入的 TSX，在独立入口检查依赖，并通过 `record-sessions.mjs` 检查账号切换、迟到响应、核对与只读恢复 |

在本地启动工作台可运行 `npm run dev -- --host 127.0.0.1 --port 5186 --strictPort`。测试构建产物时，先运行 `npm run build`，再运行 `npm run preview -- --host 127.0.0.1 --port 4186 --strictPort`，并在执行浏览器脚本的 PowerShell 中设置 `$env:STUDIO_URL = "http://127.0.0.1:4186"`。

仅复查部分页面时，布局和操作脚本支持 `$env:ONLY = "/file-uploader,/shopping-cart"`。恢复全部页面可执行 `Remove-Item Env:ONLY -ErrorAction SilentlyContinue`。浏览器视口模拟无法覆盖所有真机上的软键盘、系统文件选择器和打印驱动。
