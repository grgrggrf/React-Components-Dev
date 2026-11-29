import { useId, useRef, useState } from "react";
import { Button, Input, Switch, message } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { DropdownOption } from "../../uiComponents/DropdownSelect";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { copyText } from "../../utils/copyText/copyText";
import { VideoPlaylist, type DemoEpisode, type PlaybackSettings } from "./VideoPlaylist";
import playlistCode from "./VideoPlaylist.tsx?raw";
import { demoEpisodes } from "./demoEpisodes";
import { SourceEditor } from "./SourceEditor";

const defaults = {
  rates: [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5], defaultRate: 1,
  menuDirection: "up", buttonBackground: "#29444e", buttonColor: "#fff2db", accentColor: "#72d6f2",
  buttonScale: 125, playButtonPosition: "default", playButtonX: 50, playButtonY: 50, borderRadius: 12,
  defaultVolume: 70, showDanmaku: true, danmakuFontSize: 14, defaultDanmakuOpacity: 88,
} satisfies PlaybackSettings;
const panel = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-5";
const fields = "grid gap-4 border-t border-app-border pt-4";

function Choice<T extends string | number>({ label, value, options, change }: {
  label: string; value: T; options: DropdownOption<T>[]; change: (next: T) => void;
}) {
  const id = useId();
  return <div className="grid gap-1"><label htmlFor={id}>{label}</label>
    <DropdownSelect<T> id={id} aria-label={label} value={value} options={options} animation="none"
      onChange={(next) => { if (next !== undefined) change(next); }} /></div>;
}
function Range({ label, value, min, max, unit = "%", change }: {
  label: string; value: number; min: number; max: number; unit?: string; change: (next: number) => void;
}) {
  return <label className="grid gap-1">
    <span className="flex justify-between gap-3">{label}<output>{value}{unit}</output></span>
    <input type="range" className="h-6 w-full accent-app-primary" min={min} max={max} value={value}
      aria-label={label} onChange={(event) => change(event.target.valueAsNumber)} />
  </label>;
}
function Toggle({ label, checked, change }: { label: string; checked: boolean; change: (next: boolean) => void }) {
  return <label className="flex justify-between gap-3">{label}<Switch checked={checked} aria-label={label} onChange={change} /></label>;
}
function usage(episodes: DemoEpisode[], index: number, settings: PlaybackSettings, autoNext: boolean, autoPlay: boolean, showEpisodes: boolean) {
  return [
    playlistCode.replaceAll('"../../uiComponents/', '"./uiComponents/').trim(),
    "",
    "const episodes: DemoEpisode[] = " + JSON.stringify(episodes, null, 2) + ";",
    "const settings: PlaybackSettings = " + JSON.stringify(settings, null, 2) + ";",
    "",
    "export default function VideoPlayerExample() {",
    `  const [index, setIndex] = useState(${index});`,
    `  const [autoNext, setAutoNext] = useState(${autoNext});`,
    `  const [autoPlay, setAutoPlay] = useState(${autoPlay});`,
    "  function selectEpisode(next: number) {",
    "    if (next === index) return;",
    "    setAutoPlay(true);",
    "    setIndex(next);",
    "  }",
    `  return <VideoPlaylist episodes={episodes} index={index} settings={settings} showEpisodes={${showEpisodes}}`,
    "    autoNext={autoNext} onAutoNextChange={setAutoNext} autoPlay={autoPlay} onSelect={selectEpisode} />;",
    "}",
  ].join("\n");
}

export default function VideoPlayerShowcase() {
  const [episodes, setEpisodes] = useState(demoEpisodes);
  const [index, setIndex] = useState(3);
  const [settings, setSettings] = useState<Required<PlaybackSettings>>(defaults);
  const [ratesDraft, setRatesDraft] = useState(defaults.rates.join(", "));
  const [ratesError, setRatesError] = useState("");
  const [autoNext, setAutoNext] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showEpisodes, setShowEpisodes] = useState(true);
  const [messages, context] = message.useMessage();
  const code = useRef<HTMLDetailsElement>(null);
  const episode = episodes[index];
  const [showCode, setShowCode] = useState(false);
  function currentCode() {
    return usage(episodes, index, settings, autoNext, autoPlay, showEpisodes);
  }

  function update<K extends keyof PlaybackSettings>(key: K, value: Required<PlaybackSettings>[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }
  function selectEpisode(next: number) {
    if (next === index) return;
    setAutoPlay(true);
    setIndex(next);
  }
  function applyRates() {
    const tokens = ratesDraft.trim().split(/[\s,，、;；]+/);
    const rates = [...new Set(tokens.map(Number))].sort((a, b) => a - b);
    if (tokens.some((value) => !/^\d*\.?\d+$/.test(value)) || rates.some((rate) => !(rate > 0 && rate <= 5))) {
      setRatesError("请用逗号分隔，各档倍速须大于 0 且不超过 5。");
      return;
    }
    setSettings((previous) => ({
      ...previous, rates, defaultRate: rates.includes(previous.defaultRate) ? previous.defaultRate : rates.includes(1) ? 1 : rates[0],
    }));
    setRatesError("");
    setRatesDraft(rates.join(", "));
  }
  async function copy() {
    if (await copyText(currentCode())) messages.success("已复制当前播放器示例");
    else {
      if (code.current) code.current.open = true;
      messages.warning("请手动复制下方代码。");
    }
  }
  return <main className="mx-auto max-w-7xl space-y-4 p-2 text-app-text sm:p-4">
    {context}
    <h1 className="text-2xl font-semibold">视频播放器</h1>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
      <section aria-label="播放器预览" className={panel}>
        <VideoPlaylist episodes={episodes} index={index} settings={settings} autoNext={autoNext} autoPlay={autoPlay}
          showEpisodes={showEpisodes} onAutoNextChange={setAutoNext} onSelect={selectEpisode} />
      </section>
      <section className={panel + " grid gap-4"} aria-label="播放器参数">
        <h2 className="text-lg font-semibold">播放器参数</h2>
        <SourceEditor key={episode.id} episode={episode} original={demoEpisodes[index]}
          onApply={(source, clip) => setEpisodes((all) => all.map((item, i) => i === index ? { ...item, source, clip } : item))} />
        <div className={fields}>
          <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); applyRates(); }}>
            <label className="grid gap-1">可选倍速（最高 5×）
              <Input value={ratesDraft} onChange={(event) => setRatesDraft(event.target.value)} aria-invalid={Boolean(ratesError)} />
            </label>
            <Button htmlType="submit" className="justify-self-start">应用倍速</Button>
            {ratesError && <p role="alert">{ratesError}</p>}
          </form>
          <Choice label="默认倍速" value={settings.defaultRate} options={settings.rates.map((rate) => ({ value: rate, label: rate + "×" }))}
            change={(rate) => update("defaultRate", rate)} />
          <Choice label="菜单方向" value={settings.menuDirection}
            options={[{ value: "up", label: "向上展开" }, { value: "down", label: "向下展开" }]} change={(v) => update("menuDirection", v)} />
          <Toggle label="自动连播" checked={autoNext} change={setAutoNext} />
          <Toggle label="显示关联选集" checked={showEpisodes} change={setShowEpisodes} />
        </div>
        <details className={fields} open><summary className="cursor-pointer font-semibold">按钮与画面</summary>
          <div className="mt-3 grid gap-3">
            {([["buttonBackground", "按钮背景"], ["buttonColor", "文字与图标"], ["accentColor", "进度颜色"]] as const).map(([key, label]) =>
              <div className="flex items-center justify-between gap-2" key={key}>
                <label htmlFor={"video-" + key}>{label}</label>
                <IconColorPicker id={"video-" + key} value={settings[key]} onCommit={(value) => update(key, value)} />
              </div>)}
            <Range label="播放器按钮缩放" min={75} max={200} value={settings.buttonScale} change={(v) => update("buttonScale", v)} />
            <Range label="播放器圆角" min={0} max={28} unit=" px" value={settings.borderRadius} change={(v) => update("borderRadius", v)} />
            <Choice label="画面播放按钮" value={settings.playButtonPosition}
              options={[{ value: "default", label: "默认 · 画面右侧" }, { value: "center", label: "画面正中央" }, { value: "custom", label: "自定义位置" }]}
              change={(v) => update("playButtonPosition", v)} />
            {settings.playButtonPosition === "custom" && <>
              <Range label="水平位置" min={0} max={100} value={settings.playButtonX} change={(v) => update("playButtonX", v)} />
              <Range label="垂直位置" min={0} max={100} value={settings.playButtonY} change={(v) => update("playButtonY", v)} />
            </>}
          </div>
        </details>
        <details className={fields}><summary className="cursor-pointer font-semibold">音量与弹幕</summary>
          <div className="mt-3 grid gap-3">
            <Range label="默认音量" min={0} max={100} value={settings.defaultVolume} change={(v) => update("defaultVolume", v)} />
            <Toggle label="显示弹幕" checked={settings.showDanmaku} change={(v) => update("showDanmaku", v)} />
            <Range label="弹幕字号" min={12} max={22} unit=" px" value={settings.danmakuFontSize} change={(v) => update("danmakuFontSize", v)} />
            <Range label="弹幕透明度" min={0} max={100} value={settings.defaultDanmakuOpacity} change={(v) => update("defaultDanmakuOpacity", v)} />
          </div>
        </details>
      </section>
    </div>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">当前配置的 React 用法</h2><Button type="primary" onClick={copy}>复制组件</Button>
      </div>
      <details ref={code} onToggle={event => setShowCode(event.currentTarget.open)}><summary className="mt-2 cursor-pointer">查看组件代码</summary>
        {showCode && <pre className="mt-2 max-h-96 overflow-auto rounded bg-app-elevated p-3 text-xs"><code>{currentCode()}</code></pre>}
      </details>
    </section>
  </main>;
}
