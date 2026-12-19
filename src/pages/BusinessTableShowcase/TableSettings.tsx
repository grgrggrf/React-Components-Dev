import { Button, Checkbox, InputNumber, Slider } from "antd";
import { startTransition, useId, type ReactNode } from "react";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { maxPageSize, normalizePageSize } from "../../shared/businessTable/model";
import { useDebouncedDraft } from "../../shared/businessTable/useDebouncedDraft";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { TableAppearance } from "../../uiComponents/BusinessTable/types";
import type { StudioSettings } from "./studioDefaults";

const alignments = [
  { value: "auto", label: "按列默认" }, { value: "left", label: "靠左" },
  { value: "center", label: "居中" }, { value: "right", label: "靠右" },
] as const;
const layouts = [{ value: "full", label: "铺满容器" }, { value: "left", label: "靠左" }, { value: "center", label: "居中" }] as const;
const densities = [{ value: "compact", label: "紧凑" }, { value: "standard", label: "标准" }, { value: "loose", label: "宽松" }] as const;
const controlClass = "grid min-w-0 content-start gap-1.5 text-sm text-app-secondary";

function SettingSlider({ label, unit, min, max, step, disabled, value, commit }: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  value: number;
  commit: (next: number) => void;
}) {
  const { current, update, flush } = useDebouncedDraft(value, commit, 180);
  const finish = () => startTransition(flush);
  return <div className={controlClass}>
    <span className="tabular-nums">{label} · <span className="inline-block text-right"
      style={{ minWidth: String(max).length + "ch" }}>{current}</span>{unit}</span>
    <Slider ariaLabelForHandle={label} min={min} max={max} step={step} disabled={disabled}
      value={current} onChange={next => update(next)} onChangeComplete={finish} onBlur={finish} />
  </div>;
}

function choice<T extends string>(label: string, value: T, options: readonly { value: T; label: string }[], change: (value: T) => void) {
  return <div className={controlClass}><span>{label}</span>
    <DropdownSelect<T> appearance="theme" aria-label={label} value={value} options={[...options]}
      onChange={next => { if (next !== undefined) change(next); }} />
  </div>;
}

interface Props {
  children?: ReactNode;
  worksheet: boolean;
  resetOrder: () => void;
  demoMove: () => void;
  settings: StudioSettings;
  onChange: (patch: Partial<StudioSettings>) => void;
  nameLabel: string;
  timeLabel: string;
  accent: string;
  pageSize: number;
  virtual: boolean;
  onPageSizeChange: (size: number) => void;
  onShowEmpty: () => void;
}

export function TableSettings({ children, settings, onChange, nameLabel, timeLabel, accent, pageSize, virtual, onPageSizeChange, onShowEmpty, worksheet, resetOrder, demoMove }: Props) {
  const id = useId();
  const { appearance } = settings;
  function setAppearance(patch: Partial<TableAppearance>) {
    onChange({ appearance: patch });
  }
  function color(key: "headerColor" | "headerTextColor" | "fileButtonColor" | "fileButtonTextColor", label: string, fallback: string) {
    const value = appearance[key] ?? fallback;
    return <div className={controlClass}><label htmlFor={id + key}>{label}</label>
      <span className="flex min-h-8 items-center gap-2 rounded-md border border-app-border bg-app-input px-2 text-app-text">
        <IconColorPicker id={id + key} value={value} commitUnchanged={appearance[key] === undefined} onCommit={next => setAppearance({ [key]: next })} />
        <span className="font-mono text-xs">{appearance[key] ?? "跟随主题"}</span>
      </span>
    </div>;
  }
  return <div className="mt-4 grid gap-4 border-t border-app-divider pt-4">
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-x-5 gap-y-3">
      {choice("行距", appearance.density ?? "standard", densities, density => setAppearance({ density }))}
      {choice("表格布局", appearance.layout ?? "full", layouts, layout => setAppearance({ layout }))}
      {appearance.layout !== "full" && <SettingSlider label="表格宽度" unit="%" min={55} max={100}
        value={appearance.width ?? 85} commit={width => setAppearance({ width })} />}
      {choice("表头对齐", appearance.headerAlign ?? "auto", alignments, v => setAppearance({ headerAlign: v === "auto" ? undefined : v }))}
      {choice("内容对齐", appearance.bodyAlign ?? "auto", alignments, v => setAppearance({ bodyAlign: v === "auto" ? undefined : v }))}
      <label className={controlClass}><span>{virtual ? "每页条数（虚拟滚动时停用）" : "每页条数"}</span>
        <InputNumber aria-label="每页条数" disabled={virtual} min={1} max={maxPageSize} precision={0} value={pageSize}
          styles={{
            root: { backgroundColor: "var(--app-input)", color: "var(--app-text)" },
            input: { color: "inherit" },
            actions: { backgroundColor: "var(--app-input)" },
          }}
          onChange={value => { if (value !== null) onPageSizeChange(normalizePageSize(value)); }} />
      </label>
    </div>
    <section className="grid gap-2 rounded-lg border border-app-border p-3">
      <strong className="text-sm text-app-heading">列与个人偏好</strong>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <Checkbox checked={settings.allowColumnPinning} onChange={e => onChange({ allowColumnPinning: e.target.checked })}>允许固定列</Checkbox>
        <Checkbox checked={settings.allowColumnResize} onChange={e => onChange({ allowColumnResize: e.target.checked })}>允许调整列宽</Checkbox>
        <Checkbox checked={settings.allowColumnVisibility} onChange={e => onChange({ allowColumnVisibility: e.target.checked })}>允许管理显示列</Checkbox>
        <Checkbox checked={settings.rememberLayout} onChange={e => onChange({ rememberLayout: e.target.checked,
          rememberFilters: e.target.checked && settings.rememberFilters })}>记住本机列布局</Checkbox>
        <Checkbox disabled={!settings.rememberLayout} checked={settings.rememberFilters}
          onChange={e => onChange({ rememberFilters: e.target.checked })}>同时记住筛选、排序和每页条数</Checkbox>
      </div>
      <small className="text-app-secondary">可在下方表格的「列设置」中逐列调整。勾选框、主编号和操作列始终保留。</small>
      {settings.rememberLayout && <small className="text-app-secondary">仅记住当前表格类型和业务场景的偏好，关闭后清除本机记忆。共用设备请勿保存搜索词和筛选条件。</small>}
    </section>
    {children}
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      <Checkbox checked={appearance.striped} onChange={e => setAppearance({ striped: e.target.checked })}>斑马纹</Checkbox>
      <Checkbox checked={appearance.grid} onChange={e => setAppearance({ grid: e.target.checked })}>列分隔线</Checkbox>
      <Checkbox checked={settings.showName} onChange={e => onChange({ showName: e.target.checked })}>{nameLabel}列</Checkbox>
      <Checkbox checked={settings.showTime} onChange={e => onChange({ showTime: e.target.checked })}>{timeLabel}列</Checkbox>
      <Checkbox checked={settings.allowAttachments} onChange={e => onChange({ allowAttachments: e.target.checked })}>记录附件</Checkbox>
      <Checkbox disabled={!settings.allowAttachments} checked={settings.allowAttachments && settings.showAttachmentColumn}
        onChange={e => onChange({ showAttachmentColumn: e.target.checked })}>表格显示附件</Checkbox>
      <Checkbox checked={settings.allowExcel} onChange={e => onChange({ allowExcel: e.target.checked })}>Excel 导入导出</Checkbox>
    </div>
    {settings.allowAttachments && <label className={controlClass}><span>单个附件大小上限（MB）</span>
      <InputNumber<number> aria-label="单个附件大小上限（MB）" placeholder="不限" min={0} step={0.5}
        value={settings.maxAttachmentSizeMB ?? null}
        onChange={value => onChange({ maxAttachmentSizeMB: value !== null && value > 0 ? value : undefined })} />
    </label>}
    {worksheet && <div className="flex flex-wrap items-center gap-4">
      <Checkbox checked={settings.allowColumnMove} onChange={e => onChange({ allowColumnMove: e.target.checked })}>允许调整列序</Checkbox>
      <Checkbox checked={settings.animateColumnMove} onChange={e => onChange({ animateColumnMove: e.target.checked })}>换位动画</Checkbox>
      <SettingSlider label="换位时长" unit=" ms" min={80} max={400} step={20} disabled={!settings.animateColumnMove}
        value={settings.columnMoveDuration} commit={columnMoveDuration => onChange({ columnMoveDuration })} />
      <Button disabled={!settings.allowColumnMove} onClick={demoMove}>演示换位</Button>
      <Button onClick={resetOrder}>恢复默认列序</Button>
    </div>}
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-start gap-x-5 gap-y-3">
      {color("headerColor", "表头底色", "#f4f3ed")}{color("headerTextColor", "表头文字", "#424743")}
      {color("fileButtonColor", "文件按钮底色", accent)}{color("fileButtonTextColor", "文件按钮文字", "#ffffff")}
      <SettingSlider label="文件按钮圆角" unit=" px" min={0} max={24} value={appearance.fileButtonRadius ?? 8}
        commit={fileButtonRadius => setAppearance({ fileButtonRadius })} />
    </div>
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setAppearance({ headerColor: undefined, headerTextColor: undefined, fileButtonColor: undefined, fileButtonTextColor: undefined })}>跟随主题配色</Button>
      <Button onClick={onShowEmpty}>体验无匹配结果</Button>
    </div>
  </div>;
}
