# 内容标签系统 ContentTagSystem

工作台「社区互动 → 内容标签系统」，路由 `/content-tag-system`。可切换五个使用场景，在参数区配置显示和身份。点击「复制组件」得到当前场景、显示参数及初始 Mock 选项的 TSX。临时筛选、草稿、账号操作和网络故障不会写入复制内容。

## 最小使用

```tsx
import { ContentTagSystem } from "./uiComponents/ContentTagSystem";

export default function Example() {
  return <ContentTagSystem mode="discover" showCounts />;
}
```

保留本目录（含 CSS Modules 和 art）、`shared/icons`、`shared/network/context.ts`、`shared/records/createRecordId.ts`，以及 `utils` 下的 search、resolveHttpUrl、clampFinite、clamp、network/request 和 delay 及其依赖。用支持 SVG 导入、CSS Modules 和 TypeScript 的 Vite React 工程。沿用 React 19、Ant Design 6、TanStack Query 5、pinyin-pro 和 Zod 4。组件使用自己的查询缓存，不要求宿主提供 QueryClientProvider。工作台、路由、NetworkLab 和其他 UI 组件可以独立移除。

## 场景和规则

| mode | 入口和交互 |
| --- | --- |
| discover | 默认。搜索标题、作者、标签、别名、全拼与首字母。点击封面进入详情，返回保留当前条件。卡片下方小标签可直接筛选。 |
| editor | 编辑 workId 指定的作品，默认第一部。切换作品保留各自的已选草稿。回车添加首个匹配项，空输入退格移除末项。可申请新标签，审核通过后再添加。 |
| detail | 默认第二部作品，没有时取第一部。显示同标签作品。关注和屏蔽互斥，发现页可解除屏蔽。有编辑权限时可直接编辑。 |
| manage | 管理员可新建、修改、停用、启用、审核、驳回和同组合并。审核员只处理待审核申请，其他身份无后台入口。 |
| mobile | 初始展开底部筛选面板。选择先暂存，点查看应用，关闭或 Esc 放弃。面板留在组件容器内。 |

- `groups` 为有序分组名，`tag.group` 指向其中一项。用 `parentId` 表示同组多级关系。选中上级能匹配下级。不同组同时满足，组内 `rule="any"` 取任一，`"all"` 要求全部。点击「排除标签」可排除指定标签，点击已选标签移除条件。筛选标签计数为全部可见作品中的关联数，管理页为直接关联数。
- 搜索 `hzw`、`航海王`、`One Piece` 都可找到海贼王。选「贝爷」和「水果」只显示同时具备两个标签的作品。标签库按名称和别名去重，合并移动子标签与关联作品，保留原别名。停用保留关联。示例限制词为「违规示例」。
- `theme` 默认 auto，继承宿主 color-scheme，可强制 light 或 dark。`accent` 为六位十六进制颜色。`radius`、`gap`、`fontSize` 分别限制为 0–24、4–16 和 12–18 像素。`showCounts` 默认关闭。搜索框和标签编辑器共用外层焦点提示，强制颜色模式下保留系统高亮。
- `maxTags` 默认 8，取 1–32 整数。调低上限不删除已有标签。`allowCreate` 控制申请入口，`readOnly` 禁用写入。`emptyText` 作用于无作品，筛选无结果提供清空条件。管理员面对空库仍可新建标签。
- `onFilterChange(filter, results)` 提供已应用条件和分页前的匹配作品。`onCommitted(data, action)` 在写入或核对成功后回调。快照只读使用，避免在回调里原地修改。组件在内存中对当前快照排序、分页和检索，面向有限的作品集合，大规模目录需要后端分批提供数据。

## 数据与权限

[数据源契约](types.ts)定义 load、commit、check。[schema.ts](schema.ts) 校验角色、分组、标签、作品、关系和操作记录，拒绝重复 ID、断开的关联与循环层级。封面 `cover` 支持 HTTP(S) 及可解析的相对路径，失败时显示类型图标。样例使用四份本地 SVG。

[createContentTagMock](mock.ts) 使用 [sampleLibrary](samples.ts) 的内存示例，也可传 `initial` 替换整个快照，自定义分组、作品和标签。用 `role` 切换 guest、reader、creator、moderator、admin，用 `empty` 演示空库。Mock 支持独立设置写入上限 `maxTags` 和 `sensitiveWords`。同一个组件切换 mode 时共享已保存快照，离开当前编辑场景会丢弃未保存草稿。登录账号变化时替换整个 source 实例。多个同时挂载的组件不会自动广播更新。

以下是可放在 `src/api/contentTags.ts` 的业务接入示例，路径相对项目 Axios 实例。接口由业务后端实现。调用方在组件外创建稳定的 source，将它传给 `<ContentTagSystem source={source} />`。只设置 baseURL 会继续使用内置 Mock。

```ts
import { axiosGet, axiosPost } from "../services/axios";
import type { ContentTagData, ContentTagReceipt, ContentTagSource } from "../uiComponents/ContentTagSystem";

export const source: ContentTagSource = {
  load: signal => axiosGet<ContentTagData>("content-tags", {}, { signal }),
  commit: (command, signal) => axiosPost<ContentTagReceipt>("content-tags/commands", command, { signal }),
  check: (requestId, signal) =>
    axiosGet<ContentTagReceipt | "pending" | "missing">("content-tags/receipt", { requestId }, { signal }),
};
```

- load 返回当前账号允许查看的完整快照，空结果返回空数组字段。服务端必须裁剪未授权的标签、作品和记录。权限、归属、审核、敏感词、层级、数量和版本冲突都须由服务端复核。
- commit 接收 `{ requestId, revision, action }`，成功返回 `{ requestId, data }`，data.revision 递增。按账号和请求编号去重，事务内检查版本并更新关联。HTTP 409 时刷新核对后再保存。
- check 按同一 requestId 返回原回执、`"pending"` 或明确未执行的 `"missing"`。回执未知时只允许核对。明确未执行后才能重放同一编号。待核对操作仅保存在本次会话中，重载页面前先核对结果。
- `timeoutMs` 默认 10000 毫秒，`readRetries` 默认 0，读取与核对最多重试 3 次，写入不自动重试。工作台「网络与异常模拟」默认关闭，可模拟断网、超时、503 和保存后丢失回执。操作步骤见[网络说明](../../shared/network/README.md)。
