import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, Input, InputNumber, Segmented, Slider, Switch, Tag } from "antd";
import { DropdownSelect, ResponsiveTabs, ThemeToggle, useAppTheme } from "../../uiComponents";
import { defaultThemeSettings, normalizeThemeSettings, themeToggleVariants } from "../../uiComponents/Theme";
import type { ThemeMode, ThemePalette, ThemeSettings, ThemeToggleVariant } from "../../uiComponents/Theme";
import { isThemeColor, validTime, validTimeZone } from "../../uiComponents/Theme/themeSettings";
import { useThemeStore } from "../../store/themeStore";
import { createThemeCode } from "./themeCode";

const panel = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-6";
const groups: { title: string; fields: [keyof ThemePalette, string][] }[] = [
  { title: "页面与容器", fields: [["page", "页面背景"], ["surface", "卡片背景"], ["elevated", "浮层背景"], ["input", "输入框背景"]] },
  { title: "文字与主题色", fields: [["heading", "标题文字"], ["text", "正文文字"], ["secondary", "辅助文字"], ["disabledText", "禁用文字"], ["primary", "主题强调色"], ["link", "链接颜色"], ["selected", "选中背景"]] },
  { title: "按钮状态", fields: [["button", "主按钮背景"], ["buttonText", "主按钮文字"], ["buttonHover", "悬停背景"], ["buttonActive", "按下背景"], ["buttonDisabled", "禁用背景"]] },
  { title: "边界与阴影", fields: [["border", "边框颜色"], ["divider", "分隔线颜色"], ["shadow", "阴影颜色"]] },
];
const toggleColors = [["dayTrack", "白天天空"], ["nightTrack", "黑夜天空"], ["sun", "太阳"], ["moon", "月亮"], ["cloud", "云朵"], ["stars", "星星"]] as const;
const variantOptions = (Object.keys(themeToggleVariants) as ThemeToggleVariant[])
  .map(value => ({ value, label: themeToggleVariants[value] }));
const variantColors: Record<ThemeToggleVariant, readonly (typeof toggleColors)[number][0][]> = {
  sky: toggleColors.map(([key]) => key), segmented: ["sun", "moon"], icon: ["sun", "moon"],
  switch: [], text: ["sun", "moon"], origami: ["sun", "moon"], horizon: ["dayTrack", "nightTrack", "sun", "moon", "stars"],
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid min-w-0 content-start gap-2"><div className="text-sm text-app-secondary">{label}</div>{children}</div>;
}

type ColorFieldProps = { label: string } & (
  | { group: ThemeMode; field: keyof ThemePalette }
  | { group: "toggle"; field: (typeof toggleColors)[number][0] }
);

function ColorField({ label, group, field }: ColorFieldProps) {
  const id = useId();
  const value = useThemeStore(state => group === "toggle" ? state.draft.toggle[field] : state.draft[group][field]);
  const [edit, setEdit] = useState<{ original: string; text: string; invalid: boolean } | null>(null);
  const activeEdit = edit?.original === value ? edit : null;
  function apply(color: string, preview: boolean) {
    const { setSettings, previewSettings } = useThemeStore.getState();
    const update = preview ? previewSettings : setSettings;
    update(current => ({ ...current, [group]: { ...current[group], [field]: color } }));
  }
  function commit(text: string) {
    const color = text.trim();
    if (!isThemeColor(color)) {
      setEdit({ original: value, text, invalid: true });
      return;
    }
    setEdit(null);
    if (color !== value) apply(color, false);
  }
  return <div className="grid min-w-0 gap-2">
    <label htmlFor={id} className="text-sm text-app-secondary">{label}</label>
    <div className="flex items-center gap-2">
      <input aria-label={`${label}取色器`} type="color" value={value} onChange={event => {
        setEdit(null); apply(event.target.value, true);
      }} onBlur={() => useThemeStore.getState().finishPreview()} className="h-9 w-10 shrink-0 cursor-pointer rounded border border-app-border bg-app-input p-1" />
      <Input id={id} value={activeEdit?.text ?? value} onChange={event => setEdit({ original: value, text: event.target.value, invalid: false })}
        aria-invalid={!!activeEdit?.invalid} status={activeEdit?.invalid ? "error" : undefined} onBlur={event => commit(event.target.value)} onPressEnter={event => event.currentTarget.blur()} />
    </div>
    {activeEdit?.invalid && <span role="alert" className="text-xs">请输入 #RRGGBB 格式，例如 #1677ff。</span>}
  </div>;
}

function DepthControls() {
  const depth = useThemeStore(state => state.draft.darkDepth);
  const { setSettings, previewSettings, finishPreview } = useThemeStore.getState();
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><strong>黑夜深度</strong><InputNumber aria-label="黑夜深度" min={0} max={100} value={depth} onChange={value => value !== null && setSettings(current => ({ ...current, darkDepth: value }))} /></div>
    <Slider ariaLabelForHandle="黑夜深度" min={0} max={100} value={depth} onChange={darkDepth => previewSettings(current => ({ ...current, darkDepth }))} onChangeComplete={finishPreview} marks={{ 0: "柔和灰", 50: "原始配色", 100: "深邃黑" }} />
  </>;
}

export default function ThemeShowcase() {
  const settings = useThemeStore(state => state.settings);
  const storageError = useThemeStore(state => state.storageError);
  const { setSettings, finishPreview } = useThemeStore.getState();
  useEffect(() => {
    const onHide = () => { if (document.hidden) finishPreview(); };
    window.addEventListener("pagehide", finishPreview);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", finishPreview);
      document.removeEventListener("visibilitychange", onHide);
      finishPreview();
    };
  }, [finishPreview]);
  const { mode, palette, setMode, clockStatus, syncFailed } = useAppTheme();
  const [paletteMode, setPaletteMode] = useState<ThemeMode>(mode);
  const [scheduleError, setScheduleError] = useState("");
  const [previewName, setPreviewName] = useState("我的工作空间");
  const [saved, setSaved] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState({ code: "", text: "" });
  const codeRef = useRef<HTMLElement>(null);
  const code = createThemeCode(settings);
  const colorKeys = variantColors[settings.toggle.variant ?? "sky"];
  function update(patch: Partial<ThemeSettings>) { setSettings(current => ({ ...current, ...patch })); }
  function updateToggle(patch: Partial<ThemeSettings["toggle"]>) {
    setSettings(current => ({ ...current, toggle: { ...current.toggle, ...patch } }));
  }
  function changeTime(key: "dayStart" | "nightStart", value: string) {
    const other = key === "dayStart" ? settings.schedule.nightStart : settings.schedule.dayStart;
    if (!validTime(value) || value === other) { setScheduleError("请使用有效时间，白天与黑夜开始时间不能相同。"); return; }
    setScheduleError("");
    update({ schedule: { ...settings.schedule, [key]: value } });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFeedback({ code, text: "已复制完整示例，包含当前全部参数。" });
    } catch {
      if (codeRef.current) {
        const range = document.createRange();
        range.selectNodeContents(codeRef.current);
        const selection = window.getSelection();
        selection?.removeAllRanges(); selection?.addRange(range);
      }
      setCopyFeedback({ code, text: "剪贴板不可用，已选中代码，请手动复制。" });
    }
  }

  return <div className="mx-auto grid max-w-7xl gap-5 p-2 text-app-text sm:p-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="mb-2 text-xs font-semibold tracking-[.2em] text-app-primary">THEME STUDIO</p><h1 className="text-2xl font-semibold sm:text-3xl">让每个时刻，都有合适的主题</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-app-secondary">分别调配白天与黑夜，调整夜色深度，选择自动切换方式。修改即时应用到项目页面，并自动保存到本地。</p></div>
      <Button onClick={() => { setSettings(normalizeThemeSettings(defaultThemeSettings)); setScheduleError(""); }}>恢复默认配置</Button>
    </header>
    {storageError && <p role="alert" className={panel}>{storageError}</p>}

    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
      <section className={`${panel} grid gap-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">切换方式</h2><Tag>{mode === "dark" ? "当前 · 黑夜" : "当前 · 白天"}</Tag></div>
        <DropdownSelect<ThemeSettings["policy"]> appearance="theme" className="contents" aria-label="主题切换方式" value={settings.policy}
          onChange={policy => { if (policy !== undefined) update({ policy }); }} options={[
          { value: "manual", label: "手动选择" }, { value: "local", label: "按本地时间" }, { value: "server", label: "按服务器时间" }, { value: "system", label: "跟随系统外观" },
        ]} />
        <Field label="日夜按钮风格"><DropdownSelect appearance="theme" className="contents" aria-label="日夜按钮风格" value={settings.toggle.variant} placeholder=""
          options={variantOptions} onChange={variant => { if (variant !== undefined) updateToggle({ variant }); }} /></Field>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ThemeToggle {...settings.toggle} mode={mode} onChange={setMode} />
          {settings.toggle.variant !== "segmented" && <Segmented aria-label="手动选择主题" value={mode}
            options={[{ value: "light", label: "白天" }, { value: "dark", label: "黑夜" }]} onChange={setMode} />}
        </div>
        <p role="status" className="text-sm leading-6 text-app-secondary">{clockStatus}{syncFailed ? "。将在下次校准或回到页面时重试。" : ""}</p>
        <p className="text-xs leading-5 text-app-secondary">点击切换按钮会转为手动模式。需要恢复自动切换时，重新选择对应方式。</p>
        {(settings.policy === "local" || settings.policy === "server") && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="白天开始"><Input aria-label="白天开始时间" type="time" value={settings.schedule.dayStart} onChange={event => changeTime("dayStart", event.target.value)} /></Field>
            <Field label="黑夜开始"><Input aria-label="黑夜开始时间" type="time" value={settings.schedule.nightStart} onChange={event => changeTime("nightStart", event.target.value)} /></Field>
          </div>
          <p className="text-xs text-app-secondary">支持跨午夜时段；本地模式使用设备时区，服务器模式使用下面指定的时区。</p>
          {scheduleError && <p role="alert" className="text-sm">{scheduleError}</p>}
        </>}
        {settings.policy === "server" && <ServerSettings key={`${settings.schedule.serverUrl}|${settings.schedule.serverTimeZone}`} settings={settings} onChange={schedule => update({ schedule })} />}
      </section>

      <section className={`${panel} grid gap-5`} style={{ boxShadow: "var(--app-shadow)" }} aria-label="真实应用外观预览">
        <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold tracking-widest text-app-primary">LIVE PREVIEW</span><span className="text-xs text-app-secondary">跟随当前主题</span></div>
        <div><h2 className="text-xl font-semibold">工作空间设置</h2><p className="mt-2 text-sm text-app-secondary">页面、卡片、文字和交互状态一起预览。</p></div>
        <Input aria-label="预览工作空间名称" value={previewName} onChange={event => { setPreviewName(event.target.value); setSaved(false); }} />
        <div className="rounded-[var(--app-radius)] border border-app-divider bg-app-selected p-4"><strong>主题已应用</strong><p className="mt-2 text-sm text-app-secondary">试试按钮悬停、按下，以及输入框聚焦状态。</p></div>
        <div className="flex flex-wrap gap-2"><Button type="primary" onClick={() => setSaved(true)}>保存设置</Button><Button onClick={() => { setPreviewName("我的工作空间"); setSaved(false); }}>重置名称</Button><Button disabled>不可用</Button></div>
        <div role="status" className="min-h-5 text-sm text-app-secondary">{saved ? `已保存预览名称：${previewName || "未填写"}` : "这里只保存预览状态。"}</div>
        <div className="border-t border-app-divider pt-3"><Button type="link" className="!px-0" onClick={() => setPaletteMode(mode)}>编辑当前配色</Button></div>
        <div className="grid grid-cols-4 gap-2">{(["page", "surface", "elevated", "input"] as const).map((key, index) => <div key={key} className="grid gap-2 text-center text-xs text-app-secondary"><span className="h-9 rounded border border-app-border" style={{ background: palette[key] }} /><span>{["页面", "卡片", "浮层", "输入框"][index]}</span><span>{palette[key]}</span></div>)}</div>
      </section>
    </div>

    <section className={panel}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">独立配置两套配色</h2><Button onClick={() => setMode(paletteMode)}>预览{paletteMode === "light" ? "白天" : "黑夜"}配色</Button></div>
      <ResponsiveTabs activeKey={paletteMode} onChange={key => setPaletteMode(key as ThemeMode)} items={(["light", "dark"] as const).map(target => ({
        key: target, label: target === "light" ? "白天配色" : "黑夜配色", children: <div className="grid gap-6 pt-3">
          {target === "dark" && <div className="rounded-[var(--app-radius)] bg-app-page p-4">
            <DepthControls />
            <p className="mt-8 text-xs leading-5 text-app-secondary">深度只调整页面、卡片、浮层与输入框背景；50 时采用下方原始色值。文字、按钮和强调色独立配置。</p>
          </div>}
          {groups.map(group => <div key={group.title}><h3 className="mb-4 font-medium">{group.title}</h3><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{group.fields.map(([key, label]) => <ColorField key={key} label={label} group={target} field={key} />)}</div></div>)}
        </div>,
      }))} />
    </section>

    <section className={panel}>
      <h2 className="mb-5 text-lg font-semibold">尺寸、阴影与切换动画</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="圆角（0–32 px）"><InputNumber aria-label="主题圆角" min={0} max={32} value={settings.radius} onChange={value => value !== null && update({ radius: value })} /></Field>
        <Field label="基础字号（12–24 px）"><InputNumber aria-label="基础字号" min={12} max={24} value={settings.fontSize} onChange={value => value !== null && update({ fontSize: value })} /></Field>
        <Field label="阴影浓度（0–60%）"><InputNumber aria-label="阴影浓度" min={0} max={60} value={settings.shadowOpacity} onChange={value => value !== null && update({ shadowOpacity: value })} /></Field>
        <Field label="按钮基础尺寸（64–160 px）"><InputNumber aria-label="按钮基础尺寸" min={64} max={160} value={settings.toggle.size} onChange={value => value !== null && updateToggle({ size: value })} /></Field>
        <Field label="动画时长（0–2000 ms）"><InputNumber aria-label="切换动画时长" min={0} max={2000} step={50} value={settings.toggle.duration} onChange={value => value !== null && updateToggle({ duration: value })} /></Field>
        <div className="flex flex-wrap gap-6"><Field label="开启动画"><Switch aria-label="开启动画" className="w-fit" checked={settings.toggle.animated} onChange={animated => updateToggle({ animated })} /></Field><Field label="显示主题文字"><Switch aria-label="显示主题文字" className="w-fit" checked={settings.toggle.showLabel} onChange={showLabel => updateToggle({ showLabel })} /></Field></div>
      </div>
      {colorKeys.length > 0 && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{toggleColors.filter(([key]) => colorKeys.includes(key)).map(([key, label]) => <ColorField key={key} label={label} group="toggle" field={key} />)}</div>}
      <p className="mt-4 text-xs text-app-secondary">页面配色即时更新，动画用于太阳／月亮切换。系统开启“减少动态效果”时，按钮过渡自动停用。</p>
    </section>

    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">复制当前配置，直接使用</h2>
        <PresetButton code={code}
          params={{ settings }}>
          <Button type="primary" onClick={copy}>复制完整示例</Button>
        </PresetButton></div>
      <p className="mt-3 text-sm leading-6 text-app-secondary">将 Theme 组件文件夹放入目标 React + Ant Design 项目，再复制下面的入口示例。包含完整参数、状态和事件；服务器模式同时包含 Axios 请求函数。当前项目会记住配置，复制的示例使用组件状态。</p>
      <p role="status" className="mt-2 text-sm">{copyFeedback.code === code && copyFeedback.text}</p>
      <pre className="mt-4 max-h-[420px] overflow-auto rounded-[var(--app-radius)] bg-app-page p-4 text-xs leading-6"><code ref={codeRef}>{code}</code></pre>
    </section>
  </div>;
}

function ServerSettings({ settings, onChange }: { settings: ThemeSettings; onChange: (schedule: ThemeSettings["schedule"]) => void }) {
  const [url, setUrl] = useState(settings.schedule.serverUrl);
  const [zone, setZone] = useState(settings.schedule.serverTimeZone);
  const [error, setError] = useState("");
  function apply() {
    if (!validTimeZone(zone.trim())) { setError("请输入有效时区，例如 Asia/Shanghai 或 UTC。"); return; }
    try {
      const parsed = new URL(url.trim(), window.location.origin);
      if (url.trim() && (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password)) throw new Error();
    } catch { setError("请输入有效的 HTTP(S) 时间接口或 /api/time 这样的相对地址。"); return; }
    setError(""); onChange({ ...settings.schedule, serverUrl: url.trim(), serverTimeZone: zone.trim() });
  }
  return <div className="grid gap-4 border-t border-app-divider pt-4">
    <Field label="服务器时间接口"><Input aria-label="服务器时间接口" allowClear placeholder="留空使用设备时间模拟，或填写 /api/time" value={url} onChange={event => setUrl(event.target.value)} /></Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="时间判定时区"><Input aria-label="服务器时间判定时区" placeholder="Asia/Shanghai" value={zone} onChange={event => setZone(event.target.value)} /></Field><Field label="校准间隔（1–60 分钟）"><InputNumber aria-label="服务器校准间隔" min={1} max={60} value={settings.schedule.syncMinutes} onChange={value => value !== null && onChange({ ...settings.schedule, syncMinutes: value })} /></Field></div>
    <Button className="w-fit" onClick={apply}>应用接口与时区</Button>
    {error && <p role="alert" className="text-sm">{error}</p>}
    <p className="text-xs leading-5 text-app-secondary">接口需返回带时区的 utcTime，例如 {JSON.stringify({ utcTime: "2026-11-15T10:00:00Z" })}。首次获取失败使用设备时间；后续失败沿用上次校准时间。跨域接口须允许当前网站访问。</p>
  </div>;
}
