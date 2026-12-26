import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { useCallback, useRef, useState } from "react";
import { Button, Segmented, Slider, Switch, message } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { ColorPalette, formatPaletteColor, type PaletteColor, type PaletteView } from "../../uiComponents/ColorPalette";
import { copyText } from "../../utils/copyText/copyText";
import { defaults, generateCode, settingsFor, type Options } from "./code";

const views = { overview: "色板总览", detail: "色阶详情", picker: "组件内取色" };
const sizes = { 电脑: "100%", 平板: 610, 手机: 375 };
const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-4 sm:p-5";
const row = "flex flex-wrap items-center justify-between gap-3";

function Dimension({ label, min, max, value, onCommit }: {
  label: string; min: number; max: number; value: number; onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<number>();
  return <div>
    <div className={row}><span>{label}</span><output>{draft ?? value} px</output></div>
    <Slider aria-label={label} min={min} max={max} value={draft ?? value}
      onChange={setDraft} onChangeComplete={next => { setDraft(undefined); onCommit(next); }} />
  </div>;
}

export default function ColorPaletteShowcase() {
  const [view, setView] = usePresetState<PaletteView>("view", "overview");
  const [configs, setConfigs] = usePresetState<Partial<Record<PaletteView, Options>>>("configs", {});
  const [device, setDevice] = useState<keyof typeof sizes>("电脑");
  const [reset, setReset] = useState(0);
  const [messages, context] = message.useMessage();
  const details = useRef<HTMLDetailsElement>(null);
  const source = useRef<HTMLTextAreaElement>(null);
  const config = configs[view] ?? defaults(view);
  const patch = useCallback((change: Partial<Options>) => {
    setConfigs(previous => ({
      ...previous, [view]: { ...(previous[view] ?? defaults(view)), ...change },
    }));
  }, [setConfigs, view]);
  const select = useCallback((color: PaletteColor) => patch({ color }), [patch]);
  const picker = view === "picker";
  const code = generateCode(view, config);

  async function copyComponent() {
    if (await copyText(code)) {
      void messages.success("已复制「" + views[view] + "」组件代码");
      return;
    }
    if (details.current) details.current.open = true;
    source.current?.focus();
    source.current?.select();
    void messages.warning("浏览器未允许自动复制，请手动复制下方代码");
  }

  return <div className="mx-auto grid max-w-[1300px] grid-cols-1 gap-4 p-1 text-app-text sm:p-3">
    {context}
    <div className={row}>
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-xl font-semibold"><WorkbenchText>颜色库</WorkbenchText></h1>
        <a href="https://github.com/yeun/open-color" target="_blank" rel="noreferrer"
          className="text-xs text-app-secondary hover:underline">Open Color v1.9.1 · MIT</a>
      </div>
      <PresetButton group={view} title={views[view]} code={code} params={{ view, configs: { [view]: config } }}
        summary={formatPaletteColor(config.color) + " · " + config.format}>
        <Button type="primary" onClick={copyComponent}><WorkbenchText>复制组件</WorkbenchText></Button>
      </PresetButton>
    </div>
    <div className={row}>
      <Segmented<PaletteView> value={view} onChange={setView}
        options={Object.entries(views).map(([value, label]) => ({ value: value as PaletteView, label }))} />
      <div className="flex flex-wrap items-center gap-3">
        {!picker && <Segmented<keyof typeof sizes> options={["电脑", "平板", "手机"]} value={device} onChange={setDevice} />}
        <Segmented<Options["theme"]> value={config.theme} onChange={theme => patch({ theme })}
          options={[{ value: "auto", label: "跟随" }, { value: "light", label: "白天" }, { value: "dark", label: "夜间" }]} />
      </div>
    </div>
    <div className="mx-auto max-w-full" style={{ width: picker ? 382 : sizes[device] }}>
      <ColorPalette key={view + reset} {...settingsFor(view, config)} value={config.color} onChange={select}
        format={config.format} onFormatChange={format => patch({ format })}
        copyOnSelect={config.copyOnSelect} onCopyOnSelectChange={copyOnSelect => patch({ copyOnSelect })}
        appliedValue={config.applied} onApply={applied => {
          patch({ applied });
          void messages.success("已应用 " + formatPaletteColor(applied));
        }} />
    </div>
    <section className={panel}>
      <div className={row}>
        <h2 className="font-semibold"><WorkbenchText>参数设置</WorkbenchText></h2>
        <Button size="small" onClick={() => { patch(defaults(view)); setReset(n => n + 1); }}>重置当前视图</Button>
      </div>
      <div className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Dimension label="色块圆角" min={0} max={20} value={config.radius} onCommit={radius => patch({ radius })} />
        <Dimension label="色块基准高度" min={picker ? 43 : 30} max={64} value={config.swatchHeight}
          onCommit={swatchHeight => patch({ swatchHeight })} />
        {view !== "detail" && <div className={row}>
          <label htmlFor="palette-accent">主按钮颜色</label>
          <IconColorPicker id="palette-accent" value={config.accent} onCommit={accent => patch({ accent })} />
        </div>}
        {view === "overview" && <div className={row}>
          <label htmlFor="palette-hex">矩阵显示色值</label>
          <Switch id="palette-hex" checked={config.showHex} onChange={showHex => patch({ showHex })} />
        </div>}
        {picker && <div className={row}>
          <label htmlFor="palette-alpha">允许调整不透明度</label>
          <Switch id="palette-alpha" checked={config.allowAlpha} onChange={allowAlpha => patch(allowAlpha
            ? { allowAlpha } : { allowAlpha, color: { ...config.color, opacity: 100 }, applied: { ...config.applied, opacity: 100 } })} />
        </div>}
      </div>
    </section>
    <details ref={details} className={panel}>
      <summary className="cursor-pointer font-semibold">直接用在你的项目里 · 查看 TSX</summary>
      <p className="my-3 text-sm text-app-secondary">
        示例放在 src 下。保留 uiComponents/ColorPalette、shared/icons、utils/copyText 和 utils/isHexColor6，
        需要 React、Ant Design 和 CSS Modules。取色面板可用 renderPreview 替换爱心，用 onApply 接收最终颜色。
      </p>
      <textarea ref={source} aria-label="颜色库组件代码" className="w-full rounded-lg bg-app-elevated p-3 font-mono text-sm"
        rows={16} readOnly spellCheck={false} value={code} onFocus={event => event.currentTarget.select()} />
    </details>
  </div>;
}
