import type { ReactNode } from "react";

export type PaletteView = "overview" | "detail" | "picker";
export type PaletteFormat = "HEX" | "RGB" | "HSL" | "CSS";

export interface PaletteColor {
  /** 六位不透明颜色，例如 #228BE6。 */
  hex: string;
  /** 0–100 的整数百分比。 */
  opacity: number;
}

export interface ColorPaletteProps {
  view?: PaletteView;
  value?: string | PaletteColor;
  defaultValue?: string | PaletteColor;
  onChange?: (color: PaletteColor) => void;
  format?: PaletteFormat;
  defaultFormat?: PaletteFormat;
  onFormatChange?: (format: PaletteFormat) => void;
  copyOnSelect?: boolean;
  defaultCopyOnSelect?: boolean;
  onCopyOnSelectChange?: (enabled: boolean) => void;
  onCopy?: (text: string, success: boolean) => void;
  allowAlpha?: boolean;
  appliedValue?: string | PaletteColor;
  onApply?: (color: PaletteColor) => void;
  renderPreview?: (color: PaletteColor) => ReactNode;
  theme?: "auto" | "light" | "dark";
  accent?: string;
  radius?: number;
  swatchHeight?: number;
  showHex?: boolean;
}
