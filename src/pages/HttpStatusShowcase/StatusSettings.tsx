import { useId, useState } from "react";
import { Button, Input, Segmented } from "antd";
import { DropdownSelect, httpStatusCodes, httpStatusPresets, useAppTheme } from "../../uiComponents";
import type { HttpStatusAppearance, HttpStatusCode } from "../../uiComponents";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { IconPicker } from "../../components/IconPicker/IconPicker";
import { defaultChoice } from "./configuration";
import type { ArtSource, PageSettings } from "./configuration";

const grid = "grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3";
const sourceOptions: { value: ArtSource; label: string }[] = [
  { value: "default", label: "当前状态码的设计稿插画" }, { value: "cartoon", label: "当前状态码的卡通图标（异常表情）" },
  { value: "library", label: "从图标库选择或粘贴" }, { value: "custom", label: "本地图片" }, { value: "none", label: "隐藏图标" },
  ...httpStatusCodes.map(code => ({ value: code, label: code + " · " + httpStatusPresets[code].label + "插画" })),
];

function SelectField<T extends string | number>({ label, value, options, change }: {
  label: string; value: T; options: { value: T; label: string }[]; change: (v: T) => void;
}) {
  const id = useId();
  return <div className="grid content-start gap-1"><label htmlFor={id}>{label}</label>
    <DropdownSelect<T> id={id} animation="none" value={value} options={options} onChange={v => v !== undefined && change(v)} />
  </div>;
}

function RangeField({ label, value, min, max, unit = "px", automatic = false, change }: {
  label: string; value: number; min: number; max: number; unit?: string; automatic?: boolean; change: (v: number) => void;
}) {
  return <label className="grid content-start gap-2">
    <span className="flex justify-between gap-2">{label}<span className="text-app-secondary">{automatic ? "自适应" : value + " " + unit}</span></span>
    <input type="range" className="w-full accent-app-primary" min={min} max={max} value={value} onChange={e => change(e.target.valueAsNumber)} />
  </label>;
}

function ColorField({ label, value, change }: { label: string; value: string; change: (v: string) => void }) {
  const id = useId();
  return <div className="flex items-center justify-between gap-2"><label htmlFor={id}>{label}</label>
    <IconColorPicker id={id} value={value} onCommit={change} />
  </div>;
}

export function StatusSettings({ code, settings, change, reset, upload }: {
  code: HttpStatusCode; settings: PageSettings; change: (patch: Partial<PageSettings>) => void;
  reset: () => void; upload: (file: File) => void;
}) {
  const [tab, setTab] = useState("文字");
  const { palette } = useAppTheme();
  const a = settings.appearance ?? {};
  const preset = httpStatusPresets[code];
  function appearance<K extends keyof HttpStatusAppearance>(key: K, value: HttpStatusAppearance[K]) {
    change({ appearance: { ...a, [key]: value } });
  }
  const source = settings.source ?? "default";
  return <details open className="min-w-0 border-t border-app-border p-4 text-sm">
    <summary className="cursor-pointer font-semibold">页面参数 <span className="ml-2 font-mono text-xs text-app-secondary">HTTP {code}</span></summary>
    <div className="my-4 flex flex-wrap items-center justify-between gap-2">
      <Segmented aria-label="参数分类" value={tab} onChange={setTab} options={["文字", "按钮", "图标与布局"]} />
      <Button size="small" onClick={reset}>恢复本页默认</Button>
    </div>
    {tab === "文字" && <div className={grid}>
      <label className="grid content-start gap-1">标题<Input value={settings.title ?? preset.title} onChange={e => change({ title: e.target.value })} /></label>
      <label className="grid content-start gap-1 sm:col-span-2">说明<Input.TextArea autoSize value={settings.description ?? preset.description} onChange={e => change({ description: e.target.value })} /></label>
      <ColorField label="标题颜色" value={a.titleColor ?? palette.heading} change={v => appearance("titleColor", v)} />
      <RangeField label="标题字号" min={16} max={56} value={a.titleSize ?? 32} automatic={a.titleSize === undefined} change={v => appearance("titleSize", v)} />
      <ColorField label="说明颜色" value={a.descriptionColor ?? palette.secondary} change={v => appearance("descriptionColor", v)} />
      <RangeField label="说明字号" min={12} max={32} value={a.descriptionSize ?? 15} change={v => appearance("descriptionSize", v)} />
      <ColorField label="状态码颜色" value={a.codeColor ?? palette.primary} change={v => appearance("codeColor", v)} />
      <RangeField label="状态码字号" min={11} max={40} value={a.codeSize ?? 13} change={v => appearance("codeSize", v)} />
      <SelectField label="文字对齐" value={a.align ?? "auto"} change={v => appearance("align", v)}
        options={[{ value: "auto", label: "跟随布局" }, { value: "left", label: "左对齐" }, { value: "center", label: "居中" }, { value: "right", label: "右对齐" }]} />
    </div>}
    {tab === "按钮" && <div className={grid}>
      <label className="grid content-start gap-1">主按钮文字<Input value={settings.primaryLabel ?? preset.primary} onChange={e => change({ primaryLabel: e.target.value })} /></label>
      <label className="grid content-start gap-1">次按钮文字<Input placeholder="留空隐藏" value={settings.secondaryLabel ?? preset.secondary} onChange={e => change({ secondaryLabel: e.target.value })} /></label>
      <RangeField label="按钮字号" min={12} max={28} value={a.buttonSize ?? 14} change={v => appearance("buttonSize", v)} />
      <ColorField label="主按钮背景" value={a.primaryBg ?? palette.button} change={v => appearance("primaryBg", v)} />
      <ColorField label="主按钮文字颜色" value={a.primaryFg ?? palette.buttonText} change={v => appearance("primaryFg", v)} />
      <ColorField label="次按钮背景" value={a.secondaryBg ?? palette.surface} change={v => appearance("secondaryBg", v)} />
      <ColorField label="次按钮文字颜色" value={a.secondaryFg ?? palette.text} change={v => appearance("secondaryFg", v)} />
      <SelectField label="按钮位置" value={a.buttonPlace ?? "below"} change={v => appearance("buttonPlace", v)}
        options={[{ value: "below", label: "文字下方" }, { value: "above", label: "文字上方" }, { value: "left", label: "文字左侧" }, { value: "right", label: "文字右侧" }]} />
      <SelectField label="按钮排列" value={a.direction ?? "row"} change={v => appearance("direction", v)}
        options={[{ value: "row", label: "横向" }, { value: "column", label: "纵向" }]} />
      <SelectField label="按钮对齐" value={a.justify ?? "auto"} change={v => appearance("justify", v)}
        options={[{ value: "auto", label: "跟随文字" }, { value: "start", label: "左对齐" }, { value: "center", label: "居中" }, { value: "end", label: "右对齐" }]} />
      {code === 429 && <RangeField label="重试等待" unit="秒" min={0} max={120} value={settings.retryAfter ?? 5} change={v => change({ retryAfter: v })} />}
    </div>}
    {tab === "图标与布局" && <div className="grid gap-4">
      <div className={grid}>
        <SelectField label="图标来源" value={source} options={sourceOptions} change={v => change({ source: v })} />
        {source !== "none" && <>
          <SelectField label="图标位置" value={a.artPlace ?? "auto"} change={v => appearance("artPlace", v)}
            options={[{ value: "auto", label: "自适应" }, { value: "left", label: "文字左侧" }, { value: "right", label: "文字右侧" },
              { value: "top", label: "文字上方" }, { value: "bottom", label: "文字下方" }]} />
          <RangeField label="图标尺寸" min={32} max={240} value={a.artSize ?? 200} automatic={a.artSize === undefined} change={v => appearance("artSize", v)} />
        </>}
      </div>
      {source === "library" && <IconPicker key={code} choice={settings.choice ?? defaultChoice} onChange={choice => change({ choice })} />}
      {source === "custom" && <label className="grid gap-2">选择本地图片（PNG、JPEG、WebP、SVG）
        <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => {
          const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; if (file) upload(file);
        }} />
        <small className="text-app-secondary">{settings.picture?.name ?? "选取前使用当前状态码默认插画"}</small>
      </label>}
    </div>}
  </details>;
}
