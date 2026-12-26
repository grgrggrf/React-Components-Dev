import { useId, useState } from "react";
import { Button, Input, Slider, Switch } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import type { QRIcon } from "../../uiComponents/QRCode";

export const row = "flex flex-wrap items-center justify-between gap-2";
export const fields = "grid min-w-0 content-start gap-3 text-sm";

export function Choice<T extends string>({ label, options, value, change }: {
  label: string; options: Partial<Record<T, string>>; value: T; change: (next: T) => void;
}) {
  return <div className="grid min-w-0 gap-1">{label}
    <DropdownSelect<T> appearance="theme" aria-label={label} width="100%" value={value}
      options={(Object.keys(options) as T[]).map(key => ({ value: key, label: options[key] ?? key }))}
      onChange={next => { if (next !== undefined) change(next); }} />
  </div>;
}

export function Word({ label, value, change, max = 80 }: {
  label: string; value?: string; max?: number; change: (next: string) => void;
}) {
  return <label className="grid min-w-0 gap-1">{label}<Input value={value ?? ""} maxLength={max} allowClear
    onChange={e => change(e.target.value)} /></label>;
}

export function Toggle({ label, value, change }: { label: string; value?: boolean; change: (next: boolean) => void }) {
  return <div className={row}>{label}<Switch aria-label={label} checked={!!value} onChange={change} /></div>;
}

export function Range({ label, value, min, max, change, unit = " px" }: {
  label: string; value: number; min: number; max: number; change: (next: number) => void; unit?: string;
}) {
  const [local, setLocal] = useState<number>();
  return <div>{label} · {local ?? value}{unit}
    <Slider aria-label={label} min={min} max={max} value={local ?? value} onChange={setLocal}
      onChangeComplete={v => { change(v); setLocal(undefined); }} />
  </div>;
}

export function Tint({ label, value, change }: { label: string; value: string; change: (v: string) => void }) {
  const id = useId();
  return <div className={row}><label htmlFor={id}>{label} · {value}</label>
    <IconColorPicker id={id} value={value} onCommit={change} /></div>;
}

export function UploadImage({ label, change }: { label: string; change: (url: string) => void }) {
  const [error, setError] = useState("");
  async function select(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 4194304) {
      setError("请选择 4 MB 以内的 PNG、JPG 或 WebP 图片");
      return;
    }
    const src = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 160;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("无法转换图片");
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 160, 160);
      change(canvas.toDataURL("image/png"));
      setError("");
    } catch {
      setError("图片无法读取，请更换文件");
    } finally {
      URL.revokeObjectURL(src);
    }
  }
  return <label className="grid gap-1 text-xs text-app-secondary">{label}
    <input type="file" accept="image/png,image/jpeg,image/webp" className="w-full min-w-0 file:mr-2 file:cursor-pointer file:rounded-lg file:border file:border-app-border file:bg-app-surface file:p-2 file:text-app-text"
      onChange={e => { void select(e.target.files?.[0]); e.target.value = ""; }} />
    {error && <span role="alert">{error}</span>}
  </label>;
}

const icons: QRIcon[] = ["none", "qr-code", "scan-line", "refresh", "timer", "smartphone", "circle-check", "circle-alert",
  "wifi-off", "circle-x", "download", "external-link", "customer-service", "play-circle", "shield-check", "credit-card"];
export function SymbolPicker({ label, value, change }: { label: string; value: QRIcon; change: (key: QRIcon) => void }) {
  return <div className="grid gap-2">{label}<div className="grid grid-cols-6 gap-1">
    {icons.map(name => <Button key={name} aria-label={label + " " + name} aria-pressed={value === name}
      type={name === value ? "primary" : "default"} onClick={() => change(name)}>
      {name === "none" ? "无" : <CommonIcon name={name} color="currentColor" size={18} />}</Button>)}
  </div></div>;
}
