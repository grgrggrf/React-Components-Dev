import type { LanguageChoice, LanguageHints, LanguagePolicy } from "../../shared/language/locales";

export const scenarios = {
  live: "当前设备", url: "链接指定", saved: "手动偏好", account: "账号偏好", browser: "浏览器语言",
  country: "地区识别", timeZone: "时区兜底", vpn: "地区冲突", denied: "拒绝定位", offline: "地区服务不可用", unknown: "未支持的语言",
};
export type Scenario = keyof typeof scenarios;
export interface Options extends LanguagePolicy {
  variant: "button" | "compact" | "list";
  theme: "auto" | "light" | "dark";
  accent: string;
  disabled: boolean;
}
export const initial: Options = { mode: "auto", variant: "button", theme: "auto", accent: "#1769e8",
  fallback: "zh", disabled: false, choice: "auto" };
export function simulate(scene: Scenario): { hints?: LanguageHints; choice: LanguageChoice } {
  const hints: Record<Scenario, LanguageHints | undefined> = {
    live: undefined, url: { url: "ja", browser: ["fr-FR"] }, saved: { browser: ["ko-KR"] },
    account: { account: "fr-FR", browser: ["en-US"] }, browser: { browser: ["de-DE", "ko-KR"] },
    country: { country: "ES" }, timeZone: { timeZone: "Asia/Tokyo" },
    vpn: { browser: ["zh-CN"], country: "US", timeZone: "Europe/Paris" },
    denied: { browser: ["en-GB"] }, offline: { timeZone: "Europe/Paris" }, unknown: { browser: ["de-DE"], country: "DE" },
  };
  return { hints: hints[scene], choice: scene === "saved" ? "es" : "auto" };
}

export function generateCode(config: Options, template: string, includeExample = true) {
  // 演示信号只用于工作台。复制后从访问者的浏览器读取，单独保存偏好。
  const { hints, choice, ...settings } = config;
  const options = { ...settings, defaultChoice: choice, storageKey: "travel.language.v1" };
  if (!includeExample) return 'import { LanguageSwitcher } from "./uiComponents/LanguageSwitcher";\n\n' +
    'const settings = ' + JSON.stringify(options, null, 2) + ' as const;\n\n' +
    'export default function Example() {\n  return <LanguageSwitcher {...settings} ' +
    'onResolved={language => { document.documentElement.lang = language; }} />;\n}';
  return template.replaceAll("../../uiComponents/", "./uiComponents/").replace("../../shared/", "./shared/") +
    "\nconst settings = " + JSON.stringify(options, null, 2) + " as const;\n\n" +
    "export default function Example() {\n  return <Travel settings={settings} />;\n}\n";
}
