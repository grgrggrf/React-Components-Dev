# 业务管理表与可编辑工作表

第七阶段的[字段管理与授权说明](../../shared/businessTable/GOVERNANCE.md)包含模拟身份、独立开关、临时放权、应急审批和后端接入示例。两种表格均可通过 `governance` 启用，不传时保留原有权限行为。

工作台的「业务表格」位于 `/business-table`。先选「A · 管理表格」或「C · 可编辑工作表」，再从「项目分类」切换场景。下拉框支持搜索分类名称、简称和字段名，例如输入「供应商」查找 ERP，输入「不良数」查找 QMS。

在「表格设置」调整参数后，点击「复制当前配置」。生成的 React 示例包含当前分类的字段、记录、计算公式、校验和批量操作，无需导入调试页。两个表格共用同一分类的记录，不同分类的修改彼此独立。刷新页面后恢复样例数据。

拖动换位时长、文件按钮圆角或表格宽度时，滑块和数值实时变化。停顿 180 毫秒、松手或移出焦点时提交参数，表格与示例代码同步更新。

两种表格的关键词和文本字段筛选共用项目的[防抖工具](../../utils/debounce/README.md)。停止输入 220 毫秒后提交查询，按 Enter、清空输入或失焦会立即提交。使用中文输入法时，组词期间不触发查询。

## 项目分类

| 分类 | 示例业务 | 可体验的操作 |
| --- | --- | --- |
| 电商零售 | 商品订单与销售渠道 | 批量核对订单 |
| MES 制造执行 | 生产工单与报工 | 计算报工进度，限制超计划报工 |
| WMS 仓储 | 物料出入库 | 按仓库、业务类型筛选并复核 |
| IT 服务台 | 事件工单与优先级 | 受理工单并更新处理人 |
| ERP 采购管理 | 供应商与采购订单 | 按采购数量和含税单价计算总额 |
| CRM 客户管理 | 客户跟进与销售机会 | 按线索来源筛选，批量开始跟进 |
| HR 人力资源 | 员工岗位与月度考勤 | 核对出勤天数，单独登记加班时数 |
| 财务系统 | 收支流水与费用报销 | 按币种筛选原币金额，提交复核 |
| OA 协同办公 | 请假申请与审批记录 | 校验起止时间，受理申请 |
| QMS 质量管理 | 抽检与不良品处置 | 校验批量、抽检数和不良数，计算不良率 |
| 设备管理 | 设备台账与维修保养 | 安排检修，查询下次保养时间 |
| 视频网站后台 | 视频审核、评论举报与账号申诉 | 领取审核单，登记处置意见 |
| 系统管理 | 用户、角色与数据权限 | 筛选角色，提交权限复核 |

工作台使用前端模拟数据。审批、账号处置和权限变更只更新本地记录。接入业务系统时，通过下文的 `source` 对接后端，由服务端检查操作权限、校验业务规则并保存数据。

## 在项目中使用

```tsx
import { BusinessTable, type TableField } from "./uiComponents/BusinessTable";

const fields: TableField[] = [
  { key: "id", label: "订单号", type: "text", required: true },
  { key: "customer", label: "客户", type: "text", required: true },
  { key: "amount", label: "实付金额（元）", type: "money", required: true, min: 0 },
  { key: "status", label: "订单状态", type: "select", options: ["待发货", "已发货"] },
];

export default function Orders() {
  return (
    <BusinessTable title="订单管理" noun="订单" fields={fields} statusKey="status"
      pageSize={20} allowAttachments allowExcel
      defaultRows={[{ id: "SO-147", values: { customer: "沈言", amount: 64, status: "已发货" } }]} />
  );
}
```

要使用可编辑工作表，从 `./uiComponents/WorksheetTable` 导入 `WorksheetTable` 并使用同样的参数。双击可编辑单元格进入编辑，Enter 提交。两种入口分别加载自己的渲染器。它们使用 `src/shared/businessTable/` 中的字段、表单、筛选、分页和 Excel 逻辑。

独立迁移时，复制所选组件目录、共享目录、[PDF 写入工具](../../shared/dataExport/pdf.ts)和以下 `src/utils/` 子目录。详见[工具迁移指南](../../utils/MIGRATION.md)。

- 表格展示与偏好设置需要 `formatCurrency`、`getPageRange` 和 `readStoredJson`。
- 附件与下载需要 `resolveHttpUrl`、`downloadBlob`、`prepareAttachmentForUpload`、`compressImage` 和 `compressVideo`。

运行环境需要 React、Ant Design 和 ExcelJS。附件处理依赖 `browser-image-compression`、`mediabunny` 及支持 Worker 和 `?url` 资源导入的构建工具。工作表还需要版本匹配的 `ag-grid-community` 和 `ag-grid-react`。

## 配置与数据

| 参数 | 用法 |
| --- | --- |
| `fields` | 定义文本、数值、人民币金额、日期或枚举字段。金额以元传入，日期使用 `YYYY-MM-DD HH:mm`。记录编号取自 `row.id`，其余值在 `row.values`。 |
| `fields[].hidden / readonly / derive` | 隐藏列表列、禁止修改字段、按行计算派生值。隐藏列的业务值仍参与表单与 Excel。 |
| `defaultRows` | 本地非受控模式，组件管理本次挂载期间的增删改。 |
| `rows / onRowsChange` | 受控模式。回调接收更新后的完整数据集，可异步保存；仅传 `rows` 会进入只读模式。 |
| `source` | 服务端分页模式，由调用方实现加载、保存和可选的全量 Excel 导出。 |
| `statusKey / scopeKey` | 配置状态标签和分类下拉的字段。它们与关键词、逐字段筛选同时生效。 |
| `pageSize / defaultQuery` | 每页 1–100 条。可指定初始关键词、字段范围与排序。要使多个视图同步，可传 `query` 和 `onQueryChange`。 |
| `appearance` | 表格宽度、布局、行距、对齐、斑马纹、边框、主题色和文件按钮的颜色、圆角。 |
| `validate / batchAction` | 行级校验可返回中文错误提示；批量操作只更新处于指定起始状态的勾选行。 |
| `allowAttachments / allowExcel` | 控制附件与 Excel 入口，默认开启。关闭附件后，查询会忽略附件名条件，保留其他筛选。复制示例会保留附件名称和大小，跨页面预览或下载原件需要持久化 URL。 |
| `showAttachmentColumn` | 默认显示在操作列前。设为 `false` 仅隐藏表格中的附件列，记录详情和附件名筛选仍可用。`allowAttachments={false}` 会同时关闭列和附件功能。 |
| `maxAttachmentSizeMB` | 新选附件处理后的单文件上限（1 MB = 1,048,576 字节），支持小数，例如 `maxAttachmentSizeMB={2.5}`。省略或设为 0 表示不限。多选时逐个压缩图片和视频，按实际结果判断，等于上限可添加。文档按原大小检查，已有关联附件保留。详见[附件预处理](../../utils/prepareAttachmentForUpload/README.md)。 |

### A、C 共用的权限、脱敏和行操作

在「表格设置 → 权限与自定义操作」选择角色预设，再微调操作、字段或行按钮。切换角色会重新应用预设，保留本分类的按钮定义。两套表格共用设置。角色名称只在工作台用于模拟，组件接收实际权限。未传 `permissions` 的旧项目保留已有行为。

| 预设 | 默认操作 | 默认字段 |
| --- | --- | --- |
| 普通员工 | 查看详情和展开行，禁止写入、附件、Excel、原文和自定义操作 | 名称脱敏，电商手机号脱敏，金额不可见 |
| 主管 | 可新增、编辑、批量处理、查看附件、导出、查看原文和执行行操作，禁止删除和导入 | 电商手机号脱敏 |
| 管理员 | 全部操作 | 遵循原字段定义 |

下面的例子允许主管对待发货订单执行发货，仅在打印当前行时使用可见列。可配合两套表格的 `fields`、`defaultRows` 或 `source` 使用。

```tsx
import type { TablePermissions, TableRowAction } from "./uiComponents/BusinessTable";

const permissions: TablePermissions = {
  detail: true, create: true, edit: true, delete: false, batch: true,
  importExcel: false, exportExcel: true, attachments: true, reveal: true,
  fields: { phone: { mask: "phone" }, cost: "hidden", owner: "readonly" },
  actions: ["ship", "print"],
};
const rowActions: TableRowAction[] = [
  { key: "ship", label: "发货", field: "state", from: "待发货", to: "已发货", confirm: "确认发货？" },
  { key: "print", label: "打印", print: true },
];
```

- 各操作独立授权。省略普通操作开关沿用原有权限，`reveal` 默认关闭，`actions` 省略时允许已配置的行操作，传 `[]` 全部禁用。仅允许查看时请显式关闭新增、编辑、删除、批量、导入、导出、附件和自定义操作。批量删除同时要求 `delete` 与 `batch`。切换身份时更新 `preferenceUserId`，同步切换业务数据和受控查询。
- `fields` 按业务字段键设置。可选 `"edit"`（遵循原字段定义）、`"readonly"`、`"hidden"` 或 `{ mask: "phone" | "name" | "email" | "partial" | "full" }`。记录编号作为定位键始终可见，请使用非敏感编号。普通列设置只控制布局。字段权限同时约束表格、详情、编辑、展开、筛选、排序、合计和 Excel。受保护的必填字段会阻止新增和导入。
- 启用隐藏或脱敏后，未声明来源的 `details` 补充信息不再展示。计算列需声明 `dependsOn`，例如 `["price", "qty"]`。来源受限时隐藏计算结果。自定义展开和行操作回调只收到当前权限下的展示记录。附件权限独立配置，文件内容需由业务系统控制。
- 点击脱敏单元格可临时查看原文。关闭弹窗或切换权限后清除原文，打印和本地 Excel 仍保持脱敏。复制示例只携带演示数据，禁止查看原文时只复制脱敏值。有查看权限时会保留可供演示的原始值，请勿将真实敏感数据写入前端示例。
- 行操作的 `key` 必须唯一。通过 `field` 和 `from` 限定显示条件，`danger` 标记危险操作，`confirm` 留空会直接执行。本地模式用 `to` 更新字段，`values` 可同步更新其它字段。多个可用操作收纳到「更多」。`print` 调用浏览器打印窗口，其它操作优先调用 `onRowAction(key, row)`，再使用 `source.action` 或本地状态变更。远程操作成功会重新加载。

#### 连接后端

通过项目的 HTTP 客户端实现以下 `TableSource` 方法。C#、Java、Go、PHP 和 Node.js 都可使用相同的 JSON 数据结构。

| 方法 | 接口约定 |
| --- | --- |
| `load(query, signal, summary)` | 服务端按登录身份过滤记录与字段，直接返回脱敏列表和允许的合计，避免下发原文。 |
| `reveal(id, field, signal)` | 按需获取单字段原文，返回字符串或数字。没有此方法时，远程表格不显示原文入口。关闭弹窗会取消请求。 |
| `action(id, actionKey)` | 仅提交记录编号与操作标识。由服务端核验当前状态并决定实际变更，失败时抛出错误。 |
| `save(change)` | 受保护字段从写入值中省略，更新应按局部修改处理，保留未提交字段。服务端还需校验字段权限和跨字段业务约束。 |
| `exportExcel(query, selectedIds, permissions)` | 第三个参数是可选的展示配置。服务端按真实身份重新计算允许导出的字段和脱敏规则。 |

前端配置仅控制展示和交互。后端必须独立鉴权，覆盖每次查询、原文读取、导出、附件访问和写入请求。拒绝未授权的字段或操作，避免信任客户端传入的角色、权限或状态。

### A、C 共用的操作日志、回收站、并发校验和批量结果

工作台在「表格设置 → 操作记录与数据保护」下默认开启这四项。独立使用时按需传入 `workflow`。省略此参数时沿用原有写入和删除行为。勾选「查看日志」「恢复记录」分别配置两个入口的权限。

```tsx
<BusinessTable
  fields={fields}
  defaultRows={rows}
  workflow={{
    audit: true, softDelete: true, versionCheck: true, batchResults: true,
    operator: "林知夏", logLimit: 200,
  }}
  permissions={{ audit: true, delete: true, restore: true, batch: true }}
  batchAction={{ label: "批量发货", field: "state", from: "待发货", to: "已发货" }}
/>
```

| 参数 | 行为 |
| --- | --- |
| `audit` | 本地写入成功后记录操作人、时间、编号、动作和字段变化。日志按记录编号搜索，每页 10 条。仅展示当前角色可见且未脱敏字段的修改值。 |
| `operator / logLimit` | 仅用于本地记录。默认操作人是「当前用户」，默认保留最近 200 条日志，可设置 1–5000 条。 |
| `softDelete` | 删除时标记 `deletedAt` 和 `deletedBy`，保留原记录、附件和编号。列表、搜索、合计和导出排除回收站记录。关闭后，新删除的记录无法恢复，之前的回收站记录仍保留。 |
| `versionCheck` | 编辑、批量操作、删除和恢复使用操作开始时的版本。冲突时可返回查看或重新加载，重新加载会放弃草稿。 |
| `batchResults` | 批量状态变更、批量删除显示成功、失败和跳过的条数。列出失败原因，仅对可重试的失败项发起下一次提交。 |
| `permissions.audit / permissions.restore` | 日志入口默认跟随功能开关，恢复权限默认沿用删除权限。批量删除仍需要批量和删除两项权限。 |
| `auditEntries / onAuditChange` | 受控本地日志。可以由父页面存储，便于多个视图共享。日志可能包含原始修改值，父页面应按业务范围隔离和保护。 |
| `validateBatchRow(row, type, index)` | 可选的逐条预校验。返回非空错误文案时，该记录不提交。开启批量结果后，其余有效记录可以继续提交。 |

受控本地模式的 `onRowsChange` 会收到**包含回收站记录**的完整数组。外部写入也要递增 `version`。默认日志和数据仅保存在当前组件实例中，刷新后不会自动持久化。复制示例保留配置、版本和有权恢复的回收站记录，排除历史日志与模拟故障。复制后的示例独立生成新日志。

#### 第四阶段服务端接口

在项目 API 层实现 `TableSource`。业务服务应从登录身份确定操作人和权限，在同一事务中完成版本核对、写入和日志记录。软删除后，服务端列表、计数、合计和导出都要排除已删除数据。

| 方法 | 约定 |
| --- | --- |
| `load(query, signal, summary)` | 启用版本校验时，每条记录必须包含字符串或数字 `version`。 |
| `save(change, context)` | `context.versions` 为编号到原版本的映射。更新时按编号与原版本共同匹配，成功后更新版本。版本冲突可抛出带 HTTP 409、412 或 `code: "VERSION_CONFLICT"` 的错误。 |
| `action(id, actionKey, context)` | 独立业务操作使用同一版本约定。自定义 `onRowAction` 处理器可从传入的记录读取 `row.version`。 |
| `softDelete(ids, context)` | 只标记删除。开启软删除且未提供此接口时，隐藏删除入口，避免调用旧的物理删除接口。 |
| `trash(signal) / restore(id, context)` | 返回可恢复的 `TableRecord[]` 和当前版本。恢复前再次校验权限、删除状态和版本，成功后更新列表与回收站。 |
| `audit(signal)` | 返回按时间倒序排列且已按权限过滤的 `TableAuditEntry[]`。远程模式以服务端日志为准。 |

批量请求携带 `context.batch`。全部成功可返回空值。存在部分失败时，`save` 和 `softDelete` 返回以下结构，每个请求编号应仅出现一次。

```json
{
  "succeeded": ["SO-001", "SO-002"],
  "failed": [
    { "id": "SO-003", "message": "仓库服务繁忙", "retryable": true },
    { "id": "SO-004", "message": "订单版本已变更，请刷新", "retryable": false }
  ]
}
```

缺少确认结果的编号会标记为待核对并禁止直接重试。接口应对版本冲突和权限不足返回 `retryable: false`，避免反复提交同一份过期数据。

### A、C 共用的列设置

在工作台「表格设置 → 列与个人偏好」中开启或关闭能力。点击表格标题右侧的「列设置」逐列修改，改动即时生效。「恢复默认布局」恢复调用方给出的初始列设置，同时还原 C 表格的列顺序，不改变筛选或业务数据。

| 参数 | 默认值 | 用途 |
| --- | --- | --- |
| `allowColumnPinning` | `true` | 默认主编号靠左、操作靠右。可将其他业务列和附件列固定到任一侧。关闭时所有列随表格滚动 |
| `allowColumnResize` | `true` | 拖动表头分隔线、双击适宽或填写像素值。清空宽度并离开输入框恢复自动布局 |
| `allowColumnVisibility` | `true` | 逐列显示、隐藏或全部显示。关闭后沿用已有可见列 |
| `defaultColumnLayout` | 内置布局 | 非受控初始布局，也是恢复默认时的目标 |
| `columnLayout / onColumnLayoutChange` | 无 | 宿主控制布局。传入 `columnLayout` 时需在回调中更新它，可由宿主同步到账户接口 |
| `preferenceKey` | 未设置 | 非空才保存到 localStorage。不同业务表使用不同键，表格 A 和 C 会自动区分 |
| `preferenceUserId` | 空 | 用于同一浏览器的账户隔离。多人共用时传入当前用户的稳定标识 |
| `rememberFilters` | `false` | 本机记忆开启后，可额外保存关键词、分类、状态、字段条件、排序和每页条数，重新打开从第一页开始 |

列标识使用 `field:字段名`、`__attachments`（附件）和 `__row_actions`（操作）。`pinned` 是完整的固定列集合，传入空对象即可让表格初始不固定任何列。普通列宽限制为 92–640 px，主编号 120–640 px。双击时 A 按当前页内容估算，C 按网格已渲染的内容计算。

```tsx
<BusinessTable
  fields={fields}
  defaultRows={orders}
  defaultColumnLayout={{
    widths: { "field:id": 180, "field:customer": 160 },
    hidden: ["__attachments"],
    pinned: { "field:id": "left", "field:status": "right", __row_actions: "right" }
  }}
  preferenceKey="orders"
  preferenceUserId={currentUser.id}
  rememberFilters={false}
/>
```

勾选框、C 表格行号、已配置显示的主编号与操作列不可通过列设置隐藏。固定区过宽会暂时解除部分固定，空间恢复时重新应用。业务代码配置的 `fields[].hidden`、`showAttachmentColumn={false}` 和 `allowAttachments={false}` 优先于个人偏好。隐藏列只影响列表展示，字段仍参与筛选、记录编辑和 Excel 处理，敏感数据应由业务接口控制返回范围。

本机优先级为受控参数、已保存偏好、初始配置。存储不包含行数据、勾选的记录和附件原件。可选的筛选记忆可能包含姓名或订单号，公用设备建议保持关闭。调试页按场景保存，在调试页关闭本机记忆会清除对应记录。复制代码将当前布局写入 `defaultColumnLayout`，并给业务示例使用独立的存储键。开启记忆后，复制示例可直接使用 `<TableExample />`，也可用 `<TableExample userId={currentUser.id} />` 分账号保存。若需跨设备同步，可接管 `columnLayout` 和 `query` 并用自己的接口保存。

### A、C 共用的行展开、合计、条件格式和排序

在「表格设置 → 行详情、排序与数据分析」中调整。工作台为 13 个项目分类分别设置了示例，切换 A、C 时沿用当前分类的配置。公共组件默认关闭这四项，原有调用无需修改。

| 参数 | 设置方式 |
| --- | --- |
| `rowExpansion` | `"single"` 只展开一行，`"multiple"` 允许同时展开多行，省略即关闭。点击行首加号展开，减号收起。记录离开当前页后收起。 |
| `renderExpandedRow` | 可传入 `row => ReactNode` 自定义内容。默认展示 `row.details` 和字段值。用户在列设置中收起的列仍可看详情，字段定义中标为 `hidden` 的列不进入默认详情。 |
| `summary` | `scope` 取 `"page"`、`"filtered"` 或 `"both"`。用 `fields` 指定要累加的数值或金额字段，空数组只统计条数。可用 `groupBy` 分组。 |
| `summary.allowToggle` | 设为 `true` 时，用户可在表格工具栏勾选「显示合计」。省略时沿用已有固定展示方式。 |
| `summary.defaultEnabled` | 允许用户开关时决定初始状态，默认开启。关闭后不计算页内合计，也不向服务端请求筛选合计。可用 `onSummaryEnabledChange(enabled)` 接收切换结果。 |
| `formatRules` | 规则数组。用 `field`、`operator` 和 `value` 确定条件，`color`、`backgroundColor` 决定配色。默认仅高亮命中的单元格，`target: "row"` 应用于整行业务列。 |
| `allowMultiSort` | 设为 `true` 后，通过「多字段排序」增删排序字段、切换方向和调整优先级。点击列标题可切回该列单独排序。 |

以下示例先按订单状态升序，同一状态下按实付金额降序。工作台中的「复制当前配置」会带上排序顺序、规则、合计范围及展开设置。

```tsx
import { BusinessTable, type TableField, type TableRecord } from "./uiComponents/BusinessTable";

const fields: TableField[] = [
  { key: "id", label: "订单号", type: "text", readonly: true },
  { key: "state", label: "订单状态", type: "select", options: ["待发货", "已发货"] },
  { key: "paid", label: "实付金额", type: "money" },
];

export function Orders({ rows }: { rows: TableRecord[] }) {
  return <BusinessTable fields={fields} rows={rows} rowExpansion="multiple"
    summary={{ scope: "both", fields: ["paid"], allowToggle: true, defaultEnabled: false }}
    formatRules={[{ field: "state", operator: "eq", value: "待发货",
      color: "#9a3412", backgroundColor: "#ffedd5" }]}
    allowMultiSort defaultQuery={{
      sort: { key: "state", direction: "asc" },
      thenBy: [{ key: "paid", direction: "desc" }],
    }} />;
}
```

- 可以给记录增加 `details: { 出库点: "上海二仓", 订单备注: "请加固书角" }`。这些补充信息仅用于展开展示，不计入分页、勾选、合计和 Excel。自定义渲染函数由业务项目传入。
- 数值和日期可使用 `gt`、`gte`、`lt`、`lte`，文本可使用 `contains`，所有字段支持 `eq`、`neq`。空值跳过匹配。同一范围内先匹配的规则优先，单元格优先于整行。
- 合计使用全部符合条件的业务行或当前页业务行，勾选不会改变合计。分组金额必须采用相同单位。财务示例按 `currency` 分组，收入与支出均为正数，结果是发生额。优先级、百分比等字段默认不累加。
- `query.sort` 保留原来的主排序，`query.thenBy` 按优先级存储次级排序。启用筛选记忆时二者一并保存。关闭多字段排序后只使用主排序。

### C 可编辑工作表的列顺序

拖动未固定的业务列表头时，相邻列会让位。也可聚焦可移动表头，按左右方向键调整。勾选框、行号、记录主编号和操作列锁定顺序。暂时固定或隐藏的列保留原槽位。要移动已固定列，先在列设置中解除固定。

| 参数 | 用法 |
| --- | --- |
| `allowColumnMove` | 默认开启鼠标、触屏和键盘换位。 |
| `animateColumnMove / columnMoveDuration` | 默认开启动画，时长 180 ms。设置面板提供 80–400 ms 的滑块，系统偏好减少动态效果时取消过渡。 |
| `defaultColumnOrder` | 指定可移动列的初始次序，例如 `["field:state", "field:title", "__attachments"]`。业务字段使用 `field:` 加字段键，附件使用 `__attachments`。其余业务列按字段定义顺序排列。 |
| `columnOrder / onColumnOrderChange` | 调用方可单独接管顺序。受控 `columnOrder` 优先于 `columnLayout.order`。工作台按场景保留列序，复制时写入 `defaultColumnLayout.order`。 |

### C 可编辑工作表的 Excel 式编辑

在「C · 可编辑工作表 → 表格设置 → Excel 式编辑」调整参数。演示默认手动保存，保存后点击「复制当前配置」会带上编辑参数和已保存数据。关闭功能后恢复双击单格即时提交。A 管理表格不读取这些参数。

```tsx
import { WorksheetTable, type WorksheetEditing } from "./uiComponents/WorksheetTable";

const editing: WorksheetEditing = {
  saveMode: "manual",
  frozenRows: 1,
  frozenColumns: 2,
  rangeSelection: true,
  selectionSum: false,
  clipboard: true,
  fillHandle: true,
  batchEdit: true,
  continuousEdit: true,
  undoRedo: true,
  highlightChanges: true,
};

// fields 和 records 使用本页前文的字段、记录结构
<WorksheetTable fields={fields} defaultRows={records} sheetEditing={editing} />
```

传入 `sheetEditing={{}}` 即可开启手动保存和基础编辑工具。省略 `sheetEditing` 时保持旧版单格即时提交。填充和批量修改需要区域选择。

| 参数 | 默认值 | 使用方法 |
| --- | --- | --- |
| `saveMode` | `"manual"` | 「保存全部」一次提交所有页的草稿，或选 `"auto"` 延迟保存。自动模式也可立即保存。 |
| `delayMs` | `1000` | 自动模式下在最后一次修改后等待 200 至 30000 毫秒。打开下一个编辑器时暂停倒计时。 |
| `rangeSelection` | `true` | 按住左键拖动，或按 Shift 点击另一个单元格，选择矩形区域。Esc 清除选区。 |
| `selectionSum` | 省略时隐藏 | 传 `false` 显示「选区求和」开关，传 `true` 则默认开启。只对选区内的数字列和金额列分别求和，包含已结束编辑的未保存修改。可用 `onSelectionSumChange(enabled)` 接收切换结果。 |
| `sumGroupBy` | 跟随 `summary.groupBy` | 分组求和的字段键。例如多币种表格传入 `"currency"`，可分别查看各币种金额。选区求和独立于当前页和筛选结果合计。 |
| `clipboard` | `true` | Ctrl+C 复制，Ctrl+V 粘贴。支持制表符、换行和引号。单个值会写入整个选区，多行多列从左上角开始。 |
| `fillHandle` | `true` | 拖动选区右下角，沿水平或垂直方向重复填充源值。不会自动推算序列。 |
| `batchEdit` | `true` | 在「输入统一值」中填写内容，点击「批量修改」应用至整个选区。 |
| `continuousEdit` | `true` | 双击编辑后按 Enter 提交并下移。关闭后回车提交停在原处。Tab、Shift+Tab 和方向键保留网格导航行为。 |
| `undoRedo` | `true` | Ctrl+Z 撤销，Ctrl+Y 或 Ctrl+Shift+Z 重做。支持 Mac 的 Command 键。保留最近 50 步，一次区域操作计为一步。已保存的操作撤销后产生新草稿，需再次保存。 |
| `highlightChanges`、`dirtyColor` | `true`、跟随主题 | 未保存的单元格带色块和左侧标记，可通过 `dirtyColor` 指定 CSS 背景色。 |
| `frozenRows`、`frozenColumns` | `0`、`0` | 按当前页或当前加载结果冻结开头的业务行和可见字段列。编号列计入列数，勾选框和行号不计入。与列设置中已有的固定项共同生效，空间不足时减少冻结数量。 |

**草稿与权限**

- 选区跟随显示顺序，不包含勾选框、附件、操作列和展开详情。粘贴不会新增记录，不跨出已加载的行和可见字段。编号、计算列、只读和脱敏列不允许写入。任何一格无效则拒绝本次区域操作，保留之前的修改。
- `permissions.edit` 关闭时无法修改。`permissions.batch` 关闭时一次只能保存一个单元格。复制只读取已经过权限处理的展示值。以公式符号开头的文本复制时会加单引号。
- 切换页码和筛选条件会保留未保存草稿。筛选和排序沿用已保存数据，结束单元格编辑后，工作表、页内合计、本地筛选合计、选区求和及 Excel 预览同步显示校验通过的草稿。服务端筛选合计仍使用接口返回的已保存结果。保存或放弃修改后再导出文件、导入或执行其他写操作。放弃修改会清空当前编辑历史。
- 草稿只保存在当前组件会话中。刷新或关闭页面时会请求浏览器提醒。项目内路由、替换数据集或切换角色时，请用 `onSheetPendingChange(pending)` 记录状态，在卸载前提醒用户处理草稿。切换业务对象时为表格使用不同的 React `key`。

**接口和重试**

本地模式支持 `defaultRows` 或受控的 `rows` 与 `onRowsChange`。服务端模式继续调用 `source.save({ type: "update", records }, context)`。同一行多次修改合并为一条记录，`context.worksheetFields` 按编号给出实际修改的字段键。开启 `workflow.versionCheck` 时，`context.versions` 提供原始版本。后端应校验字段权限、行权限和版本，只更新相应字段，并返回最新版本供下次加载。

整批成功可以直接返回，整批失败时拒绝 Promise，界面会保留草稿供手动重试。支持部分成功的接口可以返回 `{ succeeded: ["A01"], failed: [{ id: "A02", message: "服务繁忙" }] }`。此时移除已成功记录的草稿，清空跨行的撤销历史，仅保留未成功的行。版本冲突时选择「返回查看」保留草稿，选择「重新加载」放弃草稿并刷新数据。

## Excel、PDF 和大数据

A 管理表格与 C 可编辑工作表使用相同参数。在「表格设置 → Excel 与大数据」中配置后，点击「复制当前配置」即可带走这些参数。可勾选「体验 1000 条演示数据」查看滚动加载和后台任务。该数据集单独存放，复制时会包含这 1000 条记录。

```tsx
<BusinessTable
  fields={fields}
  defaultRows={records}
  allowExcel
  excelOptions={{
    duplicatePolicy: "skip", manualMapping: true, failureReport: true,
    maxImportMB: 5, maxImportRows: 5000,
    fileName: "订单明细", exportFields: ["id", "name", "qty", "paid"],
    includeTotals: true, totalFields: ["qty", "paid"], styleTotals: false,
    allowInlinePreview: true, defaultInlinePreview: false,
    taskCenter: true, backgroundThreshold: 1000, pdf: true,
  }}
  virtualScroll={{ height: 420, blockSize: 100 }}
/>
```

### 导入 .xlsx

- 读取第一个工作表的首行列名，最多 256 列。默认限制 5 MB、5000 行数据。可分别设置为 0.1 至 50 MB、1 至 100000 行。ExcelJS 在独立 Worker 中解析文件，行数在解析工作簿后检查。大文件仍需要足够的浏览器内存。
- 先按字段标题和字段键自动匹配，忽略大小写、空白、连字符和下划线。遇到重名表头可按列序号手动选择。编号与必填列必须匹配，同一列只能分配一次。关闭 `manualMapping` 后可下载模板按标准格式导入。
- 默认 `skip` 保留文件内首条有效记录，跳过已存在编号。`overwrite` 要求编辑权限，采用最后一条有效记录，只更新已映射的可写字段，映射列中的空白会清空对应值。保留附件与未映射数据，禁止覆盖回收站编号。`abort` 在发现重复编号时禁止整批提交。
- 导入预览列出前 5 条有效记录和前 50 条跳过原因。`failureReport` 默认开启，可下载全部失败行、原始行号和原因。公式和特殊单元格会标记为错误，请先转成值。确认前可取消读取、校验和生成文件。确认后等待写入结果，避免把已提交的数据误报为取消。

### 导出与下载任务

表格工具栏的「预览 Excel」可以直接在分页或加载栏下方展开工作表。预览跟随当前筛选和排序，可切换到「仅看已勾选记录」。点击「导出设置」会沿用预览的记录范围。预览独立翻页，不影响上方表格。C 可编辑工作表在编辑期间保留预览，保存失败后仍可查看草稿。使用本地数据时，保存工作表会保留「仅看已勾选记录」预览中的勾选项。

`excelOptions.allowInlinePreview` 默认开启，设为 `false` 可隐藏表格上的预览入口。`defaultInlinePreview` 默认关闭，`onInlinePreviewChange(open)` 可接收展开状态。预览需要 Excel 导出权限。远程模式需要实现 `source.exportFile`，预览只读取当前已加载的记录，不会自动请求导出。

- 默认导出全部符合筛选条件的记录，可改为仅导出勾选记录。`exportFields` 使用字段键，省略时包含全部获准导出的字段。文件名和列可在导出窗口临时调整。隐藏权限、脱敏规则同样用于本地 Excel、PDF 和打印。附件原件单独下载。
- A 管理表格和 C 可编辑工作表都可在导出窗口勾选「Excel 末尾添加合计行」。`excelOptions.includeTotals` 默认跟随表格合计的显示状态，`totalFields` 默认沿用 `summary.fields`。用户可为本次导出单独勾选数值列，全部取消时仅统计记录条数。电商示例默认合计数量和实付金额，单价可另选。在字段上设置 `totalLabel` 可自定义「总数量」「总金额」等标题。
- 「启用合计行样式」默认关闭，合计值沿用明细列的数字格式，保留原表头。勾选后合计行使用浅绿色底色、粗体、加高行和自适应列宽，并显示配置的 `totalLabel`。在组件中设置 `excelOptions.styleTotals` 可改变默认值。导出窗口里的修改只影响本次导出。
- 导出窗口下方的「Excel 预览」按每页 5 条展示明细，带列字母、工作表行号和横向滚动条。切换导出范围、字段或样式时同步更新。网格最多预览前 5 组合计，实际导出包含所有组。仅有导出权限的字段不会在预览中显示原文。服务端分页时仅预览已加载的明细，合计行展示样式示意。
- 本地预览、直接导出和后台导出都按实际导出范围合计，跨页筛选时包含所有匹配记录。只有本次导出且允许汇总的数字和金额列可选。`totalGroupBy` 默认沿用 `summary.groupBy`，例如按币种分别合计。分组字段未导出或无权读取时停用合计，避免混算。合计值保存为导出时的数字，修改 Excel 明细后不会自动重算。本组件重新导入时会跳过保留了 `_BusinessTableTotals` 命名标记的合计行。
- `taskCenter` 默认开启。达到 `backgroundThreshold`（默认 1000 条）时自动进入后台，小批量 Excel 也可手动选择后台导出。可查看进度、取消任务、再次下载或清理记录。每次处理一个任务，表格实例在内存中保留最近 5 个任务。关闭弹窗后任务继续，刷新、卸载、切换用户权限或停用任务中心会释放任务。
- `pdf` 默认开启。直接下载的 PDF 按 A4 横向分组分页，使用浏览器字体绘制为图片，文字无法选中。需要文本版时可从「打印预览」另存为 PDF。仅当导出范围内数据已全部加载时提供本地打印预览，避免打印残缺的服务端结果。

### 虚拟滚动与后端适配

省略 `virtualScroll` 使用原有分页。传入 `{}` 开启虚拟滚动，默认高度 420 像素，每批 100 条。高度范围 180 至 1200 像素，每批 1 至 1000 条。滚动到底部或点击「加载下一批」追加记录，失败时可原位重试。已加载数据保留在内存中，表格仅渲染可视区和附近行。筛选结果合计与已加载合计分别计算。

在项目 API 层实现 `TableSource` 即可连接 C#、Java、Go、PHP、Node.js 等后端。以下方法由调用方映射至自己的 HTTP 接口。

| 方法 | 接口约定 |
| --- | --- |
| `load(query, signal, summary)` | 分块时从 `page: 1` 开始，`pageSize` 为每批条数。返回当前块的 `rows` 和筛选总数 `total`，按稳定顺序分页，排序值相同时用唯一编号打破平局。查询变化时旧请求会取消。 |
| `inspectImport(ids, signal)` | 返回所有已占用的编号及其 `version`、`deletedAt`，包含未加载记录。省略时预检仅覆盖已加载数据。 |
| `importExcel(records, context)` | 接收可写字段和 `importPolicy`、`overwriteIds`，开启版本校验后还会传入 `versions`。服务端需在事务内重新鉴权、查重、核对版本，保留未提交字段，整批失败时拒绝请求。远程覆盖需要同时实现本方法和 `inspectImport`。其他策略可兼容 `save`。 |
| `exportFile(conditions, selectedIds, request)` | 接收不带分页的查询条件，以及 `format`、`fileName`、`fields`。返回最终文件的 `Blob`。适配器可创建远端任务并轮询，用 `request.onProgress(百分比)` 通知界面，把 `request.signal` 传给请求。后端持续运行的任务需要适配器另行调用取消接口。服务端应按当前用户重新核对权限和脱敏规则。 |

## 接入服务端

给 `source.load(query, signal, summary?)` 传入稳定的实现并响应取消信号，返回 `{rows, total}`。页码从 1 开始，`total` 为应用全部筛选后的总条数。可选的 `scopes` 和 `statusCounts` 用于跨页分类和状态计数。筛选的范围包含上下界。

原来的双参数实现仍然可用。启用筛选合计时，第三个参数提供合计配置。通过项目 API 层向 C#、Java、Go、PHP 或 Node.js 服务传递 `{ query, summary }`，`signal` 用于取消请求。后端应只接受允许的字段和排序方向，在分页前完成筛选、分组合计及多字段排序。排序值相同时按唯一编号保持稳定顺序。

例如，按币种统计全部匹配记录的发生额时，第三个参数为 `{ scope: "both", fields: ["amount"], groupBy: "currency" }`。下例每页一条，共两条，返回的合计覆盖两个币种。

```json
{
  "rows": [{ "id": "FIN-01", "values": { "currency": "CNY", "amount": 100 } }],
  "total": 2,
  "summary": [
    { "group": "CNY", "count": 1, "sums": { "amount": 100 } },
    { "group": "USD", "count": 1, "sums": { "amount": 30 } }
  ]
}
```

无分组时返回一个不带 `group` 的合计对象组成的数组。当前页合计始终由组件计算。服务端未返回筛选合计时，界面提示缺失，不会以本页金额代替全部金额。

`source.save(change)` 收到创建、修改、导入的记录或待删除编号；保存成功后组件重新请求当前页。附件可以携带本地 `File`，由调用方上传，随后在加载结果中返回持久化的附件地址。后端应按记录校验权限、编号唯一性与批量变更，在写入失败时拒绝 Promise，界面会保留可重试的内容。

服务端模式优先使用 `source.exportFile`。勾选 Excel 合计后，`request.totals` 包含求和字段 `fields`、可选分组字段 `groupBy` 和样式开关 `styled`，例如 `{ fields: ["qty", "paid"], styled: false }`。后端需要按授权后的筛选条件或所选编号计算合计，按 `styled` 决定是否突出显示合计行。未勾选合计或导出 PDF 时省略该参数。

兼容旧接口 `source.exportExcel(conditions, selectedIds?, permissions?)`，由旧接口自行管理文件名、字段和下载，不提供合计选项、新任务中心及 PDF 操作。两者均未提供时禁用服务端导出，避免只导出当前页。
