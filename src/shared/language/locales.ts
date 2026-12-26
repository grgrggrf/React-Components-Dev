export const supportedLanguages = ["zh", "en", "ja", "ko", "fr", "es"] as const;
export type Language = typeof supportedLanguages[number];
export type LanguageChoice = Language | "auto";
export type LanguageMode = "auto" | "prompt" | "manual";
export const languageNames: Record<Language, string> = {
  zh: "简体中文", en: "English", ja: "日本語", ko: "한국어", fr: "Français", es: "Español",
};
export const languageTags: Record<Language, string> = {
  zh: "zh-CN", en: "en-US", ja: "ja-JP", ko: "ko-KR", fr: "fr-FR", es: "es-ES",
};
export type Translations = readonly [string, string, string, string, string, string];
export function localized(row: Translations, language: Language) {
  return row[supportedLanguages.indexOf(language)] ?? row[0];
}

export function normalizeLanguage(input?: string | null): Language | undefined {
  if (typeof input !== "string") return;
  try {
    const tag = new Intl.Locale(input.trim().replaceAll("_", "-")).language;
    return supportedLanguages.find(code => code === tag);
  } catch {
    return undefined;
  }
}

export interface LanguageHints {
  url?: string | null;
  account?: string;
  browser?: readonly string[];
  country?: string;
  timeZone?: string;
}
export const defaultPriority = ["url", "manual", "account", "browser", "country", "timeZone"] as const;
export type LanguageSignal = typeof defaultPriority[number];
export type LanguageOrigin = LanguageSignal | "fallback";
export interface LanguagePolicy {
  hints?: LanguageHints;
  choice?: LanguageChoice;
  languages?: readonly Language[];
  priority?: readonly LanguageSignal[];
  fallback?: Language;
  mode?: LanguageMode;
}

const countries: Record<string, Language> = {
  CN: "zh", JP: "ja", KR: "ko", US: "en", GB: "en", AU: "en", NZ: "en", IE: "en",
  FR: "fr", ES: "es", MX: "es", CL: "es", AR: "es", PE: "es", CO: "es", UY: "es",
};
const zones: Record<string, Language> = {
  "Asia/Shanghai": "zh", "Asia/Tokyo": "ja", "Asia/Seoul": "ko", "Europe/London": "en",
  "Europe/Paris": "fr", "Europe/Madrid": "es", "America/Mexico_City": "es",
  "America/New_York": "en", "America/Los_Angeles": "en", "Australia/Sydney": "en",
};

export function languageList(options?: readonly Language[]) {
  const list = [...new Set(options)].filter(lang => supportedLanguages.includes(lang));
  return list.length ? list : supportedLanguages;
}

export function browserHints(): LanguageHints {
  if (typeof window === "undefined") return {};
  return {
    url: new URLSearchParams(window.location.search).get("lang"),
    browser: navigator.languages?.length ? navigator.languages : [navigator.language],
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

/** 只采纳白名单内的语言。缺失或无效的信号不截断后续判断。 */
export function resolveLanguage({ hints = {}, choice = "auto", languages, priority = defaultPriority,
  fallback = "zh", mode = "auto" }: LanguagePolicy = {}) {
  const available = languageList(languages);
  const base = available.includes(fallback) ? fallback : available[0];
  const values: Record<LanguageSignal, Language | undefined> = {
    url: normalizeLanguage(hints.url),
    manual: choice === "auto" ? undefined : choice,
    account: normalizeLanguage(hints.account),
    browser: hints.browser?.map(normalizeLanguage).find(item => item && available.includes(item)),
    country: countries[hints.country?.trim().toUpperCase() ?? ""],
    timeZone: zones[hints.timeZone ?? ""],
  };
  for (const origin of new Set([...priority, "manual" as const])) {
    if (mode === "manual" && origin !== "manual") continue;
    const match = values[origin];
    if (!match || !available.includes(match)) continue;
    if (mode === "prompt" && origin !== "manual" && origin !== "url" && match !== base) {
      return { language: base, origin, suggestion: match };
    }
    return { language: match, origin, suggestion: undefined };
  }
  return { language: base, origin: "fallback" as const, suggestion: undefined };
}
