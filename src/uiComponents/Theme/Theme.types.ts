import type { CSSProperties, ReactNode } from "react";

export type ThemeMode = "light" | "dark";
export const themeToggleVariants = {
  sky: "云朵星空", segmented: "分段选择", icon: "日月图标", switch: "标准滑钮",
  text: "文字按钮", origami: "折纸日月", horizon: "地平线",
} as const;
export type ThemeToggleVariant = keyof typeof themeToggleVariants;
export type ThemePolicy = "manual" | "local" | "server" | "system";
export interface ThemePalette {
  page: string;
  surface: string;
  elevated: string;
  input: string;
  text: string;
  heading: string;
  secondary: string;
  disabledText: string;
  primary: string;
  link: string;
  selected: string;
  border: string;
  divider: string;
  button: string;
  buttonText: string;
  buttonHover: string;
  buttonActive: string;
  buttonDisabled: string;
  shadow: string;
}
export interface ThemeToggleSettings {
  variant?: ThemeToggleVariant;
  size: number;
  duration: number;
  animated: boolean;
  showLabel: boolean;
  dayTrack: string;
  nightTrack: string;
  sun: string;
  moon: string;
  cloud: string;
  stars: string;
}
export interface ThemeSettings {
  policy: ThemePolicy;
  manualMode: ThemeMode;
  light: ThemePalette;
  dark: ThemePalette;
  /** 50 为原始配色，0 更灰，100 更黑。 */
  darkDepth: number;
  radius: number;
  fontSize: number;
  shadowOpacity: number;
  toggle: ThemeToggleSettings;
  schedule: {
    dayStart: string;
    nightStart: string;
    serverUrl: string;
    serverTimeZone: string;
    syncMinutes: number;
  };
}
export interface ThemeToggleProps extends Partial<ThemeToggleSettings> {
  mode?: ThemeMode;
  defaultMode?: ThemeMode;
  onChange?: (mode: ThemeMode) => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}
export interface ThemeProviderProps {
  settings: ThemeSettings;
  onSettingsChange: (settings: ThemeSettings) => void;
  /** 返回带 Z 或时区偏移的 ISO 8601 时间。网络请求由调用方提供。 */
  getServerTime?: (url: string, signal: AbortSignal) => Promise<string>;
  global?: boolean;
  children: ReactNode;
}
