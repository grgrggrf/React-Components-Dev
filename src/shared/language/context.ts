import { createContext, useContext, useMemo } from "react";
import { localized, type Language, type Translations } from "./locales";

export const InterfaceLanguage = createContext<Language>("zh");

export function useWords(dictionary: Readonly<Record<string, Translations>>, override?: Language) {
  const inherited = useContext(InterfaceLanguage);
  const locale = override ?? inherited;
  return useMemo(() => (key: string) =>
    Object.hasOwn(dictionary, key) ? localized(dictionary[key], locale) : key, [locale, dictionary]);
}
