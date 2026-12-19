import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { debounce } from "../../utils/debounce/debounce";

// 输入过程只更新当前控件。外部重置或卸载时，丢弃旧值，避免覆盖新的表格配置。
export function useDebouncedDraft<T extends number | string>(value: T, commit: (next: T) => void, wait: number) {
  const [draft, setDraft] = useState<{ base: T; next: T }>();
  const latest = useRef(commit);
  useLayoutEffect(() => { latest.current = commit; }, [commit]);
  const submit = useMemo(() => debounce((apply: () => void) => apply(), wait), [wait]);
  useLayoutEffect(() => () => submit.cancel(), [submit, value]);
  if (draft && draft.base !== value) setDraft(undefined);

  function update(next: T, composing = false) {
    setDraft({ base: value, next });
    if (composing) submit.cancel();
    else submit(() => {
      setDraft(undefined);
      // 快速调回原值时，上一次更新可能仍在排队，最后一次提交也必须送达。
      latest.current(next);
    });
  }
  function flush() {
    submit.flush();
    submit.cancel();
  }
  return { current: draft?.next ?? value, update, flush, cancel: submit.cancel };
}
