import { useEffect, useEffectEvent, useState, type CSSProperties } from "react";
import { Dropdown } from "antd";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { isHexColor6 } from "../../utils/isHexColor6/isHexColor6";
import { languageList, languageNames, languageTags, localized, resolveLanguage, type Language,
  type LanguageChoice, type LanguageOrigin, type LanguagePolicy, type Translations } from "../../shared/language/locales";
import { useBrowserHints, useLanguagePreference } from "./preference";
import css from "./switcher.module.css";

const words = {
  title: ["切换语言", "Language", "言語を変更", "언어 변경", "Langue", "Idioma"],
  auto: ["自动选择", "Automatic", "自動選択", "자동 선택", "Automatique", "Automático"],
  ask: ["切换至", "Switch to", "切り替え", "언어 변경", "Passer à", "Cambiar a"],
  keep: ["保留当前语言", "Keep current", "変更しない", "유지", "Conserver", "Mantener"],
  storage: ["仅本次有效", "This visit only", "今回のみ", "이번에만", "Pour cette visite", "Solo esta visita"],
} satisfies Record<string, Translations>;

export interface LanguageSwitcherProps extends LanguagePolicy {
  defaultChoice?: LanguageChoice;
  storageKey?: string;
  variant?: "button" | "compact" | "list";
  accent?: string;
  disabled?: boolean;
  theme?: "light" | "dark" | "auto";
  onChange?: (choice: LanguageChoice) => void;
  onResolved?: (language: Language, origin: LanguageOrigin) => void;
  onOpenChange?: (open: boolean) => void;
}

export function LanguageSwitcher(props: LanguageSwitcherProps) {
  const { choice, storageKey, defaultChoice, disabled, theme, variant = "button", accent } = props;
  const hints = useBrowserHints(props.hints);
  const preference = useLanguagePreference(choice === undefined ? storageKey : undefined, defaultChoice);
  const selected = choice ?? preference.choice;
  const [ignoredUrl, ignoreUrl] = useState<string | null>();
  const resolved = resolveLanguage({ ...props, choice: selected,
    hints: choice === undefined && ignoredUrl === hints.url ? { ...hints, url: undefined } : hints });
  const { language, origin, suggestion } = resolved;
  const notify = useEffectEvent((next: Language, from: LanguageOrigin) => props.onResolved?.(next, from));
  useEffect(() => { notify(language, origin); }, [language, origin]);
  const text = (key: keyof typeof words) => localized(words[key], language);
  const style = { "--language-accent": isHexColor6(accent) ? accent : "#1769e8",
    colorScheme: theme && theme !== "auto" ? theme : undefined } as CSSProperties;
  function change(next: LanguageChoice) {
    if (disabled) return;
    if (choice === undefined) { ignoreUrl(hints.url); preference.select(next); }
    props.onChange?.(next);
  }

  const items: LanguageChoice[] = [...languageList(props.languages)];
  if (props.mode !== "manual") items.unshift("auto");
  const active = origin === "url" || !items.includes(selected) ? language : selected;
  const label = (item: LanguageChoice) => item === "auto" ? text("auto") : languageNames[item];
  const entries = items.map(item => ({
    key: item,
    label: <span className={css.option} lang={item === "auto" ? undefined : languageTags[item]}>
      {label(item)}
      {active === item && <IconGlyph name="check" size={16} color={isHexColor6(accent) ? accent : "#1677ff"} />}
    </span>,
    onClick: () => change(item),
  }));

  return <div className={css.root} style={style}>
    {variant === "list" ? <div className={css.list} role="group" aria-label={text("title")}>
      {entries.map(item => <button key={item.key} type="button" disabled={disabled} aria-pressed={active === item.key}
        onClick={item.onClick}>{item.label}</button>)}
    </div> : <Dropdown disabled={disabled} trigger={["click"]} placement="bottomRight" onOpenChange={props.onOpenChange}
      menu={{ items: entries, selectedKeys: [active] }}>
      <button type="button" className={css.trigger} disabled={disabled} aria-haspopup="menu"
        aria-label={text("title") + " · " + languageNames[language]}>
        <IconGlyph name="globe" size={18} color="currentColor" />
        {variant === "compact" ? language.toUpperCase() : languageNames[language]}
        <IconGlyph name="chevron-down" size={13} color="currentColor" />
      </button>
    </Dropdown>}
    {suggestion && <div className={css.suggestion} role="status">
      <button type="button" disabled={disabled} onClick={() => change(suggestion)}>{text("ask")} · {languageNames[suggestion]}</button>
      <button type="button" disabled={disabled} onClick={() => change(language)}>{text("keep")}</button>
    </div>}
    {!preference.persisted && <small role="status">{text("storage")}</small>}
  </div>;
}
