import { createRecordId } from "../../shared/records/createRecordId";
import { useRef, useState } from "react";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface DynamicFormItem {
  id: string;
  label: string;
  kind?: string;
  required?: boolean;
  options?: string[];
  value?: string;
  visibleWhen?: { field: string; equals: string };
  extra?: boolean;
}
export interface DynamicFormProps extends EditableProps<DynamicFormItem> {
  draft?: boolean;
  custom?: boolean;
  submitText?: string;
  draftKey?: string;
}
export function DynamicForm(props: DynamicFormProps) {
  const session = useRecordScopeKey(props);
  return <DynamicFormView key={JSON.stringify([session, props.draftKey])} {...props} />;
}

function DynamicFormView(props: DynamicFormProps) {
  const { draft = true, custom = true, submitText = "提交申请", emptyText = "尚未配置表单字段" } = props;
  const [values, set] = useState<Record<string, string>>({});
  const [editedExtra, change] = useState<DynamicFormItem[]>();
  const [message, notice] = useState("");
  // 没有业务标识的表单无法辨认上一个账号，不能共用一个浏览器草稿。
  const localDraft = useRef<string | null>(null);
  const storageKey = props.scopeKey === undefined
    ? props.draftKey
    : JSON.stringify(["rc.application", props.scopeKey, props.draftKey]);
  return (
    <Panel<DynamicFormItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.id === "string" &&
        typeof item.label === "string" &&
        (!item.options || (Array.isArray(item.options) && item.options.every((v) => typeof v === "string")))
      }
    >
      {({ rows, commit }) => {
        const extra = editedExtra ?? rows.filter((row) => row.extra);
        const all = [...rows.filter((row) => !row.extra), ...extra].map((field) => ({
          ...field,
          value: values[field.id] ?? field.value ?? "",
        }));
        const visible = all.filter(
          (f) =>
            !f.visibleWhen ||
            all.some((v) => v.id === f.visibleWhen?.field && v.value === f.visibleWhen.equals),
        );
        function saveDraft() {
          try {
            const content = JSON.stringify({ values, extra });
            if (storageKey === undefined) {
              localDraft.current = content;
              notice("草稿仅保存在当前表单，离开后失效");
            } else {
              sessionStorage.setItem(storageKey, content);
              notice("草稿已保存在当前标签页");
            }
          } catch {
            notice("浏览器不允许保存草稿");
          }
        }
        function restore() {
          try {
            const content = storageKey === undefined ? localDraft.current : sessionStorage.getItem(storageKey);
            const data = JSON.parse(content ?? "null");
            if (
              !data ||
              !Array.isArray(data.extra) ||
              !data.extra.every(
                (v: DynamicFormItem) => typeof v?.id === "string" && typeof v.label === "string",
              ) ||
              !data.values ||
              Object.values(data.values).some((v) => typeof v !== "string")
            )
              throw new Error();
            set(data.values);
            change(data.extra.map(({ id, label }: DynamicFormItem) => ({ id, label, extra: true })));
            notice("已恢复草稿");
          } catch {
            notice("没有可用的草稿");
          }
        }
        return (
          <form
            className="rc-stack"
            onSubmit={(e) => {
              e.preventDefault();
              commit(all, () => {
                // 确认成功后直接显示最终快照，不能用编辑前的字段值盖住服务端修正。
                set({});
                change(undefined);
                notice("提交成功");
              });
            }}
          >
            <div className="rc-grid">
              {visible.map((f) => {
                const input = {
                  value: f.value,
                  required: f.required,
                  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
                    notice("");
                    set({ ...values, [f.id]: e.target.value });
                  },
                };
                return (
                  <div key={f.id}>
                    <label className="rc-stack">
                      {f.label}
                      {f.required ? " *" : ""}
                      {f.options ? (
                        <select {...input}>
                          <option value="">请选择</option>
                          {f.options.map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={["number", "email", "date"].includes(f.kind ?? "") ? f.kind : "text"}
                          step="any"
                          {...input}
                        />
                      )}
                    </label>
                    {f.extra && (
                      <button type="button" onClick={() => change(extra.filter((x) => x.id !== f.id))}>
                        删除附加项
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="rc-row">
              {custom && (
                <button
                  type="button"
                  onClick={() => change([...extra, { id: createRecordId(), label: "附加说明", extra: true }])}
                >
                  新增附加项
                </button>
              )}
              {draft && (
                <>
                  <button type="button" onClick={saveDraft}>
                    保存草稿
                  </button>
                  <button type="button" onClick={restore}>
                    恢复草稿
                  </button>
                </>
              )}
              <button className="rc-primary">{submitText}</button>
            </div>
            <span role="status">{message}</span>
          </form>
        );
      }}
    </Panel>
  );
}
