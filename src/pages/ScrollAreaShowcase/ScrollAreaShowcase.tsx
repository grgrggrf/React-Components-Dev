import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef } from "react";
import { Button, ColorPicker, Slider, Switch, message } from "antd";
import { DropdownSelect } from "../../uiComponents";
import type { ScrollAreaProps } from "../../uiComponents";
import { copyText } from "../../utils/copyText/copyText";
import { ScrollPreview } from "./ScrollPreview";
import previewSource from "./ScrollPreview.tsx?raw";

const axes = { vertical: "纵向列表", horizontal: "横向卡片" };
const policies = { always: "始终显示", hover: "悬停或操作时", scroll: "滚动时" };
const variants = { icon: "图标滑块", bar: "条形滑块" };
const glyphs = { star: "星星", leaf: "叶子", rocket: "火箭" };
const shapes = { pill: "胶囊", rounded: "圆角矩形", square: "直角矩形" };
const plates = { same: "沿用原样", circle: "圆形底托", rounded: "圆角方形底托", diamond: "菱形底托" };
const pressedGlyphs = { same: "沿用原图标", ...glyphs };
const baseCode = previewSource.replaceAll('from "../../uiComponents/', 'from "./uiComponents/');
const row = "flex items-center justify-between gap-2";

function Choice<T extends string>({ label, options, value, onChange }: {
  label: string; options: Record<T, string>; value: T; onChange: (value: T) => void;
}) {
  return <div className="grid gap-1"><span>{label}</span>
    <DropdownSelect<T> aria-label={label} animation="none" width="100%" value={value}
      options={(Object.keys(options) as T[]).map(key => ({ value: key, label: options[key] }))}
      onChange={next => { if (next !== undefined) onChange(next); }} />
  </div>;
}

function Range({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (n: number) => void;
}) {
  return <div><div className={row}><span>{label}</span><output>{value} px</output></div>
    <Slider ariaLabelForHandle={label} value={value} min={min} max={max} onChange={onChange} /></div>;
}

function Paint({ label, value, onChange }: { label: string; value: string; onChange: (s: string) => void }) {
  return <div className={row}><span>{label}</span>
    <ColorPicker value={value} disabledAlpha onChangeComplete={color => onChange(color.toHexString())}>
      <button type="button" aria-label={label} className="h-8 w-10 rounded border border-app-border" style={{ backgroundColor: value }} />
    </ColorPicker></div>;
}

export default function ScrollAreaShowcase() {
  const [axis, setAxis] = usePresetState<keyof typeof axes>("axis", "vertical");
  const [policy, setPolicy] = usePresetState<keyof typeof policies>("policy", "always");
  const [variant, setVariant] = usePresetState<keyof typeof variants>("variant", "icon");
  const [shape, setShape] = usePresetState<keyof typeof shapes>("shape", "pill");
  const [icon, setIcon] = usePresetState<keyof typeof glyphs>("icon", "star");
  const [pressIcon, setPressIcon] = usePresetState<keyof typeof pressedGlyphs>("pressIcon", "rocket");
  const [plate, setPlate] = usePresetState<keyof typeof plates>("plate", "circle");
  const [showToggle, setShowToggle] = usePresetState("showToggle", true), [visible, setVisible] = usePresetState("visible", true);
  const [thickness, setThickness] = usePresetState("thickness", 8), [iconSize, setIconSize] = usePresetState("iconSize", 24), [minLength, setMinLength] = usePresetState("minLength", 36);
  const [thumbColor, setThumbColor] = usePresetState("thumbColor", "#428a85"), [trackColor, setTrackColor] = usePresetState("trackColor", "#dce8e7");
  const [recolor, setRecolor] = usePresetState("recolor", true), [pressColor, setPressColor] = usePresetState("pressColor", "#b55c29");
  const [api, messages] = message.useMessage();
  const details = useRef<HTMLDetailsElement>(null);
  const config: Omit<ScrollAreaProps, "children"> = { axis, policy, variant, showToggle, defaultVisible: visible, thickness, thumbColor, trackColor,
    ...(variant === "icon" ? { icon, iconSize, pressedColor: recolor ? pressColor : undefined,
      pressedShape: plate === "same" ? undefined : plate, pressedIcon: pressIcon === "same" ? undefined : pressIcon }
      : { shape, minThumbLength: minLength }) };
  const snippet = baseCode + "\nexport default function Example() {\n  return <ScrollPreview\n" +
    Object.entries(config).filter(([, v]) => v !== undefined).map(([key, value]) => `    ${key}={${JSON.stringify(value)}}`).join("\n") +
    "\n  />;\n}\n";
  async function copy() {
    if (await copyText(snippet)) api.success("已复制当前配置的滚动条");
    else { if (details.current) details.current.open = true; api.warning("请手动复制下方代码。"); }
  }

  return <main className="mx-auto max-w-5xl space-y-4 p-2 text-app-text sm:p-4">
    {messages}<h1 className="text-2xl font-semibold"><WorkbenchText>滚动条</WorkbenchText></h1>
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(13rem,17rem)]">
      <ScrollPreview {...config} onVisibleChange={setVisible} />
      <section className="grid min-w-0 gap-3 rounded-xl border border-app-border bg-app-surface p-4">
        <h2 className="font-semibold"><WorkbenchText>滚动条设置</WorkbenchText></h2>
        <div className={row}><span>显示切换按钮</span><Switch aria-label="显示切换按钮" checked={showToggle} onChange={setShowToggle} /></div>
        <Choice label="滚动方向" options={axes} value={axis} onChange={setAxis} />
        <Choice label="显示时机" options={policies} value={policy} onChange={setPolicy} />
        <Choice label="滑块样式" options={variants} value={variant} onChange={setVariant} />
        {variant === "icon" ? <>
          <Choice label="滑块图标" options={glyphs} value={icon} onChange={setIcon} />
          <Range label="图标大小" min={14} max={32} value={iconSize} onChange={setIconSize} />
        </> : <><Choice label="滑块形状" options={shapes} value={shape} onChange={setShape} />
          <Range label="滑块最短长度" min={24} max={100} value={minLength} onChange={setMinLength} /></>}
        <Range label="滚动条粗细" min={4} max={20} value={thickness} onChange={setThickness} />
        <Paint label="滑块颜色" value={thumbColor} onChange={setThumbColor} />
        <Paint label="轨道颜色" value={trackColor} onChange={setTrackColor} />
        {variant === "icon" && <fieldset className="grid gap-3 border-t border-app-divider pt-2">
          <legend className="font-semibold">图标按住效果</legend>
          <div className={row}><span>按住时变色</span><Switch aria-label="按住时变色" checked={recolor} onChange={setRecolor} /></div>
          {recolor && <Paint label="按住颜色" value={pressColor} onChange={setPressColor} />}
          <Choice label="按住时的外形" options={plates} value={plate} onChange={setPlate} />
          <Choice label="按住时的图标" options={pressedGlyphs} value={pressIcon} onChange={setPressIcon} />
        </fieldset>}
      </section>
    </div>
    <section className="rounded-xl border border-app-border bg-app-surface p-4">
      <div className={row}><h2 className="font-semibold">当前配置的 React 用法</h2>
        <PresetButton code={snippet}
          params={{
            axis, policy, variant, shape, icon, pressIcon, plate, showToggle, visible, thickness,
            iconSize, minLength, thumbColor, trackColor, recolor, pressColor,
          }}>
          <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton></div>
      <details ref={details}><summary className="mt-2 cursor-pointer">查看组件代码</summary>
        <pre className="mt-2 max-h-96 overflow-auto bg-app-elevated p-3 text-xs"><code>{snippet}</code></pre></details>
    </section>
  </main>;
}
