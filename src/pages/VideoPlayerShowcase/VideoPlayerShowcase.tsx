import { useId, useRef, useState } from "react";
import { Button, Input, Switch, message } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { DropdownOption } from "../../uiComponents/DropdownSelect";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { IconPicker } from "../../components/IconPicker/IconPicker";
import { getLibraryIcon, libraryArtwork, libraryIconImport, type IconChoice } from "../../components/IconPicker/libraryArtwork";
import { copyText } from "../../utils/copyText/copyText";
import { VideoPlaylist, type DemoEpisode, type PlaybackSettings } from "./VideoPlaylist";
import playlistCode from "./VideoPlaylist.tsx?raw";
import { VideoEpisodePanel } from "./VideoEpisodePanel";
import episodePanelCode from "./VideoEpisodePanel.tsx?raw";
import { demoEpisodes } from "./demoEpisodes";
import { SourceEditor } from "./SourceEditor";

type ShowcaseSettings = Required<Omit<PlaybackSettings, "playButtonSize">> & Pick<PlaybackSettings, "playButtonSize">;

const translationLanguages = [
  { lang: "en", label: "English" }, { lang: "ja", label: "日本語" }, { lang: "ko", label: "한국어" },
  { lang: "fr", label: "Français" }, { lang: "es", label: "Español" },
];
const defaults = {
  rates: [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5], defaultRate: 1,
  menuDirection: "up", buttonBackground: "#29444e", buttonColor: "#fff2db", accentColor: "#72d6f2",
  buttonScale: 125, showTitleWhenPaused: true, playButtonPosition: "default", playButtonX: 50, playButtonY: 50, borderRadius: 12,
  progressThumbSize: 24, defaultVolume: 70, showDanmaku: true, danmakuFontSize: 14, defaultDanmakuOpacity: 88,
  defaultDanmakuArea: "full", allowDanmakuLikes: true, allowDanmakuBlocking: true,
  showRepeatDanmaku: true, repeatDanmakuWindowSeconds: 10, repeatDanmakuThreshold: 5,
  captionTimeoutMs: 300000, captionTranslationMode: "browser", captionTranslationTargets: translationLanguages.slice(0, 3), captionTranslationBadge: "AI",
  transcriptionMode: "mock", transcriptionEndpoint: "/api/video/transcribe",
  fullscreenDirection: "auto", allowDirectionChange: true, rememberDirection: true, swipeEpisodes: true, showPortraitActions: true,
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
function usage(episodes: DemoEpisode[], index: number, settings: PlaybackSettings, autoNext: boolean, autoPlay: boolean, showEpisodes: boolean,
  emptySource: boolean, emptyComments: boolean, thumb?: ReturnType<typeof libraryArtwork>) {
  return [
    ...(thumb ? [libraryIconImport(thumb.component)] : []),
    playlistCode.replaceAll('"../../uiComponents/', '"./uiComponents/').trim(),
    ...(showEpisodes ? ["", episodePanelCode.replaceAll('"../../uiComponents/', '"./uiComponents/').trim()] : []),
    "",
    "const episodes: DemoEpisode[] = " + JSON.stringify(episodes, null, 2) + ";",
    "const settings: PlaybackSettings = " + JSON.stringify(settings, null, 2) + ";",
    "",
    "export default function VideoPlayerExample() {",
    `  const [index, setIndex] = useState(${index});`,
    `  const [autoNext, setAutoNext] = useState(${autoNext});`,
    `  const [autoPlay, setAutoPlay] = useState(${autoPlay});`,
    "  function selectEpisode(next: number, play = true) {",
    "    if (next === index) return;",
    "    setAutoPlay(play);",
    "    setIndex(next);",
    "  }",
    "  return <>",
    "    <VideoPlaylist episodes={episodes} index={index} settings={settings} autoNext={autoNext}",
    ...(emptySource ? ["      emptySource"] : []),
    ...(emptyComments ? ["      emptyComments"] : []),
    ...(thumb ? ["      progressThumbIcon={" + thumb.jsx() + "}"] : []),
    "      onAutoNextChange={setAutoNext} autoPlay={autoPlay} onSelect={selectEpisode} />",
    ...(showEpisodes ? ["    <VideoEpisodePanel episodes={episodes} index={index} accentColor={settings.accentColor} onSelect={selectEpisode} />"] : []),
    "  </>;",
    "}",
  ].join("\n");
}

export default function VideoPlayerShowcase() {
  const [episodes, setEpisodes] = useState(demoEpisodes);
  const [index, setIndex] = useState(3);
  const [settings, setSettings] = useState<ShowcaseSettings>(defaults);
  const [customThumb, setCustomThumb] = useState(false);
  const [thumbChoice, setThumbChoice] = useState<IconChoice>({ id: "common-cartoon-star" });
  const thumbItem = customThumb ? getLibraryIcon(thumbChoice.id) : undefined;
  const thumb = thumbItem && libraryArtwork(thumbItem, thumbChoice, settings.progressThumbSize);
  const [ratesDraft, setRatesDraft] = useState(defaults.rates.join(", "));
  const [ratesError, setRatesError] = useState("");
  const [autoNext, setAutoNext] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [emptySource, setEmptySource] = useState(false);
  const [emptyComments, setEmptyComments] = useState(false);
  const [showEpisodes, setShowEpisodes] = useState(true);
  const [messages, context] = message.useMessage();
  const code = useRef<HTMLDetailsElement>(null);
  const episode = episodes[index];
  const [showCode, setShowCode] = useState(false);
  function currentCode() {
    return usage(episodes, index, settings, autoNext, autoPlay, showEpisodes, emptySource, emptyComments, thumb);
  }

  function update<K extends keyof ShowcaseSettings>(key: K, value: ShowcaseSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }
  function selectEpisode(next: number, play = true) {
    if (next === index) return;
    setAutoPlay(play);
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
          emptySource={emptySource} emptyComments={emptyComments}
          progressThumbIcon={thumb?.node} onAutoNextChange={setAutoNext} onSelect={selectEpisode} onAreaChange={area => update("defaultDanmakuArea", area)} />
        {showEpisodes && <VideoEpisodePanel episodes={episodes} index={index} accentColor={settings.accentColor} onSelect={selectEpisode} />}
      </section>
      <section className={panel + " grid gap-4"} aria-label="播放器参数">
        <h2 className="text-lg font-semibold">播放器参数</h2>
        <Toggle label="模拟暂无片源" checked={emptySource} change={setEmptySource} />
        <Toggle label="模拟暂无弹幕及竖屏评论" checked={emptyComments} change={setEmptyComments} />
        {!emptySource && <SourceEditor key={episode.id} episode={episode} original={demoEpisodes[index]}
          onApply={(source, clip) => setEpisodes((all) => all.map((item, i) => i === index ? { ...item, source, clip } : item))} />}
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
        <details className={fields} open><summary className="cursor-pointer font-semibold">手机全屏</summary>
          <div className="mt-3 grid gap-3">
            <Choice<"auto" | "portrait" | "landscape"> label="默认全屏方向" value={settings.fullscreenDirection}
              options={[{ value: "auto", label: "跟随视频宽高" }, { value: "portrait", label: "竖屏" }, { value: "landscape", label: "横屏" }]}
              change={value => update("fullscreenDirection", value)} />
            <Toggle label="允许切换全屏方向" checked={settings.allowDirectionChange} change={v => update("allowDirectionChange", v)} />
            {settings.allowDirectionChange && <Toggle label="记住本集方向" checked={settings.rememberDirection} change={v => update("rememberDirection", v)} />}
            <Toggle label="竖屏滑动切集" checked={settings.swipeEpisodes} change={v => update("swipeEpisodes", v)} />
            <Toggle label="竖屏互动栏" checked={settings.showPortraitActions} change={v => update("showPortraitActions", v)} />
          </div>
        </details>
        <details className={fields} open><summary className="cursor-pointer font-semibold">按钮与画面</summary>
          <div className="mt-3 grid gap-3">
            {([["buttonBackground", "按钮背景"], ["buttonColor", "文字与图标"], ["accentColor", "进度颜色"]] as const).map(([key, label]) =>
              <div className="flex items-center justify-between gap-2" key={key}>
                <label htmlFor={"video-" + key}>{label}</label>
                <IconColorPicker id={"video-" + key} value={settings[key]} onCommit={(value) => update(key, value)} />
              </div>)}
            <Range label="播放器按钮缩放" min={75} max={200} value={settings.buttonScale} change={(v) => update("buttonScale", v)} />
            <Toggle label="暂停时显示集数标题" checked={settings.showTitleWhenPaused} change={v => update("showTitleWhenPaused", v)} />
            <Range label="画面播放按钮直径" min={32} max={128} unit=" px"
              value={settings.playButtonSize ?? Math.round(46 * settings.buttonScale / 100)} change={v => update("playButtonSize", v)} />
            {settings.playButtonSize !== undefined && <Button className="justify-self-start" onClick={() => update("playButtonSize", undefined)}>恢复跟随整体缩放</Button>}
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
        <details className={fields}><summary className="cursor-pointer font-semibold">播放进度条</summary>
          <div className="mt-3 grid gap-3">
            <Toggle label="自定义滑块图标" checked={customThumb} change={setCustomThumb} />
            {customThumb && <>
              <IconPicker choice={thumbChoice} onChange={setThumbChoice} searchLabel="搜索进度条图标" />
              <Range label="滑块图标大小" min={12} max={48} unit=" px" value={settings.progressThumbSize}
                change={size => update("progressThumbSize", size)} />
            </>}
          </div>
        </details>
        <details className={fields}><summary className="cursor-pointer font-semibold">字幕翻译</summary>
          <div className="mt-3 grid gap-3">
            <Choice<"off" | "browser" | "speech"> label="翻译方案" value={settings.captionTranslationMode}
              options={[{ value: "off", label: "关闭自动翻译" }, { value: "browser", label: "A · 翻译已有字幕" },
                { value: "speech", label: "C · 从视频原声生成字幕" }]}
              change={mode => update("captionTranslationMode", mode)} />
            {settings.captionTranslationMode !== "off" && <label>字幕任务超时（秒）
              <input type="number" min={1} max={3600} className="mx-2 rounded border px-2"
                value={(settings.captionTimeoutMs ?? 300000) / 1000}
                onChange={e => update("captionTimeoutMs", Math.max(1, Math.min(3600, Number(e.target.value))) * 1000)} />
            </label>}
            {settings.captionTranslationMode === "speech" && <>
              <Choice<"mock" | "http"> label="转写数据源" value={settings.transcriptionMode}
                options={[{ value: "mock", label: "前端模拟（Mock）" }, { value: "http", label: "后端接口" }]}
                change={mode => update("transcriptionMode", mode)} />
              {settings.transcriptionMode === "http" ? <label className="grid gap-1">语音转写接口
                <Input value={settings.transcriptionEndpoint} placeholder="/api/video/transcribe"
                  onChange={e => update("transcriptionEndpoint", e.target.value)} />
              </label> : <small>使用示例字幕预览流程，不上传视频或请求转写服务。</small>}
            </>}
            {settings.captionTranslationMode !== "off" && <fieldset>
              <legend>目标语言</legend>
              <div className="flex flex-wrap gap-3">
                {translationLanguages.map(language => <label key={language.lang} className="flex items-center gap-1">
                  <input type="checkbox" checked={settings.captionTranslationTargets.some(t => t.lang === language.lang)}
                    onChange={e => update("captionTranslationTargets", e.target.checked
                      ? [...settings.captionTranslationTargets, language]
                      : settings.captionTranslationTargets.filter(t => t.lang !== language.lang))} />
                  {language.label}
                </label>)}
              </div>
            </fieldset>}
            <label className="grid gap-1">自动译轨徽记
              <Input placeholder="AI" value={settings.captionTranslationBadge} onChange={e => update("captionTranslationBadge", e.target.value)} />
            </label>
          </div>
        </details>
        <details className={fields}><summary className="cursor-pointer font-semibold">音量与弹幕</summary>
          <div className="mt-3 grid gap-3">
            <Range label="默认音量" min={0} max={100} value={settings.defaultVolume} change={(v) => update("defaultVolume", v)} />
            <Toggle label="显示弹幕" checked={settings.showDanmaku} change={(v) => update("showDanmaku", v)} />
            <Toggle label="顶部显示重复弹幕计数" checked={settings.showRepeatDanmaku} change={v => update("showRepeatDanmaku", v)} />
            {settings.showRepeatDanmaku && <>
              <Range label="重复弹幕统计时长" min={1} max={120} unit=" 秒" value={settings.repeatDanmakuWindowSeconds} change={v => update("repeatDanmakuWindowSeconds", v)} />
              <Range label="达到几条时显示" min={2} max={100} unit=" 条" value={settings.repeatDanmakuThreshold} change={v => update("repeatDanmakuThreshold", v)} />
            </>}
            <Toggle label="允许单条弹幕点赞" checked={settings.allowDanmakuLikes} change={v => update("allowDanmakuLikes", v)} />
            <Toggle label="允许屏蔽单条弹幕" checked={settings.allowDanmakuBlocking} change={v => update("allowDanmakuBlocking", v)} />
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
