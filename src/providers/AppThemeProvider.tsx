import type { ReactNode } from "react";
import { ThemeProvider } from "../uiComponents/Theme";
import { useThemeStore } from "../store/themeStore";
import { getThemeServerTime } from "../api/themeTime";

export default function AppThemeProvider({ children }: { children: ReactNode }) {
  const settings = useThemeStore(state => state.settings);
  const setSettings = useThemeStore(state => state.setSettings);
  return <ThemeProvider settings={settings} onSettingsChange={({ policy, manualMode }) =>
    setSettings(current => ({ ...current, policy, manualMode }))
  } getServerTime={getThemeServerTime} global>{children}</ThemeProvider>;
}
