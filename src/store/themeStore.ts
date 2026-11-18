import { create } from "zustand";
import { debounce } from "../utils/debounce/debounce";
import { throttle } from "../utils/throttle/throttle";
import { defaultThemeSettings, normalizeThemeSettings } from "../uiComponents/Theme/themeSettings";
import type { ThemeSettings } from "../uiComponents/Theme/Theme.types";

export const themeStorageKey = "react-components-theme-v1";
function readSettings() {
  try { return normalizeThemeSettings(JSON.parse(localStorage.getItem(themeStorageKey) ?? "null")); }
  catch { return normalizeThemeSettings(defaultThemeSettings); }
}
interface ThemeStore {
  /** 控件订阅草稿中的单个值，整页主题只订阅 settings。 */
  draft: ThemeSettings;
  settings: ThemeSettings;
  storageError: string;
  setSettings: (settings: ThemeSettings | ((current: ThemeSettings) => ThemeSettings)) => void;
  previewSettings: (edit: (current: ThemeSettings) => ThemeSettings) => void;
  finishPreview: () => void;
}
export const useThemeStore = create<ThemeStore>((set, get) => {
  const initial = readSettings();
  let pending = false;
  const preview = throttle(() => set({ settings: get().draft }), 80);
  const saveAfterPause = debounce(finishPreview, 250);

  function save(settings: ThemeSettings) {
    pending = false;
    preview.cancel();
    saveAfterPause.cancel();
    let storageError = "";
    try { localStorage.setItem(themeStorageKey, JSON.stringify(settings)); }
    catch { storageError = "浏览器本地存储不可用，当前配置仅在本次打开期间生效。"; }
    set({ draft: settings, settings, storageError });
  }
  function finishPreview() {
    if (pending) save(get().draft);
  }
  return {
    settings: initial, draft: initial, storageError: "",
    setSettings(next) {
      save(normalizeThemeSettings(typeof next === "function" ? next(get().draft) : next));
    },
    // 仅供已校验的取色器和有范围限制的滑块使用。
    previewSettings(edit) {
      pending = true;
      set({ draft: edit(get().draft) });
      preview();
      saveAfterPause();
    },
    finishPreview,
  };
});
