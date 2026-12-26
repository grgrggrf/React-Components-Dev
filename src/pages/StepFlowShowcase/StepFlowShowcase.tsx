import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useMemo, useRef } from "react";
import { Button, ColorPicker, Segmented, Slider, Switch, message } from "antd";
import { CommonIcon, DropdownSelect, StepFlow } from "../../uiComponents";
import type { CommonIconName, StepFlowDirection, StepFlowItem, StepFlowLineStyle, StepFlowMode, StepFlowShape, StepFlowStatus } from "../../uiComponents";
import { copyText } from "../../utils/copyText/copyText";
import styles from "./StepFlowShowcase.module.css";

type StudioMode = "flow" | "content" | "navigation" | "compact" | "custom";
type EditableStep = { title: string; description: string; badge: string; status: StepFlowStatus; icon: CommonIconName };

const initialSteps: EditableStep[] = [
  { title: "创建项目", description: "已完成", badge: "", status: "finish", icon: "check" },
  { title: "配置成员", description: "进行中", badge: "当前", status: "process", icon: "users" },
  { title: "上传资料", description: "等待", badge: "", status: "wait", icon: "upload" },
  { title: "完成发布", description: "等待", badge: "", status: "wait", icon: "rocket" },
];
const modeOptions = [
  { value: "flow", label: "真实流程" }, { value: "content", label: "带内容" }, { value: "navigation", label: "导航步骤" },
  { value: "compact", label: "紧凑移动端" }, { value: "custom", label: "自定义" },
] as const;
const directionOptions = [{ value: "auto", label: "自适应" }, { value: "horizontal", label: "横向" }, { value: "vertical", label: "纵向" }] as const;
const shapeOptions = [{ value: "circle", label: "圆形" }, { value: "rounded", label: "圆角方形" }, { value: "square", label: "方形" }, { value: "pill", label: "胶囊" }] as const;
const lineOptions = [{ value: "solid", label: "实线" }, { value: "dashed", label: "虚线" }, { value: "gradient", label: "渐变" }] as const;
const statusOptions: { value: StepFlowStatus; label: string }[] = ["wait", "process", "finish", "error", "disabled", "skipped"].map(value => ({ value: value as StepFlowStatus, label: ({ wait: "等待", process: "进行中", finish: "完成", error: "错误", disabled: "禁用", skipped: "跳过" } as Record<string, string>)[value] }));
const iconOptions = (["check", "users", "upload", "rocket", "folder", "shield-check", "credit-card", "truck"] as CommonIconName[]).map(value => ({ value, label: value }));

function quote(value: string) { return JSON.stringify(value); }

export default function StepFlowShowcase() {
  const [studioMode, setStudioMode] = usePresetState<StudioMode>("studioMode", "flow");
  const [steps, setSteps] = usePresetState("steps", initialSteps);
  const [current, setCurrent] = usePresetState("current", 1);
  const [direction, setDirection] = usePresetState<StepFlowDirection>("direction", "auto");
  const [shape, setShape] = usePresetState<StepFlowShape>("shape", "circle");
  const [lineStyle, setLineStyle] = usePresetState<StepFlowLineStyle>("lineStyle", "solid");
  const [size, setSize] = usePresetState("size", 34);
  const [color, setColor] = usePresetState("color", "#2563eb");
  const [completedColor, setCompletedColor] = usePresetState("completedColor", "#159669");
  const [waitingColor, setWaitingColor] = usePresetState("waitingColor", "#94a3b8");
  const [errorColor, setErrorColor] = usePresetState("errorColor", "#d44d5c");
  const [lineColor, setLineColor] = usePresetState("lineColor", "#dbe5f2");
  const [clickable, setClickable] = usePresetState("clickable", true);
  const [linear, setLinear] = usePresetState("linear", false);
  const [showControls, setShowControls] = usePresetState("showControls", false);
  const [animated, setAnimated] = usePresetState("animated", true);
  const [empty, setEmpty] = usePresetState("empty", false);
  const [useIcons, setUseIcons] = usePresetState("useIcons", false);
  const [messageApi, messageContext] = message.useMessage();
  const code = useRef<HTMLDetailsElement>(null);
  const active = Math.min(Math.max(current, 0), Math.max(steps.length - 1, 0));
  const componentMode: StepFlowMode = studioMode === "navigation" ? "navigation" : studioMode === "compact" ? "compact" : "default";
  const configuredItems = useMemo<StepFlowItem[]>(() => steps.map(item => ({
    title: item.title || "未命名步骤",
    description: item.description || undefined,
    badge: item.badge || undefined,
    status: item.status,
    icon: useIcons ? <CommonIcon name={item.icon} size={Math.max(16, size * .52)} color="currentColor" /> : undefined,
  })), [size, steps, useIcons]);
  const config = { items: empty ? [] : configuredItems, current: active, mode: componentMode, direction, shape, size, lineStyle, color, completedColor, waitingColor, errorColor, lineColor, clickable, linear, showControls: showControls || componentMode === "compact", animated };
  const snippet = useMemo(() => {
    const itemText = (empty ? [] : steps).map(item => {
      const entries = [`title: ${quote(item.title || "未命名步骤")}`, item.description && `description: ${quote(item.description)}`, item.badge && `badge: ${quote(item.badge)}`, `status: ${quote(item.status)}`].filter(Boolean);
      if (useIcons) entries.push(`icon: <CommonIcon name=${quote(item.icon)} size={${Math.max(16, size * .52)}} color="currentColor" />`);
      return `    { ${entries.join(", ")} },`;
    }).join("\n");
    const attributes = [
      `mode=${quote(componentMode)}`, `direction=${quote(direction)}`, `shape=${quote(shape)}`, `size={${size}}`,
      `lineStyle=${quote(lineStyle)}`, `color=${quote(color)}`, `completedColor=${quote(completedColor)}`,
      `waitingColor=${quote(waitingColor)}`, `errorColor=${quote(errorColor)}`, `lineColor=${quote(lineColor)}`,
      !clickable && "clickable={false}", linear && "linear", (showControls || componentMode === "compact") && "showControls", !animated && "animated={false}",
    ].filter(Boolean).join("\n      ");
    const content = studioMode === "content"
      ? ["      >", "      <section>当前步骤的业务表单、说明或校验结果。</section>", "    </StepFlow>;"]
      : ["      />;"];
    return [
      'import { useState } from "react";',
      'import { StepFlow } from "./uiComponents/StepFlow";',
      ...(!empty && useIcons ? ['import { IconGlyph as CommonIcon } from "./shared/icons/IconGlyph";'] : []), "",
      "export default function Example() {", `  const [current, setCurrent] = useState(${active});`, "  return <StepFlow", `      ${attributes}`, "      current={current}", "      onChange={setCurrent}", "      items={[", itemText, "      ]}", ...content, "}",
    ].join("\n");
  }, [empty, active, animated, color, completedColor, componentMode, direction, errorColor, lineColor, lineStyle, linear, shape, showControls, size, steps, studioMode, useIcons, waitingColor, clickable]);

  function updateActive(change: Partial<EditableStep>) {
    setSteps(previous => previous.map((item, index) => index === active ? { ...item, ...change } : item));
  }
  async function copy() {
    if (await copyText(snippet)) messageApi.success("已复制当前配置的步骤条组件");
    else { if (code.current) code.current.open = true; messageApi.warning("请手动复制下方代码。"); }
  }
  function colorField(label: string, value: string, onChange: (next: string) => void) {
    return <div className={styles.colorField}><span>{label}</span><ColorPicker disabledAlpha value={value} onChangeComplete={next => onChange(next.toHexString())}>
      <button type="button" aria-label={label} style={{ backgroundColor: value }} />
    </ColorPicker></div>;
  }

  return <main className="mx-auto max-w-6xl space-y-4 p-2 text-app-text sm:p-4">
    {messageContext}<h1 className="text-2xl font-semibold"><WorkbenchText>步骤条</WorkbenchText></h1>
    <div>
      <Segmented<StudioMode> aria-label="步骤条模式" value={studioMode} options={[...modeOptions]} onChange={setStudioMode} />
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,1fr)]">
      <section className={styles.preview}>
        <div><p className={styles.eyebrow}>STEP FLOW</p><h2>创建项目</h2><p>按步骤完成工作台的首次配置。</p></div>
        <StepFlow {...config} onChange={setCurrent}>
          {studioMode === "content" && <div className={styles.contentCard}><strong>{steps[active]?.title || "当前步骤"}</strong><span>真实业务中，这里承载当前步骤的表单、说明或异步校验结果。</span></div>}
        </StepFlow>
      </section>
      <section className={styles.settings}>
        <h2><WorkbenchText>步骤设置</WorkbenchText></h2>
        <label>模拟暂无步骤 <Switch aria-label="模拟暂无步骤" checked={empty} onChange={setEmpty} /></label>
        <div><label htmlFor="step-direction">方向</label><DropdownSelect<StepFlowDirection> id="step-direction" width="100%" animation="none" value={direction} options={[...directionOptions]} onChange={value => value && setDirection(value)} /></div>
        {componentMode !== "compact" && <><div><label htmlFor="step-shape">图标形状</label><DropdownSelect<StepFlowShape> id="step-shape" width="100%" animation="none" value={shape} options={[...shapeOptions]} onChange={value => value && setShape(value)} /></div>
          <div><label htmlFor="step-line">连接线</label><DropdownSelect<StepFlowLineStyle> id="step-line" width="100%" animation="none" value={lineStyle} options={[...lineOptions]} onChange={value => value && setLineStyle(value)} /></div>
          <label className={styles.range}>图标大小 <output>{size} px</output><Slider ariaLabelForHandle="图标大小" min={24} max={64} value={size} onChange={setSize} /></label></>}
        {colorField("当前步骤颜色", color, setColor)}{colorField("完成步骤颜色", completedColor, setCompletedColor)}
        {colorField("等待步骤颜色", waitingColor, setWaitingColor)}{colorField("错误步骤颜色", errorColor, setErrorColor)}{colorField("连接线颜色", lineColor, setLineColor)}
        <label className={styles.switch}><span>可点击跳转</span><Switch checked={clickable} onChange={setClickable} /></label>
        <label className={styles.switch}><span>限制按顺序前进</span><Switch checked={linear} onChange={setLinear} /></label>
        <label className={styles.switch}><span>显示上一步与下一步</span><Switch checked={showControls} onChange={setShowControls} /></label>
        <label className={styles.switch}><span>切换动画</span><Switch checked={animated} onChange={setAnimated} /></label>
        <label className={styles.switch}><span>自定义图标</span><Switch checked={useIcons} onChange={setUseIcons} /></label>
        <div className={styles.editor}><h3>当前第 {active + 1} 步</h3>
          <label>文字<input value={steps[active]?.title ?? ""} maxLength={18} onChange={event => updateActive({ title: event.target.value })} /></label>
          <label>副文字<input value={steps[active]?.description ?? ""} maxLength={30} onChange={event => updateActive({ description: event.target.value })} /></label>
          <label>徽记<input value={steps[active]?.badge ?? ""} maxLength={12} onChange={event => updateActive({ badge: event.target.value })} /></label>
          <label htmlFor="step-status">状态</label><DropdownSelect<StepFlowStatus> id="step-status" width="100%" animation="none" value={steps[active]?.status} options={statusOptions} onChange={value => value && updateActive({ status: value })} />
          {useIcons && <><label htmlFor="step-icon">图标</label><DropdownSelect<CommonIconName> id="step-icon" width="100%" animation="none" value={steps[active]?.icon} options={iconOptions} onChange={value => value && updateActive({ icon: value })} /></>}
        </div>
      </section>
    </div>
    <section className={styles.copy}><div><h2>当前配置的 React 用法</h2>
      <PresetButton code={snippet}
        params={{
          studioMode, steps, current, direction, shape, lineStyle, size, color, completedColor,
          waitingColor, errorColor, lineColor, clickable, linear, showControls, animated, empty,
          useIcons,
        }}>
        <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
      </PresetButton></div>
      <details ref={code}><summary>查看组件代码</summary><pre><code>{snippet}</code></pre></details>
    </section>
  </main>;
}
