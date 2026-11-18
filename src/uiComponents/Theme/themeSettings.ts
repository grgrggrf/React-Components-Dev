import type { ThemeMode, ThemePalette, ThemeSettings } from "./Theme.types";
import { themeToggleVariants, type ThemeToggleVariant } from "./Theme.types";

export const defaultThemeSettings: ThemeSettings = {
  policy: "manual", manualMode: "light", darkDepth: 50, radius: 12, fontSize: 14, shadowOpacity: 12,
  light: {
    page: "#f5f7fb", surface: "#ffffff", elevated: "#ffffff", input: "#ffffff",
    text: "#26344a", heading: "#162237", secondary: "#64748b", disabledText: "#94a3b8",
    primary: "#1677ff", link: "#1668dc", selected: "#e6f4ff", border: "#dce4ee", divider: "#e8edf4",
    button: "#1677ff", buttonText: "#ffffff", buttonHover: "#4096ff", buttonActive: "#0958d9", buttonDisabled: "#e2e8f0", shadow: "#142640",
  },
  dark: {
    page: "#101722", surface: "#1a2433", elevated: "#222f42", input: "#172131",
    text: "#e6edf7", heading: "#f5f8fc", secondary: "#a3b2c8", disabledText: "#68788e",
    primary: "#79b1ff", link: "#91caff", selected: "#203d61", border: "#3a4960", divider: "#2c394c",
    button: "#347be0", buttonText: "#ffffff", buttonHover: "#5395ef", buttonActive: "#2463bd", buttonDisabled: "#303d50", shadow: "#000000",
  },
  toggle: { variant: "sky", size: 108, duration: 500, animated: true, showLabel: true, dayTrack: "#a6d8f5", nightTrack: "#283951", sun: "#ffcf56", moon: "#d9e3f2", cloud: "#ffffff", stars: "#dce7fb" },
  schedule: { dayStart: "07:00", nightStart: "19:00", serverUrl: "", serverTimeZone: "Asia/Shanghai", syncMinutes: 5 },
};

const colorPattern = /^#[0-9a-f]{6}$/i;
export function isThemeColor(value: unknown): value is string {
  return typeof value === "string" && colorPattern.test(value);
}
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" ? value as Record<string, unknown> : {};
}
function number(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}
export function validTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
export function validTimeZone(value: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: value }).format(); return true; } catch { return false; }
}

/** 只读取已知字段，兼容本地旧配置或不完整的配置。 */
export function normalizeThemeSettings(value: unknown): ThemeSettings {
  const source = record(value);
  const defaults = defaultThemeSettings;
  const palettes = { light: { ...defaults.light }, dark: { ...defaults.dark } };
  for (const mode of ["light", "dark"] as const) {
    const candidate = record(source[mode]);
    for (const key of Object.keys(palettes[mode]) as (keyof ThemePalette)[]) {
      if (isThemeColor(candidate[key])) palettes[mode][key] = candidate[key];
    }
  }
  const button = record(source.toggle);
  const toggle = { ...defaults.toggle };
  if (typeof button.variant === "string" && Object.hasOwn(themeToggleVariants, button.variant)) {
    toggle.variant = button.variant as ThemeToggleVariant;
  }
  for (const key of ["dayTrack", "nightTrack", "sun", "moon", "cloud", "stars"] as const) {
    if (isThemeColor(button[key])) toggle[key] = button[key];
  }
  toggle.size = number(button.size, 108, 64, 160);
  toggle.duration = number(button.duration, 500, 0, 2000);
  toggle.animated = typeof button.animated === "boolean" ? button.animated : true;
  toggle.showLabel = typeof button.showLabel === "boolean" ? button.showLabel : true;
  const schedule = record(source.schedule);
  const dayStart = validTime(schedule.dayStart) ? schedule.dayStart : defaults.schedule.dayStart;
  let nightStart = validTime(schedule.nightStart) ? schedule.nightStart : defaults.schedule.nightStart;
  if (nightStart === dayStart) nightStart = dayStart === "19:00" ? "07:00" : "19:00";
  return {
    ...palettes, toggle,
    policy: (["manual", "local", "server", "system"] as unknown[]).includes(source.policy) ? source.policy as ThemeSettings["policy"] : "manual",
    manualMode: source.manualMode === "dark" ? "dark" : "light",
    darkDepth: number(source.darkDepth, 50, 0, 100), radius: number(source.radius, 12, 0, 32),
    fontSize: number(source.fontSize, 14, 12, 24), shadowOpacity: number(source.shadowOpacity, 12, 0, 60),
    schedule: {
      dayStart, nightStart,
      serverUrl: typeof schedule.serverUrl === "string" ? schedule.serverUrl.trim() : "",
      serverTimeZone: typeof schedule.serverTimeZone === "string" && validTimeZone(schedule.serverTimeZone) ? schedule.serverTimeZone : defaults.schedule.serverTimeZone,
      syncMinutes: number(schedule.syncMinutes, 5, 1, 60),
    },
  };
}

function mix(from: string, to: string, amount: number) {
  const channels = [1, 3, 5].map(index => Math.round(parseInt(from.slice(index, index + 2), 16) * (1 - amount) + parseInt(to.slice(index, index + 2), 16) * amount));
  return `#${channels.map(channel => channel.toString(16).padStart(2, "0")).join("")}`;
}
export function resolveThemePalette(settings: ThemeSettings, mode: ThemeMode): ThemePalette {
  if (mode === "light") return settings.light;
  const result = { ...settings.dark };
  const amount = Math.abs(settings.darkDepth - 50) / 50;
  const targets = settings.darkDepth >= 50
    ? { page: "#000000", surface: "#0b0b0b", elevated: "#151515", input: "#121212" }
    : { page: "#41444b", surface: "#4b4f57", elevated: "#555961", input: "#454951" };
  for (const key of ["page", "surface", "elevated", "input"] as const) result[key] = mix(result[key], targets[key], amount);
  return result;
}

export function scheduledTheme(date: Date, dayStart: string, nightStart: string, timeZone?: string): ThemeMode {
  let minutes = date.getHours() * 60 + date.getMinutes();
  if (timeZone) {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
    minutes = Number(parts.find(part => part.type === "hour")?.value) * 60 + Number(parts.find(part => part.type === "minute")?.value);
  }
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const start = toMinutes(dayStart);
  const end = toMinutes(nightStart);
  const isDay = start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
  return isDay ? "light" : "dark";
}
