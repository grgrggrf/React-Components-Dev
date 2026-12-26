import { useMemo, useState } from "react";
import { Segmented, Select, Switch } from "antd";
import { DynamicForm, type DynamicFormProps } from "../../uiComponents/DynamicForm";
import { Studio } from "../../components/Studio";
import { useWorkbenchText } from "../../components/WorkbenchLanguage/text";
import { createFormAccount } from "./mock";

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
      render={(props) => <Preview {...props} />}
    />
  );
}

function Preview(props: DynamicFormProps) {
  const t = useWorkbenchText();
  const [simulate, setSimulate] = useState(false);
  return (
    <div className="grid min-w-0 gap-4">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        <Switch aria-label={t("模拟账号与回执")} checked={simulate} onChange={setSimulate} />
        {t("模拟账号与回执")}
      </label>
      {simulate ? <AccountForm {...props} /> : <DynamicForm {...props} />}
    </div>
  );
}

function AccountForm({ load, items, ...props }: DynamicFormProps) {
  const t = useWorkbenchText();
  const [account, setAccount] = useState<"A" | "B">("A");
  const [mode, setMode] = useState<"rows" | "confirm" | "pending">("rows");
  const [writes, setWrites] = useState({ A: 0, B: 0 });
  const accounts = useMemo(() => {
    const initial = load ?? (async () => items ?? []);
    return { A: createFormAccount("林沐", initial), B: createFormAccount("周言", initial) };
  }, [load, items]);
  const source = accounts[account];
  return (
    <>
      <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-app-border p-3 text-sm">
        <Segmented<typeof account>
          aria-label={t("模拟账号")}
          value={account}
          options={[{ value: "A", label: t("账号甲") }, { value: "B", label: t("账号乙") }]}
          onChange={setAccount}
        />
        <Select<typeof mode>
          className="max-w-full min-w-40"
          aria-label={t("核对方式")}
          value={mode}
          onChange={setMode}
          options={[
            { value: "rows", label: t("返回正式记录") },
            { value: "confirm", label: t("确认后重新读取") },
            { value: "pending", label: t("仍在处理") },
          ]}
        />
        <span aria-live="polite">{t("本账号写入次数")} {writes[account]}</span>
        <p className="w-full text-app-secondary">
          {t("切换前请保存草稿。在网络与异常模拟中选择保存数据、执行后丢失回执。核对成功后会去掉输入首尾空格。")}
        </p>
      </div>
      <DynamicForm
        {...props}
        scopeKey={"workbench.form." + account}
        load={source.load}
        save={async (next, operation) => {
          const result = await source.save(next, operation);
          const writeCount = source.writes;
          setWrites((counts) => ({ ...counts, [account]: writeCount }));
          return result;
        }}
        check={async (operation) => {
          const receipt = await source.check(operation);
          if (receipt === "missing") return receipt;
          if (mode === "pending") return "pending";
          return mode === "confirm" ? true : receipt;
        }}
      />
    </>
  );
}
