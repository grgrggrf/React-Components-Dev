import { useEffect, useId, useRef, useState } from "react";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import styles from "./studio.module.css";

export function Choice<T extends string | number>({ label, value, choices, change }: {
  label: string; value: T; choices: readonly (readonly [NoInfer<T>, string])[]; change: (value: T) => void;
}) {
  const id = useId();
  return <div className={styles.field}><label htmlFor={id}>{label}</label>
    <DropdownSelect<T> id={id} aria-label={label} value={value} appearance="theme" animation="none"
      options={choices.map(([key, name]) => ({ value: key, label: name }))} onChange={next => { if (next !== undefined) change(next); }} />
  </div>;
}

export function Color({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  const id = useId();
  return <div className={styles.inline}><label htmlFor={id}>{label}</label><IconColorPicker id={id} value={value} onCommit={change} /></div>;
}

export function Range({ label, value, min, max, step = 1, unit, change }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string; change: (value: number) => void;
}) {
  return <label className={styles.field}><span className={styles.inline}>{label}<output>{value} {unit}</output></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={event => change(event.currentTarget.valueAsNumber)} /></label>;
}

export function Toggle({ label, value, change }: { label: string; value: boolean; change: (value: boolean) => void }) {
  return <label className={styles.inline}>{label}<input type="checkbox" checked={value} onChange={event => change(event.currentTarget.checked)} /></label>;
}

export function ImageField({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  const reader = useRef<FileReader | null>(null);
  const onRead = useRef(change);
  useEffect(() => { onRead.current = change; }, [change]);
  const [notice, setNotice] = useState("");
  useEffect(() => () => reader.current?.abort(), []);
  const embedded = value.startsWith("data:");
  return <div className={styles.field}>
    <label>{label}地址<input value={embedded ? "" : value} placeholder={embedded ? "已使用本地图片" : "输入图片地址"}
      onChange={event => { reader.current?.abort(); setNotice(""); change(event.target.value); }} /></label>
    <label>上传{label}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
      const input = event.currentTarget, file = input.files?.[0];
      if (!file) return;
      input.value = "";
      reader.current?.abort();
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
        setNotice("请选择 2 MB 以内的 PNG、JPG 或 WebP 图片。"); return;
      }
      const next = new FileReader();
      reader.current = next;
      next.onload = () => { if (typeof next.result === "string") { onRead.current(next.result); setNotice("已使用 " + file.name); } };
      next.onerror = () => setNotice("读取失败，请重新选择图片。");
      next.readAsDataURL(file);
    }} /></label>
    {notice && <small role="status">{notice}</small>}
  </div>;
}
