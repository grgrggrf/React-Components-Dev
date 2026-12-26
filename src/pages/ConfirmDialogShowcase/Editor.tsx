import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { Button, Input, Modal, Select } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { commonIconCatalog } from "../../shared/icons/commonIconCatalog";
import { ArtworkView, type Artwork, type SceneConfig } from "./Example";
import styles from "./showcase.module.css";

import { editLabel, optional, wordLimit, type Field } from "./fields";

const icons = commonIconCatalog.map(({ name, label }) => ({ value: name, label: label + " · " + name }));
const choices = [{ value: "poster", label: "视频封面" }, { value: "avatar", label: "成员头像" }, ...icons];

export function QuickEdit({ field, config, initial, save, cancel }: {
  field: Field; config: SceneConfig; initial: SceneConfig; save: (config: SceneConfig) => void; cancel: () => void;
}) {
  const { key, kind } = field;
  const isIcon = kind === "icon";
  const iconKey = ["replaceAction", "dropAction"].includes(key) ? "yes" : key;
  const action = ["yes", "no", "alt", "retry"].includes(iconKey);
  const showArt = isIcon || action;
  const [word, setWord] = useState(config.words[key] ?? "");
  const [art, setArt] = useState<Artwork>(config.art[iconKey] ?? { name: "none" });
  const valid = isIcon || !!word.trim() || optional(key);
  const removable = action || key === "symbol";
  const canColor = !["poster", "none"].includes(art.name);
  function apply() {
    if (!valid) return;
    save({ ...config,
      art: showArt ? { ...config.art, [iconKey]: art } : config.art,
      words: isIcon ? config.words : { ...config.words, [key]: word.trim() },
    });
  }
  function restore() {
    if (showArt) setArt(initial.art[iconKey]);
    if (!isIcon) setWord(initial.words[key]);
  }
  return <Modal open title={"编辑" + editLabel(key) + (isIcon && !editLabel(key).endsWith("图标") ? "图标" : "")}
    width={400} mask={{ closable: false }} onCancel={cancel} onOk={apply}
    footer={<div className="mt-5 flex flex-wrap gap-2">
      <Button className="mr-auto" onClick={restore}><WorkbenchText>恢复默认</WorkbenchText></Button>
      <Button onClick={cancel}>取消</Button>
      <Button type="primary" onClick={apply} disabled={!valid}>应用</Button>
    </div>}>
    {showArt && <div className="grid gap-3 pt-3">
      <div className="flex min-h-20 items-center justify-center rounded-xl bg-app-page" style={{ color: config.appearance.accent }}>
        {art.name === "none" ? "不显示图标" : <ArtworkView art={art} size={36} />}
      </div>
      <Select<Artwork["name"]> aria-label="选择图标" value={art.name}
        showSearch={{ optionFilterProp: "label" }} options={removable ? [{ value: "none", label: "不显示" }, ...icons] :
          iconKey === "subject" ? choices : icons}
        onChange={name => setArt({ ...art, name })} />
      {canColor && <div className="flex items-center gap-3">
        <label htmlFor="quick-color">图标颜色</label>
        <IconColorPicker id="quick-color" value={art.color ?? config.appearance.accent ?? "#206ce7"}
          onCommit={color => setArt({ ...art, color })} />
        <Button type="link" onClick={() => setArt({ name: art.name, size: art.size })}>跟随样式</Button>
      </div>}
    </div>}
    {!isIcon && <div className="grid gap-3 pt-3">
      <Input.TextArea autoFocus onFocus={e => e.currentTarget.select()} value={word}
        aria-label={editLabel(key)} onChange={e => setWord(e.target.value)}
        maxLength={wordLimit(key)} autoSize={{ minRows: 2, maxRows: 6 }} showCount
        onKeyDown={e => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); apply(); }
        }} />
      <small className="text-app-secondary">{initial.words[key]?.includes("{数量}") ? "保留 {数量} 可随选择更新。" : ""}
        Enter 应用，Shift + Enter 换行，Esc 取消</small>
    </div>}
  </Modal>;
}

function targetField(target: EventTarget): Field | undefined {
  if (!(target instanceof Element)) return;
  const node = target.closest<HTMLElement>("[data-cd-edit]") ??
    target.closest("button")?.querySelector<HTMLElement>("[data-cd-edit]");
  if (!node?.dataset.cdEdit) return;
  return { key: node.dataset.cdEdit, kind: node.dataset.kind === "icon" ? "icon" : "text" };
}

// 仅对预览中的可编辑按钮文字延迟单击。键盘激活和实际业务弹窗不经过此层。
export function EditSurface({ children, pick, enabled, onEdit }: {
  children: ReactNode; pick: boolean; enabled: boolean; onEdit: (field: Field) => void;
}) {
  const timer = useRef<number | undefined>(undefined);
  const previous = useRef<{ key: string; time: number } | null>(null);
  const clear = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), [enabled, pick]);
  function press(event: PointerEvent<HTMLDivElement>) {
    clear();
    const target = event.target;
    if (!enabled || !(target instanceof Element) || !target.closest("button:disabled")) return;
    const field = targetField(target);
    if (!field) return;
    if (pick || (previous.current?.key === field.key && event.timeStamp - previous.current.time < 450)) {
      previous.current = null;
      onEdit(field);
    } else previous.current = { key: field.key, time: event.timeStamp };
  }
  function click(event: MouseEvent<HTMLDivElement>) {
    const field = targetField(event.target);
    if (!enabled || !field || (!pick && !event.detail)) return;
    event.preventDefault();
    event.stopPropagation();
    clear();
    if (pick || event.detail >= 2) { onEdit(field); return; }
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>("button,label") : null;
    if (button) timer.current = window.setTimeout(() => {
      if (button.isConnected && !button.closest("[inert]")) button.click();
    }, 450);
  }
  return <div className={styles.surface} data-pick={pick} data-enabled={enabled}
    onPointerDownCapture={press} onClickCapture={click} onDoubleClickCapture={e => {
      const field = targetField(e.target);
      if (enabled && field) { e.preventDefault(); clear(); onEdit(field); }
    }}>{children}</div>;
}
