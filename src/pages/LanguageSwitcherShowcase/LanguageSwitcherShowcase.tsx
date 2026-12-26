import { Button, Input, Select } from "antd";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { Appearance, Field, LanguageStudio, languageOptions, Pick, Toggle } from "../../components/WorkbenchLanguage/LanguageStudio";
import { useWorkbenchText } from "../../components/WorkbenchLanguage/text";
import { LanguageSwitcher, languageNames, resolveLanguage, supportedLanguages, useBrowserHints, type Language, type LanguageOrigin } from "../../uiComponents/LanguageSwitcher";
import { generateCode, initial, scenarios, simulate, type Options, type Scenario } from "./config";
import { Travel } from "./Travel";
import template from "./Travel.tsx?raw";

const sources: Record<LanguageOrigin, string> = {
  fallback: "默认语言", manual: "手动偏好", account: "账号偏好", browser: "浏览器语言",
  country: "地区识别", timeZone: "时区兜底", url: "链接指定",
};
export default function LanguageSwitcherShowcase() {
  const t = useWorkbenchText();
  const [config, set] = usePresetState("config", initial);
  const [scene, choose] = usePresetState<Scenario>("scene", "live");
  const hints = useBrowserHints(config.hints);
  const decision = resolveLanguage({ ...config, hints });
  const [includeExample, include] = usePresetState("includeExample", true);
  const code = generateCode(config, template, includeExample);
  function patch(change: Partial<Options>) {
    set(current => ({ ...current, ...change }));
  }
  function scenario(value: Scenario) {
    choose(value);
    patch(simulate(value));
  }
  const settings = {
    ...config, hints, onChange(choice: Options["choice"]) {
      patch({ choice, hints: hints.url ? { ...hints, url: null } : config.hints });
    },
  };
  return <LanguageStudio title="语言切换" params={{ config, scene, includeExample }} code={code}
    reset={() => { set(initial); choose("live"); include(true); }}
    toolbar={<div className="flex flex-wrap gap-2">{(Object.keys(scenarios) as Scenario[]).map(key =>
      <Button key={key} type={scene === key ? "primary" : "default"} onClick={() => scenario(key)}>{t(scenarios[key])}</Button>)}</div>}
    controls={<>
      <Toggle label="旅行网站示例" value={includeExample} change={include} />
      <Pick label="样式" value={config.variant} change={variant => patch({ variant })}
        options={{ button: "下拉按钮", compact: "紧凑按钮", list: "列表" }} />
      <Pick label="策略" value={config.mode ?? "auto"} change={mode => patch({ mode, choice: "auto" })}
        options={{ auto: "自动切换", prompt: "先询问", manual: "仅手动" }} />
      <Field label="可选语言">
        <Select<Language[]> mode="multiple" aria-label={t("可选语言")} options={languageOptions}
          value={[...(config.languages ?? supportedLanguages)]} onChange={list => {
            if (list.length) patch({ languages: list, choice: "auto", fallback: list.includes(config.fallback ?? "zh") ? config.fallback : list[0] });
          }} />
      </Field>
      <Field label="默认语言"><Select<Language> value={config.fallback} aria-label={t("默认语言")}
        options={languageOptions.filter(item => !config.languages || config.languages.includes(item.value))}
        onChange={fallback => patch({ fallback })} /></Field>
      <Toggle label="地区优先于浏览器" value={!!config.priority} change={value => patch({
        priority: value ? ["url", "manual", "account", "country", "browser", "timeZone"] : undefined,
      })} />
      {config.hints && <div className="grid gap-3">
        {(["url","account","browser","country","timeZone"] as const).map(key =>
          <Field key={key} label={sources[key]}><Input aria-label={t(sources[key])} maxLength={90}
            placeholder={({ url: "ja", account: "es", browser: "fr-FR, en-US", country: "JP", timeZone: "Asia/Tokyo" })[key]}
            value={key === "browser" ? config.hints?.browser?.join(",") ?? "" : config.hints?.[key] ?? ""}
            onChange={e => patch({ choice: "auto", hints: { ...config.hints,
              [key]: key === "browser" ? e.target.value.split(",") : e.target.value } })} /></Field>)}
      </div>}
      <Toggle label="禁用" value={config.disabled} change={disabled => patch({ disabled })} />
      <Appearance {...config} change={patch} />
    </>}>
    {includeExample ? <Travel settings={settings} /> : <LanguageSwitcher {...settings} />}
    <div className="mt-4 grid gap-2 rounded-xl bg-app-page p-4 text-sm" role="status">
      <strong>{t("当前来源")} · {t(sources[decision.origin])} → {languageNames[decision.suggestion ?? decision.language]}</strong>
      <span className="text-app-secondary">{t("仅本页模拟，不影响工作台。")}</span>
    </div>
  </LanguageStudio>;
}
