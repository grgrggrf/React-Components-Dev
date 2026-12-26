import { useEffect, useState } from "react";
import { readStoredJson } from "../../utils/readStoredJson/readStoredJson";
import { browserHints, normalizeLanguage, type LanguageChoice, type LanguageHints } from "../../shared/language/locales";

function read(key: string | undefined, initial: LanguageChoice) {
  if (!key) return initial;
  const saved = readStoredJson<unknown>(key, { fallback: null });
  return saved === "auto" ? saved : normalizeLanguage(typeof saved === "string" ? saved : null) ?? initial;
}

export function useLanguagePreference(key?: string, initial: LanguageChoice = "auto") {
  const [saved, setSaved] = useState(() => ({ key, choice: read(key, initial) }));
  const choice = saved.key === key ? saved.choice : read(key, initial);
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    setSaved({ key, choice: read(key, initial) });
    setPersisted(true);
    if (!key) return;
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === key) setSaved({ key, choice: read(key, initial) });
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, initial]);
  function select(next: LanguageChoice) {
    setSaved({ key, choice: next });
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setPersisted(true);
    } catch {
      setPersisted(false);
    }
  }
  return { choice, select, persisted };
}

export function useBrowserHints(provided?: LanguageHints) {
  const [hints, setHints] = useState(() => provided ?? browserHints());
  useEffect(() => {
    if (provided) return;
    const update = () => setHints(browserHints());
    update();
    window.addEventListener("languagechange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("languagechange", update);
      window.removeEventListener("popstate", update);
    };
  }, [provided]);
  return provided ?? hints;
}
