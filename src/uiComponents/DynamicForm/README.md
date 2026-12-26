# 动态表单

调试入口 `/dynamic-form`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

必填、数字、日期和邮箱使用浏览器校验。visibleWhen 根据另一字段值控制显隐。save 接收字段快照，业务层按可见性提取提交值。敏感数据关闭草稿，多表单请分别指定 draftKey。

```tsx
import { DynamicForm } from "./uiComponents/DynamicForm";

export default function Example({ userId, applicationId }: { userId: string; applicationId: string }) {
  return (
    <DynamicForm
      scopeKey={JSON.stringify([userId, applicationId])}
      draftKey="purchase"
      items={[
        { id: "name", label: "申请人", required: true, value: "" },
        { id: "type", label: "申请类型", options: ["个人", "企业"], value: "个人" },
        { id: "company", label: "企业名称", visibleWhen: { field: "type", equals: "企业" }, required: true },
        { id: "amount", label: "申请金额", kind: "number", required: true },
      ]}
    />
  );
}
```

## 数据及参数

```ts
interface DynamicFormItem { id:string;label:string;kind?:string;required?:boolean;options?:string[];value?:string;visibleWhen?:{field:string;equals:string};extra?:boolean }
scopeKey?:string | number
draftKey?:string
```

- `scopeKey` 标识当前账号和业务对象。标识或 `load` 引用变化时重建表单。保持同一对象的读取函数稳定，切换前保存需要保留的输入。
- `draft` 启用草稿，默认 `true`。有 `scopeKey` 时，按该标识和 `draftKey` 在当前标签页保存。同一对象有多个表单时分别指定 `draftKey`。敏感表单可设 `draft={false}`。
- 仅提供 `draftKey` 时仍直接使用该存储键，调用方须保证不同账号和对象的键唯一。两种标识都缺省时，草稿只在当前实例有效，离开后失效。旧默认键 `rc.application` 的内容不会被自动读取、迁移或删除。
- `custom` 允许增减附加项，默认 `true`
- `submitText` 提交按钮，默认 `提交申请`
- `emptyText` 默认显示「尚未配置表单字段」。
- 通过 `save` 和 `check` 接入写入和核对。核对时建议返回 `{ requestId, rows }`，表单将采用服务端修正后的字段和附加项。兼容布尔回执，详见[共享面板的恢复方式](../../shared/records/README.md#已提交但没有收到回执)。

## 复现切换与回执丢失

在 `/dynamic-form` 的预览中开启「模拟账号与回执」。甲、乙使用相同字段和独立的[模拟数据源](../../pages/DynamicFormShowcase/mock.ts)。保存甲的草稿后切换到乙，恢复操作只会读取乙自己的草稿。模拟开关、账号和回执记录仅用于调试，不随「复制组件」进入业务代码。

在「网络与异常模拟」给「保存数据」设置一次「执行后丢失回执」。填写申请金额，给申请人加上首尾空格并提交。选择「仍在处理」后核对应保留输入，改选「返回正式记录」再核对应显示去掉首尾空格的名字，写入次数仅增加一次。「确认后重新读取」用于模拟只返回布尔值的旧接口。
