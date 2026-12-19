# 业务组件的数据与操作约定

[组件目录及对应调试入口](../../../docs/ui-components/README.md)

## 迁移

1. 从工作台复制 TSX 放在目标项目的 src 下。复制组件自己的目录、src/shared/records、src/shared/network/context.ts、src/utils/network/request.ts、src/utils/delay 以及组件 README 列出的工具和静态资源。保留相对路径。
2. 共享部分需要支持 useEffectEvent 的 React 版本（本项目 React 19.3）、es-toolkit 及 CSS 导入支持。字体和日夜配色继承宿主。TreePicker 依赖 Ant Design，暗色模式由宿主 ConfigProvider 控制。DataChart 使用 echarts，KanbanBoard 使用 @dnd-kit/react，FilePreview 使用 exceljs。
3. 复制的 TSX 使用 items 初始值。load、save、check 与 upload 不依赖工作台，无需带上 pages、Studio、NetworkLab 或模拟器。写入组件默认只在当前实例修改。上传默认本地演示。将配置切换到另一条业务记录时可按记录 ID 指定 React key。
4. 为避免重新请求，load 应保持同一函数引用，业务对象或查询条件改变时再切换。切换或卸载后放弃旧读取。调用方收到 signal 后应传给项目 Axios 实例。接口返回应在业务适配器中进行结构校验和字段映射。

## 以收藏夹为例

列表响应为数组，成功返回空数组会显示空文案并保留添加入口。读取失败提供重试。示例复用项目的 [Axios 实例](../../services/axios.ts)，默认基础路径为 `/api`。请按实际后端调整接口路径和数据映射。

```tsx
import { Favorites, type FavoritesProps, type FavoritesItem } from "./uiComponents/Favorites"
import { axiosInstance as api } from "./services/axios"

const source: FavoritesProps = {
  async load(signal) {
    const response = await api.get<FavoritesItem[]>("/favorites", { signal })
    return response.data
  },
  async save(items, { requestId, signal }) {
    const response = await api.put<FavoritesItem[]>("/favorites", { items, requestId }, { signal })
    return response.data
  },
  async check({requestId, signal}) {
    const response = await api.get<{ committed: boolean }>("/operations/" + encodeURIComponent(requestId), { signal })
    return response.data.committed === true
  }
}

export default function SavedItems() {
  return <Favorites {...source} emptyText="还没有收藏" />
}
```

- save 接收候选列表和操作标识，成功返回服务端的新列表或无返回值。需要按单条操作提交时，请由业务适配器提取发生变化的记录。服务端核验登录身份、权限和版本，不能直接信任客户端传来的价格、库存、计数或审批结果。
- 发生回执丢失、网络中断或超时时，提供 check 可先核对。确认成功后应用候选快照，服务端会改写 ID 或状态时应重新读取权威结果。未确认时重试沿用同一 requestId。没有 check 时请确保服务端支持幂等提交。上传任务复用同一文件的 requestId。输入和未完成文件保留于当前实例，刷新或重新挂载会重置。
- 共享参数 compact 控制间距，accent 控制强调色，emptyText 设置首次为空时的提示。请选与白色前景有足够对比度的强调色。
- 文件上传需要额外保留 utils/prepareAttachmentForUpload、compressImage、compressVideo 及其依赖。浏览器本地的文件校验不能替代服务端校验。请只用可信文件验证本地工作簿预览。

## 调试与回归

进入调试页，切换「模拟空数据」查看首次使用。展开「网络与异常模拟」，指定操作、故障类型、延迟和次数，应用后点击「重新加载示例」检查读取。写入测试直接操作预览。设置前几次失败为 1 后，下一次重试应恢复。仅用模拟数据测试回执丢失。

从仓库根目录执行 `node --test tests/*.test.mjs`。以下脚本使用独立测试环境中的 Playwright 和 Chrome，运行时需保证 Node 可解析 playwright。可将 STUDIO_URL 设为预览地址，默认 http://127.0.0.1:5186。

| 脚本 | 检查内容 |
| --- | --- |
| `node tests/studio-matrix.mjs` | 13 种布局，手机、平板和 PC 的主题切换、空数据、请求错误、恢复 |
| `node tests/studio-actions.mjs` | 上传、表单、联动、购物车、审批、打印等实际操作，打印回调在隔离的 iframe 内替换 |
| `node tests/studio-boundaries.mjs` | 跨列拖拽、文件大小与重复校验、取消上传、慢响应、零值、负数、移动端触摸操作 |
| `node tests/studio-copy.mjs` | 捕获复制按钮写入的 TSX，用内存中的独立入口构建并运行，检查模块图不含 pages、components、test 和 routes |

在本地启动工作台可运行 `npm run dev -- --host 127.0.0.1 --port 5186 --strictPort`。测试构建产物时，先运行 `npm run build`，再运行 `npm run preview -- --host 127.0.0.1 --port 4186 --strictPort`，并在执行浏览器脚本的 PowerShell 中设置 `$env:STUDIO_URL = "http://127.0.0.1:4186"`。

仅复查部分页面时，布局和操作脚本支持 `$env:ONLY = "/file-uploader,/shopping-cart"`。恢复全部页面可执行 `Remove-Item Env:ONLY -ErrorAction SilentlyContinue`。浏览器视口模拟无法覆盖所有真机上的软键盘、系统文件选择器和打印驱动。
