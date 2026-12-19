import { DynamicForm } from "../../uiComponents/DynamicForm";
import { Studio } from "../../components/Studio";
export default function DynamicFormShowcase() {
  return (
    <Studio
      name="DynamicForm"
      title="动态表单"
      emptyText="尚未配置表单字段"
      items={[
        { id: "name", label: "申请人", required: true, value: "" },
        { id: "type", label: "申请类型", options: ["个人", "企业"], value: "个人" },
        { id: "company", label: "企业名称", visibleWhen: { field: "type", equals: "企业" }, required: true },
        { id: "amount", label: "申请金额", kind: "number", required: true },
      ]}
      defaults={{ draft: true, custom: true, submitText: "提交申请" }}
      controls={[
        { key: "draft", label: "启用草稿" },
        { key: "custom", label: "允许增减附加项" },
        { key: "submitText", label: "提交按钮" },
      ]}
      render={(props) => <DynamicForm {...props} />}
    />
  );
}
