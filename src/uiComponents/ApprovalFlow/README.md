# 审批流程

调试入口 `/approval-flow`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

调试时切换当前审批人来体验会签及或签。审批人字符串是模拟标识，真实身份、权限、并发版本与流程状态必须由服务端核验。

```tsx
import { ApprovalFlow } from "./uiComponents/ApprovalFlow";

export default function Example() {
  return (
    <ApprovalFlow
      items={[
        { id: "1", name: "部门复核", people: ["李静", "林晨"], mode: "会签", passed: [] },
        { id: "2", name: "财务审批", people: ["王敏", "陈丹"], mode: "或签", passed: [] },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface ApprovalFlowItem {
  id: string;
  name: string;
  people: string[];
  mode: string;
  passed: string[];
  rejected?: string;
  history?: string[];
}
```

- `actor` 当前审批人，默认 `李静`。切换时清空未提交的意见和转交对象。本地演示保留已完成的会签记录。接入 `save` 后切换审批人会重建数据面板，应提供最新的 `items` 或 `load`。
- `scopeKey` 用于区分实际账号和审批单，例如 `scopeKey={JSON.stringify([userId, approvalId])}`，同名用户也应使用不同的标识。
- `transfer` 允许转交，默认 `true`
- `emptyText` 默认显示「暂无审批记录」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
