# 业务表格的字段管理与授权

A 管理表格和 C 可编辑工作表共用一套实现。旧项目省略 `governance` 即沿用原有 `permissions`。调试页默认启用第七阶段，以超级管理员进入。身份切换器只在调试页提供。

## 本地演示

1. 进入「表格设置 → 字段管理与授权」，选择林岚（超级管理员）。在表格上方打开「字段管理」，可修改单价的显示名，或新增标识为 `reviewState` 的下拉字段，填入「待确认，已确认」，默认值设为「待确认」，按需补填已有空值。
2. 在「授权管理 → 新增授权」选择「编辑字段值」「单价（元）」和白露。限定记录时填写订单号，留空表示整列。将分钟清零，秒设为 30，填写原因并授权。
3. 切换到白露查看该列。周航与白露的角色相同，授权互不通用。到期后重新计算字段权限，其他独立授权照常生效。编辑表单在权限变化时暂停提交。工作表保留未保存内容，失权的值不再渲染。关闭表单、放弃修改、切换身份或卸载页面会丢弃草稿。
4. 普通员工、主管和管理员也可申请权限。只有超级管理员可以直接放权、批准申请、调整期限和撤销。批量授权生成多条独立记录。撤销只影响所选记录，不会删除角色基础权限。
5. 应急授权由超级管理员预设一名主负责人，可另选一名备用人。先激活者占用该次授权，只有激活者获得权限。双人复核开启时需两名不同的管理员或超级管理员确认，主备人员均不能复核。已要求复核的授权不会因关闭开关免审。应急期限从最后一次复核通过时起算，免复核时从激活时起算。

Mock 只保存于当前页面内存。调试页按分类和样本数据集隔离，A、C 共用同一数据集的字段和授权。刷新会清空模拟记录。本地应急确认是交互演示，不校验真实身份。

## 在项目中使用

```tsx
import { BusinessTable, type TableGovernance } from "./uiComponents/BusinessTable";

const owner = { id: "u1", name: "林岚", role: "超级管理员" } as const;
const config: TableGovernance = {
  tableId: "orders",
  user: owner,
  users: [owner, { id: "u2", name: "白露", role: "普通员工" }],
  reminderSeconds: 60,
  features: {
    roles: true, direct: true, edit: true, financial: true, record: true,
    timed: true, scheduled: true, adjust: true, revoke: true, reason: true,
    countdown: true, reminder: true, history: true, notices: true,
    add: true, rename: true, configure: true, backfill: true,
    requests: true, approval: true
  }
};

export default function Orders() {
  return <BusinessTable
    governance={config}
    fields={[{ key: "price", label: "单价", type: "money", min: 0 }]}
    defaultRows={[{ id: "O-001", values: { price: 128 } }]}
  />;
}
```

接入应用身份时替换 `user`，保留稳定的 `tableId` 和用户 ID。表格自行维护本地状态，或传入 `governanceState` 与 `onGovernanceChange` 受控保存。提供 `onFieldsChange` 时需将回调返回的完整字段数组回传到 `fields`。数据受控时，类型变更和历史补填还会调用 `onRowsChange`。复制示例携带当前字段、模拟用户和功能配置，排除待审批请求、授权记录、日志和接口实例。

## 开关

`governance.features` 中每个开关独立设置，省略视为关闭。授权必须同时满足授权渠道、权限种类、字段范围和期限条件。

| 开关 | 作用 |
| --- | --- |
| `roles` | 开启角色限制。管理员可管理普通字段，金额默认仅超级管理员可改，普通员工默认只读并隐藏金额。关闭后数据权限回到传入的基础配置。 |
| `add`、`rename`、`configure`、`changeType`、`backfill`、`archive`、`restore` | 字段新增、改名、修改规则、类型转换、历史补填、归档和恢复。标识不可改，编号、只读列和计算列受保护。被业务操作、筛选或计算列引用的字段不能直接归档或改类型。 |
| `grantAdd`、`grantRename`、`grantConfigure`、`grantArchive`、`grantRestore` | 对应的字段管理能力是否允许授予他人。还需开启该能力自身的开关。 |
| `direct`、`bulk`、`reason` | 指定用户授权、一次选择多位用户、必填原因。 |
| `edit`、`view`、`export`、`record`、`financial` | 编辑字段值、显示原文、导出字段、仅限所列记录编辑、金额例外授权。金额包括 money 类型和标有 financial 的数字列。授予编辑不附带导出、删除、附件或再授权权限。 |
| `permanent`、`timed`、`scheduled`、`adjust`、`revoke` | 长期、按时长、指定起止、调整到期时间和立即撤销。时长各单位可组合，年月按日历计算，月末自动收敛。开始时刻包含在内，结束时刻不包含在内。 |
| `emergency`、`backup`、`verification`、`dual` | 应急预授权、备用人员、激活确认和双人复核。 |
| `requests`、`approval`、`history`、`notices` | 申请、处理申请、记录并展示日志、显示变更通知。Mock 日志最多保留 1000 条。 |
| `countdown`、`reminder`、`sync` | 倒计时、提前提醒、远端定时同步。提醒提前量由 reminderSeconds 指定。syncSeconds 默认 30 秒，最低 5 秒。计时和提交检查独立于提醒开关。 |

关闭权限种类或期限会暂停相关授权，重新开启后只有仍在有效期内的授权才可恢复。若需永久收回，请撤销。关闭整个模块会回到原有权限配置，请先确认基础权限范围。

## 接入后端

两个组件入口都导出 `createGovernanceAdapter`。使用稳定的接口实例，例如在模块内定义以下常量。

```ts
import { createGovernanceAdapter } from "./uiComponents/BusinessTable";

const adapter = createGovernanceAdapter("/api/tables");
const remoteConfig = { ...config, adapter, features: { ...config.features, sync: true } };
```

将 `remoteConfig` 传给 `governance`，业务数据通过 `source` 读取、保存。远端表格开启授权后必须提供适配器。按字段导出使用 `source.exportFile`。也可以实现 `GovernanceAdapter.load` 和 `execute`，对接已有 API 层。接口传输 JSON，可使用 C#、Java、Go、PHP、Node.js 等实现。

- GET `/api/tables/{tableId}/governance` 返回当前登录用户的 `GovernanceSnapshot`。
- POST 同一路径接收 `GovernanceCommand`，成功后返回最新快照。失败返回非 2xx 和 `{"message":"失败原因"}`。
- 快照包含 `serverTime`（Unix 毫秒）、`user`、可见的 `users`、基础 `permissions`、字段 `fields` 和 `state`。状态包含 `tableId`、`grants`、`log` 和可选 `notice`。函数不通过 JSON 下发，计算列根据 key 关联本地 derive。完整类型见同目录 governance.ts。
- 关闭定时同步后仍会首次加载、应用操作响应并按已知到期时间收回权限。其他用户的撤销或新授权需下一次同步方能在页面反映。

以下请求表示只给 u2 修改订单 O-001 单价的权限，时长 10 分钟。

```json
{
  "type": "grant",
  "input": {
    "users": ["u2"], "right": "edit", "field": "price", "rows": ["O-001"],
    "mode": "timed", "duration": { "minutes": 10 }, "reason": "核对异常订单"
  }
}
```

服务端从登录会话获取操作者，按业务表、用户、字段、记录和服务端时间判权。前端开关、角色、确认框和客户端时间不能作为服务端授权依据。后端要在查询、写入、导入、导出和文件下载时重新检查权限，裁剪不可见数据。应急二次验证、审批人去重、授权与撤销、字段迁移和日志持久化由后端在事务中完成。
