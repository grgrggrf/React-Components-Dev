# 动态表单

调试入口 `/dynamic-form`。保留本目录及[共享数据面板与接入约定](../../shared/records/README.md)所列的依赖。

必填、数字、日期和邮箱使用浏览器校验。visibleWhen 根据另一字段值控制显隐。save 接收字段快照，业务层按可见性提取提交值。敏感数据关闭草稿，多表单请分别指定 draftKey。

```tsx
import { DynamicForm } from "./uiComponents/DynamicForm";

export default function Example() {
  return (
    <DynamicForm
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
draftKey?:string
```

- `draft` 启用草稿，默认 `true`
- `custom` 允许增减附加项，默认 `true`
- `submitText` 提交按钮，默认 `提交申请`
- `emptyText` 默认显示「尚未配置表单字段」。
- 通过 `save` 和 `check` 接入写入和核对。未配置时只在本地演示。
