import { isHexColor6 } from "../../utils/isHexColor6/isHexColor6.ts";
import { openColorFamilies } from "./openColor.ts";
import type { PaletteColor, PaletteFormat } from "./types";

export const paletteFormats: readonly PaletteFormat[] = ["HEX", "RGB", "HSL", "CSS"];
export type PaletteFamily = typeof openColorFamilies[number];
const locations = new Map<string, { family: PaletteFamily; tone: number }>();
for (const family of openColorFamilies) {
  family.colors.forEach((hex, tone) => locations.set(hex, { family, tone }));
}

export function locateColor(hex: string) {
  return locations.get(hex.toUpperCase());
}

export function parsePaletteHex(value: string) {
  const digits = value.trim().replace(/^#/, "");
  const hex = "#" + (digits.length === 3 ? Array.from(digits, c => c + c).join("") : digits);
  return isHexColor6(hex) ? hex.toUpperCase() : undefined;
}

export function normalizeColor(input: string | PaletteColor | undefined, fallback = "#228BE6"): PaletteColor {
  const raw = typeof input === "string" ? input : input?.hex;
  const opacity = typeof input === "object" ? input?.opacity : undefined;
  return {
    hex: (typeof raw === "string" && parsePaletteHex(raw)) || fallback,
    opacity: opacity !== undefined && Number.isFinite(opacity) ? Math.max(0, Math.min(100, Math.round(opacity))) : 100,
  };
}

function rgb(hex: string) {
  return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
}

function hsl(hex: string) {
  const [r, g, b] = rgb(hex).map(channel => channel / 255);
  const high = Math.max(r, g, b), low = Math.min(r, g, b);
  const delta = high - low;
  const lightness = (high + low) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (delta > 0) {
    if (high === r) hue = (g - b) / delta;
    else if (high === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  return [Math.round(hue * 60 + 360) % 360, Math.round(saturation * 100) + "%", Math.round(lightness * 100) + "%"];
}

export function swatchInk(hex: string) {
  const [r, g, b] = rgb(hex).map(channel => {
    const c = channel / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return r * .2126 + g * .7152 + b * .0722 > .179 ? "#080F19" : "#FFFFFF";
}

export function formatPaletteColor(value: PaletteColor | string, format: PaletteFormat = "HEX") {
  const { hex, opacity } = normalizeColor(value);
  const alpha = opacity / 100;
  const code = alpha === 1 ? hex : hex + Math.round(alpha * 255).toString(16).padStart(2, "0").toUpperCase();
  if (format === "HEX") return code;
  if (format === "CSS") {
    const match = locateColor(hex);
    const token = match ? match.family.name.toLowerCase() + "-" + match.tone : "custom";
    return "--oc-" + token + ": " + code + ";";
  }
  const channels = format === "RGB" ? rgb(hex) : hsl(hex);
  return format.toLowerCase() + (alpha === 1 ? "(" : "a(") + channels.join(", ") + (alpha === 1 ? ")" : ", " + alpha + ")");
}

export function paletteGroupCss(name: PaletteFamily["name"]) {
  const family = openColorFamilies.find(item => item.name === name);
  if (!family) throw new RangeError("未知的 Open Color 色系");
  const declarations = family.colors.map(hex => "  " + formatPaletteColor(hex, "CSS"));
  return [":root {", ...declarations, "}"].join("\n");
}
