import { createContext, useContext } from "react";
import type { ThemeMode, ThemePalette, ThemeSettings } from "./Theme.types";

export interface ThemeContextValue {
  mode: ThemeMode;
  settings: ThemeSettings;
  palette: ThemePalette;
  clockStatus: string;
  syncFailed: boolean;
  setMode: (mode: ThemeMode) => void;
}
export const ThemeContext = createContext<ThemeContextValue | null>(null);
export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useAppTheme 需要放在 ThemeProvider 内");
  return context;
}
