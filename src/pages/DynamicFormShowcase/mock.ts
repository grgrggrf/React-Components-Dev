import type { Operation } from "../../shared/records/Panel";
import type { DynamicFormItem, DynamicFormProps } from "../../uiComponents/DynamicForm";

/** 每个演示账号独立保存正式记录和回执。网络模拟器可以在写入后丢弃响应。 */
export function createFormAccount(name: string, initial: NonNullable<DynamicFormProps["load"]>) {
  const receipts = new Map<string, DynamicFormItem[]>();
  let current: DynamicFormItem[] | undefined;
  return {
    get writes() {
      return receipts.size;
    },
    async load(signal: AbortSignal) {
      signal.throwIfAborted();
      if (current) return current;
      const fields = await initial(signal);
      return fields.map((field) => field.id === "name" ? { ...field, value: name } : field);
    },
    async save(next: DynamicFormItem[], { requestId, signal }: Operation) {
      signal.throwIfAborted();
      const receipt = receipts.get(requestId);
      if (receipt) return receipt;
      current = next.map((field) => ({ ...field, value: field.value?.trim() }));
      receipts.set(requestId, current);
      return current;
    },
    async check({ requestId, signal }: Operation) {
      signal.throwIfAborted();
      const rows = receipts.get(requestId);
      return rows ? { requestId, rows } : "missing" as const;
    },
  };
}
