import { Component, createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { Button, Result } from "antd";
import { drafts, usePresets, type Restoration } from "./store";

interface Scope { path: string; label: string; applied?: Restoration; active?: boolean }
const Context = createContext<Scope>({ path: "", label: "" });
export const usePresetScope = () => useContext(Context);

class RestoreBoundary extends Component<{ children: ReactNode; path: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Result status="warning" title="当前版本无法恢复这份方案" subTitle="收藏仍然保留，可在我的收藏中复制原代码。"
      extra={<Button onClick={() => usePresets.setState(state => {
        const applied = { ...state.applied };
        delete applied[this.props.path];
        return { applied };
      })}>返回默认配置</Button>} />;
  }
}

export function PresetScope({ path, label, children }: Scope & { children: ReactNode }) {
  const applied = usePresets(state => state.applied[path]);
  // Activity 隐藏时会暂停子页面的 effect，仍需保留最后一份参数供跨页应用时撤销。
  useLayoutEffect(() => () => { drafts.delete(path); }, [path, applied]);
  return <Context.Provider value={{ path, label, applied }} key={applied?.key ?? "initial"}>
    {applied ? <RestoreBoundary path={path}>{children}</RestoreBoundary> : children}
  </Context.Provider>;
}

// 多个示例共存于同一路由时，只向目标实例注入当时的参数。
export function PresetPart({ group, children, active = true }: { group: string; children: ReactNode; active?: boolean }) {
  const scope = usePresetScope();
  const applied = scope.applied?.snapshot.group === scope.path + ":" + group ? scope.applied : undefined;
  return <Context.Provider value={{ ...scope, applied, active }}>
    {children}
  </Context.Provider>;
}

export function usePresetState<T>(key: string, initial: T | (() => T)) {
  const params = usePresetScope().applied?.snapshot.params;
  return useState<T>(() => {
    const fallback = typeof initial === "function" ? (initial as () => T)() : initial;
    if (!params || !Object.hasOwn(params, key)) return fallback;
    const value = params[key];
    if (value !== undefined && fallback != null &&
      (typeof value !== typeof fallback || Array.isArray(value) !== Array.isArray(fallback) || value === null)) {
      throw new Error("收藏参数与当前版本不兼容");
    }
    return value as T;
  });
}
