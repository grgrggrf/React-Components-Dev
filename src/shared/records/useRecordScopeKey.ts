import { useState } from "react";
import { isEqual } from "es-toolkit";
import type { RecordsProps } from "./Panel";

/** 在渲染新对象之前重建整个编辑区，包括 Panel 上层的输入、选中项和文件队列。 */
export function useRecordScopeKey({ scopeKey, load, items }: RecordsProps<unknown>) {
  // 未指定业务标识的本地用法，以初始数据区分对象，内容相同的内联数组不重置输入。
  const seed = !load && scopeKey === undefined ? items : undefined;
  const [session, setSession] = useState({ scopeKey, load, seed, version: 0 });
  if (
    !Object.is(scopeKey, session.scopeKey) ||
    load !== session.load ||
    (seed !== session.seed && !isEqual(seed, session.seed))
  ) {
    const version = session.version + 1;
    setSession({ scopeKey, load, seed, version });
    return version;
  }
  return session.version;
}
