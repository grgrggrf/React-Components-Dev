import { useWorkbenchText } from "../WorkbenchLanguage/text";
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "antd";
import { StarFilled, StarOutlined } from "@ant-design/icons";
import { matchingPreset, type Snapshot } from "../../shared/presets/model";
import { usePresetScope } from "./PresetScope";
import { drafts, usePresets } from "./store";
import styles from "./presets.module.css";

interface Props {
  params: Record<string, unknown> | (() => Record<string, unknown>);
  code: string | (() => string);
  children: ReactNode;
  group?: string;
  title?: string;
  summary?: string;
  disabled?: boolean;
}

export function PresetButton({ params, code, children, group, title, summary, disabled }: Props) {
  const t = useWorkbenchText();
  const { path, label, active = true } = usePresetScope();
  const items = usePresets(state => state.items);
  const target = group ? path + ":" + group : path;
  const build = useCallback((): Snapshot => ({
    path, group: target, label: title ? label + " · " + title : label,
    params: typeof params === "function" ? params() : params, summary: summary ?? "",
    code: typeof code === "function" ? code() : code,
  }), [path, target, title, label, params, summary, code]);
  const source = usePresets(state => state.sources[target]);
  const related = useMemo(() => items.filter(item => item.group === target), [items, target]);
  // 大表格和搭建器需要裁剪数据或编码模板，只在连续编辑停下后计算收藏标记。
  const deferred = typeof params === "function";
  const [matchedId, setMatchedId] = useState<string>();
  const check = active && !disabled && related.length > 0;
  useEffect(() => {
    if (!deferred || !check) return;
    const timer = window.setTimeout(() => setMatchedId(matchingPreset(related, build())?.id), 180);
    return () => window.clearTimeout(timer);
  }, [deferred, check, related, build]);
  const current = !check ? undefined : deferred
    ? related.find(item => item.id === matchedId) : matchingPreset(related, build());
  const original = current ?? related.find(item => item.id === source);
  useLayoutEffect(() => {
    if (!active || !path) return;
    const entry = { snapshot: build, sourceId: original?.id, disabled, visible: true };
    drafts.set(path, entry);
    if (current && source !== current.id) {
      usePresets.setState(state => ({ sources: { ...state.sources, [target]: current.id } }));
    }
    return () => { entry.visible = false; };
  });
  function save() {
    // 点按时重新取值，避免在上方延迟窗口内把新配置当作原方案。
    const shot = build();
    const exact = matchingPreset(related, shot);
    usePresets.setState({ editor: { shot, original: exact ?? original, editOnly: !!exact } });
  }
  return <div className={styles.pair}>
    {related.length > 0 && <button type="button" className={styles.related}
      onClick={() => usePresets.setState({ drawer: true, related: target })}>
      {original && <span title={original.name}>{t(current ? "已收藏" : "已修改")} · {original.name}</span>}
      {t("本组件收藏")} {related.length}
    </button>}
    <Button icon={current ? <StarFilled className={styles.gold} /> : <StarOutlined />}
      disabled={disabled} onClick={save} title={current?.name}>
      {t(current ? "已收藏" : "收藏方案")}
    </Button>
    {children}
  </div>;
}
