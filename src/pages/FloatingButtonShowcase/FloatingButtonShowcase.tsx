import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef } from "react";
import { Button, ColorPicker, Input, InputNumber, Slider, Switch, message } from "antd";
import { DropdownSelect, FloatingActionButton, FloatingIcon } from "../../uiComponents";
import type { FloatingIconName, FloatingIconStyle, FloatingMenuDirection, FloatingActionButtonProps } from "../../uiComponents";
import { copyText } from "../../utils/copyText/copyText";

const contents = [
  { value: "icon", label: "仅图标" }, { value: "both", label: "图标和文字" }, { value: "text", label: "仅文字" },
] satisfies { value: NonNullable<FloatingActionButtonProps["content"]>; label: string }[];
const shapes = [
  { value: "circle", label: "圆形" }, { value: "rounded", label: "圆角矩形" }, { value: "pill", label: "胶囊" },
] satisfies { value: NonNullable<FloatingActionButtonProps["shape"]>; label: string }[];
const icons = [
  { value: "message", label: "对话" }, { value: "service", label: "客服" }, { value: "edit", label: "编辑" },
  { value: "down", label: "向下" }, { value: "top", label: "回到顶部" },
] satisfies { value: FloatingIconName; label: string }[];
const directions: { value: FloatingMenuDirection; label: string }[] = [
  { value: "auto", label: "自动" }, { value: "right", label: "向右" }, { value: "down", label: "向下" },
  { value: "left", label: "向左" }, { value: "up", label: "向上" },
];
const variants: { value: FloatingIconStyle; label: string }[] = [
  { value: "outlined", label: "线框" }, { value: "filled", label: "实心" }, { value: "twotone", label: "双色" },
];
const initialPosition = { x: 0.89, y: 0.86 };
const panel = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-5";
const row = "flex flex-wrap items-center justify-between gap-2";

export default function FloatingButtonShowcase() {
  const [content, setContent] = usePresetState<(typeof contents)[number]["value"]>("content", "icon");
  const [shape, setShape] = usePresetState<(typeof shapes)[number]["value"]>("shape", "circle");
  const [icon, setIcon] = usePresetState<FloatingIconName>("icon", "message");
  const [label, setLabel] = usePresetState("label", "对话");
  const [size, setSize] = usePresetState("size", 52);
  const [color, setColor] = usePresetState("color", "#20324b");
  const [backgroundColor, setBackground] = usePresetState("backgroundColor", "#ffffff");
  const [snapToEdge, setSnap] = usePresetState("snapToEdge", false);
  const [position, setPosition] = usePresetState("position", initialPosition);
  const [locked, setLocked] = usePresetState("locked", false);
  const [mode, setMode] = usePresetState<NonNullable<FloatingActionButtonProps["mode"]>>("mode", "menu");
  const [appearance, setAppearance] = usePresetState<NonNullable<FloatingActionButtonProps["appearance"]>>("appearance", "default");
  const [iconStyle, setIconStyle] = usePresetState<FloatingIconStyle>("iconStyle", "outlined");
  const [secondaryColor, setSecondary] = usePresetState("secondaryColor", "#93c5fd");
  const [menuDirection, setDirection] = usePresetState<FloatingMenuDirection>("menuDirection", "auto");
  const [menuDuration, setDuration] = usePresetState("menuDuration", 180);
  const [flipped, setFlipped] = usePresetState("flipped", false);
  const [badge, setBadge] = usePresetState("badge", true);
  const [badgeCount, setCount] = usePresetState("badgeCount", 8);
  const [badgeColor, setBadgeColor] = usePresetState("badgeColor", "#d93657");
  const scroller = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const [messageApi, messages] = message.useMessage();
  const config = { content, shape, label, size, snapToEdge, mode, appearance, iconName: icon, iconStyle, secondaryColor,
    ...(appearance === "custom" && { color, backgroundColor }), ...(badge && { badgeCount, badgeColor }),
    menuDirection, menuDuration, defaultMenuFlipped: flipped,
    defaultPosition: position, defaultLocked: locked };
  const snippet = [
    'import { FloatingActionButton } from "./uiComponents/FloatingActionButton/FloatingActionButton";', "",
    "export default function FloatingShortcut() {", "  return <FloatingActionButton",
    ...Object.entries(config).map(([key, value]) => `    ${key}={${JSON.stringify(value)}}`),
    "  />;", "}",
  ].join("\n");

  async function copy() {
    if (await copyText(snippet)) messageApi.success("已复制当前配置的悬浮按钮");
    else {
      if (details.current) details.current.open = true;
      messageApi.warning("无法写入剪贴板，请手动复制下方代码。");
    }
  }

  return <main className="mx-auto max-w-6xl space-y-4 p-2 text-app-text sm:p-4">
    {messages}
    <h1 className="text-2xl font-semibold"><WorkbenchText>悬浮图标按钮</WorkbenchText></h1>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)]">
      <section className={panel}>
        <header className={row}><h2 className="text-lg font-semibold"><WorkbenchText>悬浮按钮预览</WorkbenchText></h2>
          <span role="status" className="rounded-full bg-app-selected px-3 py-1 text-sm text-app-primary">
            {locked ? "已锁定" : "可拖动"}</span></header>
        <div className="relative isolate my-4 h-80 overflow-hidden rounded-xl border border-app-border bg-app-page">
          <div ref={scroller} aria-label="预览对话" tabIndex={0} className="h-full overflow-y-auto overscroll-contain p-4 sm:p-6">
          <h3 className="mb-5 font-semibold">悬浮快捷入口</h3>
          <p className="w-fit max-w-[85%] rounded-2xl bg-app-surface px-3 py-2">把快捷入口放在哪里比较顺手？</p>
          <p className="mt-3 ml-auto w-fit max-w-[85%] rounded-2xl bg-app-selected px-3 py-2">我习惯用右手操作，放在右下角。</p>
          <div className="flex min-h-80 flex-col justify-around text-sm text-app-secondary"><p>拖动按钮可以改变菜单方向。</p><p>可以在菜单中锁定位置。</p><p>这里是最新消息。</p></div></div>
          <FloatingActionButton {...config} scope="container" scrollTarget={() => scroller.current} menuFlipped={flipped} onMenuFlip={setFlipped}
            locked={locked} onLockChange={setLocked} onPositionChange={setPosition} />
        </div>
        <p className="text-sm text-app-secondary">{mode === "menu" ? "轻点展开菜单，使用转向图标切换方向，再点一次恢复。锁定后仍可打开菜单。" : mode === "backTop" ? "轻点按钮回到预览对话顶部。" : "按下即可拖动，轻点锁定或解锁。"} 键盘聚焦后可用方向键微调。</p>
      </section>
      <section className={panel + " space-y-4"}>
        <h2 className="text-lg font-semibold"><WorkbenchText>交互与徽标</WorkbenchText></h2>
        <div className={row}><label htmlFor="fab-mode">点击行为</label>
          <DropdownSelect<typeof mode> id="fab-mode" animation="none" width="10rem" value={mode}
            options={[{value:"menu",label:"打开快捷菜单"},{value:"lock",label:"切换位置锁定"},{value:"backTop",label:"回到顶部"}]}
            onChange={v => { if (!v) return; setMode(v); if (v === "backTop") { setIcon("top"); setLabel("回到顶部"); setLocked(false); } }} /></div>
        {mode === "menu" && <>
          <div className={row}><label htmlFor="fab-direction">首选方向</label>
            <DropdownSelect id="fab-direction" animation="none" width="10rem" value={menuDirection} options={directions}
              onChange={v => { if (v) { setDirection(v); setFlipped(false); } }} /></div>
          <div><div className={row}><span>展开与收起</span><span>{menuDuration ? menuDuration + " ms" : "无动画"}</span></div>
            <Slider ariaLabelForHandle="菜单动画时长" min={0} max={600} step={10} value={menuDuration} onChange={setDuration} /></div>
        </>}
        <div className={row}><span>显示数字徽标</span><Switch aria-label="显示数字徽标" checked={badge} onChange={setBadge} /></div>
        {badge && <div className={row}><label htmlFor="fab-count">徽标数字</label>
          <InputNumber<number> id="fab-count" min={0} max={9999} precision={0} value={badgeCount} onChange={v => setCount(v ?? 0)} /></div>}
        <h2 className="border-t border-app-border pt-4 text-lg font-semibold"><WorkbenchText>按钮外观</WorkbenchText></h2>
        <div className={row}><label htmlFor="fab-type">按钮类型</label>
          <DropdownSelect<typeof appearance> id="fab-type" animation="none" width="10rem" value={appearance}
            options={[{value:"default",label:"默认"},{value:"primary",label:"主色"},{value:"custom",label:"自定义配色"}]}
            onChange={v => v && setAppearance(v)} /></div>
        <div className={row}><label htmlFor="fab-content">显示内容</label>
          <DropdownSelect id="fab-content" animation="none" width="10rem" value={content} options={contents} onChange={v => v && setContent(v)} /></div>
        <div className={row}><label htmlFor="fab-label">按钮文字</label>
          <Input id="fab-label" style={{ width: "10rem" }} value={label} onChange={e => setLabel(e.target.value)} /></div>
        <div className={row}><label htmlFor="fab-icon">图标</label>
          <DropdownSelect id="fab-icon" animation="none" width="10rem" value={icon} options={icons} disabled={content === "text"} onChange={v => v && setIcon(v)} /></div>
        <fieldset disabled={content === "text"}><legend className="mb-2">图标风格</legend>
          <div className="grid grid-cols-3 gap-2">{variants.map(v => <button type="button" key={v.value} aria-pressed={iconStyle === v.value}
            className="grid justify-items-center gap-1 rounded-lg border border-app-border py-2 aria-pressed:bg-app-selected aria-pressed:text-app-primary disabled:opacity-50"
            onClick={() => setIconStyle(v.value)}><span className="text-xl"><FloatingIcon name={icon} variant={v.value} secondaryColor={secondaryColor} /></span>{v.label}</button>)}</div>
        </fieldset>
        <div className={row}><label htmlFor="fab-shape">背景形状</label>
          <DropdownSelect id="fab-shape" animation="none" width="10rem" value={shape} options={shapes} onChange={v => v && setShape(v)} /></div>
        {([["背景颜色", backgroundColor, setBackground, appearance === "custom"], ["文字与图标颜色", color, setColor, appearance === "custom"],
          ["双色辅助色", secondaryColor, setSecondary, iconStyle === "twotone" && content !== "text"], ["徽标底色", badgeColor, setBadgeColor, badge]] as const).filter(item => item[3]).map(([title, value, change]) =>
          <div className={row} key={title}><span>{title}</span>
            <ColorPicker disabledAlpha value={value} onChangeComplete={v => change(v.toHexString())}>
              <button type="button" aria-label={title} className="h-8 w-12 rounded border border-app-border" style={{ backgroundColor: value }} />
            </ColorPicker></div>)}
        <div><div className={row}><span>按钮尺寸</span><span>{size} px</span></div>
          <Slider ariaLabelForHandle="按钮尺寸" min={44} max={84} value={size} onChange={setSize} /></div>
        <div className={row}><span>松手时吸附到最近侧边</span>
          <Switch aria-label="松手时吸附到最近侧边" checked={snapToEdge} onChange={setSnap} /></div>
      </section>
    </div>
    <section className={panel}>
      <div className={row}><h2 className="text-lg font-semibold">当前配置的 React 用法</h2>
        <PresetButton code={snippet} summary={size + " px · " + color}
          params={{
            content, shape, icon, label, size, color, backgroundColor, snapToEdge, position, locked,
            mode, appearance, iconStyle, secondaryColor, menuDirection, menuDuration, flipped, badge,
            badgeCount, badgeColor,
          }}>
          <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton></div>
      <p className="my-2 text-sm text-app-secondary">复制后按钮悬浮在整个页面，初始位置和锁定状态取自当前预览。</p>
      <details ref={details}><summary className="cursor-pointer">查看组件代码</summary>
        <pre className="mt-2 overflow-auto rounded bg-app-elevated p-3 text-xs"><code>{snippet}</code></pre></details>
    </section>
  </main>;
}
