import { createContext, useContext, useLayoutEffect, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { ConfigProvider } from "antd";
import zh from "antd/locale/zh_CN";
import en from "antd/locale/en_US";
import ja from "antd/locale/ja_JP";
import ko from "antd/locale/ko_KR";
import fr from "antd/locale/fr_FR";
import es from "antd/locale/es_ES";
import { InterfaceLanguage } from "../../shared/language/context";
import { LanguageSwitcher, languageTags, localized, resolveLanguage, useBrowserHints,
  useLanguagePreference, type LanguageChoice, type LanguageHints } from "../../uiComponents/LanguageSwitcher";
import { words } from "./words";
import { useWorkbenchText } from "./text";

const locales = { zh, en, ja, ko, fr, es };
const Controls = createContext<{
  choice: LanguageChoice; hints: LanguageHints; persisted: boolean; change: (choice: LanguageChoice) => void;
} | null>(null);

function meta(name: string) {
  return typeof document === "undefined" ? undefined :
    document.querySelector<HTMLMetaElement>('meta[name="' + name + '"]')?.content.trim();
}

export function WorkbenchLanguage({ children }: { children: ReactNode }) {
  const preference = useLanguagePreference("workbench.language.v1");
  const browser = useBrowserHints();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  // 可由服务端写入账号偏好和粗粒度地区。默认不访问任何定位服务。
  const hints = { ...browser, url: new URLSearchParams(search).get("lang"),
    account: meta("account-language"), country: meta("visitor-country") };
  const { language } = resolveLanguage({ hints, choice: preference.choice });
  function change(next: LanguageChoice) {
    preference.select(next);
    if (hints.url !== null) {
      const query = new URLSearchParams(search);
      query.delete("lang");
      void navigate({ pathname, search: query.toString(), hash }, { replace: true, state });
    }
  }
  useLayoutEffect(() => {
    document.documentElement.lang = languageTags[language];
    document.title = localized(words["组件工作台"], language) + " · React Components Dev";
  }, [language]);
  return <InterfaceLanguage.Provider value={language}>
    <Controls.Provider value={{ choice: preference.choice, change, hints, persisted: preference.persisted }}>
      <ConfigProvider locale={locales[language]}>{children}</ConfigProvider>
    </Controls.Provider>
  </InterfaceLanguage.Provider>;
}

export function HeaderLanguage({ onOpen }: { onOpen: () => void }) {
  const controls = useContext(Controls);
  const t = useWorkbenchText();
  if (!controls) return null;
  return <>
    <LanguageSwitcher variant="compact" choice={controls.choice} hints={controls.hints}
      onChange={controls.change} onOpenChange={open => { if (open) onOpen(); }} />
    {!controls.persisted && <small role="status">{t("仅本次有效")}</small>}
  </>;
}
