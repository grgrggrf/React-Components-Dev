import { useContext, useMemo, useState } from "react";
import { Button, InputNumber, Select } from "antd";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { Appearance, Field, LanguageStudio, languageOptions, Pick, Toggle } from "../../components/WorkbenchLanguage/LanguageStudio";
import { useWorkbenchText } from "../../components/WorkbenchLanguage/text";
import { InterfaceLanguage } from "../../shared/language/context";
import { languageNames } from "../../shared/language/locales";
import { browserTranslation, createTranslationDemo, demoTranslation, TextTranslator, type TranslationSimulation } from "../../uiComponents/TextTranslator";
import { generateCode, initial, variants, type Options } from "./config";

const simulations: Record<TranslationSimulation, string> = {
  normal: "正常", loading: "加载中", empty: "空数据", offline: "断网", timeout: "请求超时",
  server: "服务器错误", quota: "额度不足", unsupported: "暂不支持",
};
export default function TextTranslatorShowcase() {
  const t = useWorkbenchText();
  const language = useContext(InterfaceLanguage);
  const [config, set] = usePresetState("config", () => initial("text"));
  const [browser, engine] = usePresetState("browser", false);
  const [mode, simulate] = useState<TranslationSimulation>("normal");
  const [empty, clear] = usePresetState("empty", false);
  const [revision, bump] = useState(0);
  const { variant } = config;
  const text = variant === "text";
  const chat = variant === "chat";
  const source = useMemo(() => browser ? browserTranslation : mode === "normal" ? demoTranslation :
    createTranslationDemo(mode), [browser, mode, revision, variant, empty]);
  const effective = { ...config, interfaceLanguage: language,
    ...(empty ? text ? { defaultText: "" } : { items: [] } : {}) };
  const code = generateCode(effective, browser);
  function patch(changes: Partial<Options>) {
    set(old => ({ ...old, ...changes }));
    if (changes.defaultText !== undefined) clear(false);
  }
  function reset(next: Options["variant"]) {
    set(initial(next)); clear(false); simulate("normal"); engine(false); bump(n => n + 1);
  }
  function number(key: "maxLength" | "fontSize" | "radius" | "delayMs" | "timeoutMs", label: string, min: number, max: number) {
    return <Field label={label}><InputNumber<number> style={{ width: "100%" }} aria-label={t(label)}
      min={min} max={max} precision={0} value={config[key]} onChange={n => { if (n != null) patch({ [key]: n }); }} /></Field>;
  }

  return <LanguageStudio title="文本翻译" params={{ config, browser, empty }}
    code={code} reset={() => reset(variant)}
    toolbar={<div className="flex flex-wrap gap-2">{(Object.keys(variants) as Options["variant"][]).map(v =>
      <Button key={v} type={variant === v ? "primary" : "default"} onClick={() => reset(v)}>{t(variants[v])}</Button>)}</div>}
    controls={<>
      <Pick label="翻译服务" value={browser ? "browser" : "demo"} options={{ demo: "本地例句", browser: "浏览器翻译" }}
        change={value => { engine(value === "browser"); simulate("normal"); patch({ autoTranslate: value !== "browser" }); }} />
      <small className="text-app-secondary">{t(browser ? "需浏览器支持，首次使用可能需要点击翻译并下载语言包。" :
        "本地仅支持示例短句。复制和收藏会包含当前原文。")}</small>
      <Pick label="场景模拟" value={mode} options={simulations} change={value => {
        simulate(value);
        if (value !== "normal") patch({ autoTranslate: true });
      }} disabled={browser || empty} />
      <Toggle label="清空内容" value={empty} change={clear} />
      {(text || chat) && <Field label="原文"><Select aria-label={t("原文")} value={config.from}
        options={[{ value: "auto", label: t("自动识别") }, ...languageOptions]} onChange={from => patch({ from })} /></Field>}
      <Pick label="译文" value={config.to ?? "en"} options={languageNames} change={to => patch({ to })} />
      <Toggle label="自动翻译" value={config.autoTranslate} change={autoTranslate => patch({ autoTranslate })} />
      {text && <>
        <Toggle label="朗读" value={config.showSpeech} change={showSpeech => patch({ showSpeech })} />
        <Toggle label="示例短句" value={config.showSamples} change={showSamples => patch({ showSamples })} />
        <Toggle label="历史与收藏" value={config.showHistory} change={showHistory => patch({ showHistory })} />
      </>}
      <div className="grid grid-cols-2 gap-3">
        {(text || chat) && number("maxLength", "字数上限", 1, 20000)}
        {number("fontSize", "字体大小", 12, 36)}{number("radius", "圆角", 0, 36)}
        {number("delayMs", "防抖（毫秒）", 0, 3000)}{number("timeoutMs", "超时（毫秒）", 100, 180000)}
      </div>
      <Appearance {...config} change={patch} />
    </>}>
    <TextTranslator key={variant + revision + (text || chat ? "" : String(config.autoTranslate))} {...effective} source={source} onSettingsChange={patch} />
  </LanguageStudio>;
}
