import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef } from "react";
import { Button, ColorPicker, Input, InputNumber, Segmented, Slider, Switch, message, theme } from "antd";
import { CommonIcon, DropdownSelect } from "../../uiComponents";
import type { DropdownAnimation, DropdownSelectProps, PriorityLevel } from "../../uiComponents";
import { copyText } from "../../utils/copyText/copyText";

const priorities: { value: string; label: string; level: PriorityLevel; aliases: string[]; disabled?: boolean }[] = [
  { value: "low", label: "低", level: "low", aliases: ["低优先级"] },
  { value: "normal", label: "普通", level: "normal", aliases: ["普通优先级", "medium"] },
  { value: "high", label: "高", level: "high", aliases: ["高优先级"] },
  { value: "urgent", label: "紧急（暂不可选）", level: "high", aliases: ["紧急优先级"], disabled: true },
];
const options = priorities.map(({ level, ...option }) => ({
  ...option, icon: <CommonIcon name="priority" level={level} size={16} />,
}));

const initial = {
  placeholder: "选择优先级", fontSize: 16, width: 320, radius: 8, optionHeight: 36, listHeight: 256,
  placement: "bottomLeft" as NonNullable<DropdownSelectProps["placement"]>,
  disabled: false, allowClear: true, searchable: true, mask: false, maskOpacity: 0.28,
  sticky: false, stickyOffset: 16,
  animation: "roll" as DropdownAnimation, animationDuration: 280,
};
const dimensions = [
  ["fontSize", "字号", 12, 32], ["width", "宽度", 96, 640], ["radius", "圆角", 0, 24],
  ["optionHeight", "选项高度", 24, 80], ["listHeight", "列表最大高度", 64, 480],
] as const;
const colorFields = [
  ["textColor", "文字颜色"], ["backgroundColor", "背景颜色"], ["popupTextColor", "面板文字"],
  ["popupBackgroundColor", "面板背景"], ["selectedColor", "选中文字"], ["selectedBackgroundColor", "选中背景"],
  ["maskColor", "遮罩颜色"],
] as const;
type ColorKey = (typeof colorFields)[number][0];
const panel = "min-w-0 space-y-4 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-5";
const grid = "grid grid-cols-1 gap-3 sm:grid-cols-2";

function RangeSetting({ label, value, min, max, step = 1, unit, disabled, onChange }: {
  label: string; value: number; min: number; max: number; step?: number;
  unit: string; disabled?: boolean; onChange: (value: number) => void;
}) {
  return <div role="group" aria-label={label} className="min-w-0">
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <InputNumber<number> aria-label={label + "数值"} size="small" suffix={unit} precision={0}
        min={min} max={max} step={step} disabled={disabled} value={value}
        onChange={next => { if (next !== null && next >= min && next <= max) onChange(next); }} />
    </div>
    <Slider ariaLabelForHandle={label} min={min} max={max} step={step} disabled={disabled}
      value={value} onChange={onChange} tooltip={{ formatter: n => `${n} ${unit}` }} />
  </div>;
}

export default function DropdownShowcase() {
  const [settings, setSettings] = usePresetState("settings", initial);
  const [colors, setColors] = usePresetState<Partial<Record<ColorKey, string>>>("colors", {});
  const [value, setValue] = usePresetState<string | undefined>("value", "normal");
  const [messageApi, messages] = message.useMessage();
  const details = useRef<HTMLDetailsElement>(null);
  const { token } = theme.useToken();
  const fallbackColors: Record<ColorKey, string> = {
    textColor: token.colorText, backgroundColor: token.colorBgContainer,
    popupTextColor: colors.textColor ?? token.colorText, popupBackgroundColor: colors.backgroundColor ?? token.colorBgElevated,
    selectedColor: colors.popupTextColor ?? colors.textColor ?? token.colorText,
    selectedBackgroundColor: token.controlItemBgActive, maskColor: "#12221c",
  };
  function update<K extends keyof typeof initial>(key: K, next: typeof initial[K]) {
    setSettings(previous => previous[key] === next ? previous : { ...previous, [key]: next });
  }
  const [empty, setEmpty] = usePresetState("empty", false);
  const [emptyText, setEmptyText] = usePresetState("emptyText", "暂无可选项");
  const config = { ...settings, ...fallbackColors, ...colors, ...(empty && { emptyText: emptyText.trim() || "暂无可选项" }) };
  const selected = empty ? undefined : value;
  const snippet = [
    'import { useState } from "react";',
    'import { DropdownSelect } from "./uiComponents/DropdownSelect";',
    ...(empty ? [] : [
      'import { CommonIcon } from "./uiComponents/CommonIcon";',
      '',
      'const options = [',
      ...priorities.map(({ level, ...option }) =>
        `  { ...${JSON.stringify(option)}, icon: <CommonIcon name="priority" level="${level}" size={16} /> },`),
      '];', '',
    ]),
    'export default function PrioritySelect() {',
    `  const [value, setValue] = useState<string | undefined>(${JSON.stringify(selected) ?? "undefined"});`,
    `  return <DropdownSelect<string> aria-label="优先级" options={${empty ? "[]" : "options"}} value={value} onChange={setValue}`,
    ...Object.entries(config).map(([key, val]) => `    ${key}={${JSON.stringify(val)}}`),
    '  />;', '}',
  ].join("\n");

  async function copyComponent() {
    if (await copyText(snippet)) messageApi.success("已复制当前配置的下拉框");
    else {
      if (details.current) details.current.open = true;
      messageApi.warning("无法写入剪贴板，请手动复制下方代码。");
    }
  }
  return <main className="mx-auto max-w-7xl space-y-4 p-2 text-app-text sm:p-4">
    {messages}
    <h1 className="text-2xl font-semibold"><WorkbenchText>下拉框</WorkbenchText></h1>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,1fr)]">
      <section className={settings.sticky ? panel + " lg:sticky" : panel}
        style={{ top: settings.sticky ? settings.stickyOffset : undefined }}>
        <h2 className="text-lg font-semibold">编辑任务</h2>
        <div><p className="text-sm text-app-secondary">任务名称</p><p>适配移动端导航</p></div>
        <div className="space-y-1"><label htmlFor="task-priority">优先级</label>
          <DropdownSelect<string> id="task-priority" {...config} options={empty ? [] : options} value={selected} onChange={setValue} />
        </div>
        <div className="border-t border-app-border pt-3"><p className="text-sm text-app-secondary">负责人</p><p>林然</p></div>
      </section>
      <div className="min-w-0 space-y-4">
      <section className={panel}>
        <label className="flex items-center justify-between gap-2">模拟无选项
          <Switch aria-label="模拟无选项" checked={empty} onChange={setEmpty} /></label>
        {empty && <label>无选项提示<Input value={emptyText} onChange={e => setEmptyText(e.target.value)} /></label>}
        <h2 className="text-lg font-semibold">展开与收起</h2>
        <div className="flex flex-wrap items-center justify-between gap-2"><span>动画效果</span>
          <Segmented<DropdownAnimation> aria-label="动画效果" value={settings.animation} onChange={next => update("animation", next)}
            options={[{value:"none",label:"无"},{value:"fade",label:"淡入淡出"},{value:"slide",label:"滑动"},{value:"roll",label:"卷轴"}]} /></div>
        <RangeSetting label="动画时长" min={0} max={1500} step={10} unit="ms" disabled={settings.animation === "none"}
          value={settings.animationDuration} onChange={n => update("animationDuration", n)} />
        <div className="flex items-center justify-between"><span>滚动时吸顶（粘连）</span>
          <Switch aria-label="滚动时吸顶（粘连）" checked={settings.sticky} onChange={next => update("sticky", next)} /></div>
        <RangeSetting label="吸顶间距" min={0} max={120} unit="px" disabled={!settings.sticky}
          value={settings.stickyOffset} onChange={n => update("stickyOffset", n)} />
        <div className="flex items-center justify-between"><span>展开时显示遮罩</span>
          <Switch aria-label="展开时显示遮罩" checked={settings.mask} onChange={next => update("mask", next)} /></div>
        <RangeSetting label="遮罩不透明度" min={0} max={100} unit="%" disabled={!settings.mask}
          value={Math.round(settings.maskOpacity * 100)} onChange={n => update("maskOpacity", n / 100)} />
        <label className="flex flex-wrap items-center justify-between gap-2">首选展开位置
          <select className="rounded border border-app-border bg-app-surface px-2 py-1" value={settings.placement}
            onChange={e => update("placement", e.target.value as typeof settings.placement)}>
            <option value="bottomLeft">下方靠左</option><option value="bottomRight">下方靠右</option>
            <option value="topLeft">上方靠左</option><option value="topRight">上方靠右</option>
          </select></label>
      </section>
      <section className={panel}>
        <h2 className="text-lg font-semibold"><WorkbenchText>外观</WorkbenchText></h2>
        <div className="space-y-2">{dimensions.map(([key, label, min, max]) => <RangeSetting key={key}
          label={label} min={min} max={max} unit="px" value={settings[key]} onChange={n => update(key, n)} />)}</div>
        <div className={grid}>{colorFields.map(([key, label]) => <div key={key} className="flex items-center justify-between gap-2">
          <span>{label}</span><ColorPicker aria-label={label} disabledAlpha format="hex" value={colors[key] ?? fallbackColors[key]}
            onChangeComplete={next => setColors(previous => ({ ...previous, [key]: next.toHexString() }))}>
            <button type="button" aria-label={label} className="h-8 w-10 rounded border border-app-border"
              style={{ backgroundColor: colors[key] ?? fallbackColors[key] }} />
          </ColorPicker></div>)}</div>
        <Button size="small" onClick={() => setColors({})}>恢复默认配色</Button>
      </section>
      <section className={panel}>
        <h2 className="text-lg font-semibold">选择规则</h2>
        <label className="grid gap-1">占位文字<Input value={settings.placeholder} onChange={e => update("placeholder", e.target.value)} /></label>
        {([["searchable","允许搜索"],["allowClear","允许清空"],["disabled","禁用下拉框"]] as const).map(([key,label]) =>
          <div className="flex items-center justify-between gap-2" key={key}><span>{label}</span>
            <Switch aria-label={label} checked={settings[key]} onChange={checked => update(key, checked)} /></div>)}
        {!empty && <p className="text-sm text-app-secondary">搜索「pt」「putong」或「medium」均可找到「普通」。</p>}
      </section>
      </div>
    </div>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">当前配置的 React 用法</h2>
        <PresetButton code={snippet}
          params={{ settings, colors, value, empty, emptyText }}>
          <Button type="primary" onClick={copyComponent}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton></div>
      <details ref={details}><summary className="cursor-pointer">查看组件代码</summary>
        <pre className="mt-2 max-h-96 overflow-auto rounded bg-app-elevated p-3 text-xs"><code>{snippet}</code></pre></details>
    </section>
  </main>;
}
