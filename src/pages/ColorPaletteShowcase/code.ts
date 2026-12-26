import type { ColorPaletteProps, PaletteColor, PaletteFormat, PaletteView } from "../../uiComponents/ColorPalette";

export interface Options {
  color: PaletteColor;
  applied: PaletteColor;
  format: PaletteFormat;
  copyOnSelect: boolean;
  allowAlpha: boolean;
  theme: NonNullable<ColorPaletteProps["theme"]>;
  radius: number;
  swatchHeight: number;
  accent: string;
  showHex: boolean;
}

export function defaults(view: PaletteView): Options {
  const hex = { overview: "#228BE6", detail: "#7950F2", picker: "#E64980" }[view];
  return {
    color: { hex, opacity: 100 }, applied: { hex, opacity: 100 },
    format: "HEX", copyOnSelect: true, allowAlpha: true, theme: "auto",
    radius: 7, swatchHeight: view === "picker" ? 44 : 36, accent: "#1768DE", showHex: true,
  };
}

export function settingsFor(view: PaletteView, config: Options) {
  const { theme, radius, swatchHeight, accent, showHex, allowAlpha } = config;
  return {
    view, theme, radius, swatchHeight, accent,
    ...(view === "overview" && { showHex }),
    ...(view === "picker" && { allowAlpha }),
  } satisfies ColorPaletteProps;
}

export function generateCode(view: PaletteView, config: Options) {
  const picker = view === "picker";
  const settings = {
    ...settingsFor(view, config), defaultValue: config.color, defaultFormat: config.format,
    ...(view === "overview" && { defaultCopyOnSelect: config.copyOnSelect }),
  };
  return [
    ...(picker ? ['import { useState } from "react";'] : []),
    'import { ColorPalette' + (picker ? ', type PaletteColor' : '') + ' } from "./uiComponents/ColorPalette";',
    "",
    "const settings = " + JSON.stringify(settings, null, 2) + " as const;",
    "",
    "export default function ExamplePalette() {",
    ...(picker ? [
      "  const [applied, setApplied] = useState<PaletteColor>(" + JSON.stringify(config.applied) + ");",
      "  return (",
      '    <div style={{ width: "100%", maxWidth: 382, marginInline: "auto" }}>',
      "      <ColorPalette {...settings} appliedValue={applied} onApply={setApplied} />",
      "    </div>",
      "  );",
    ] : ["  return <ColorPalette {...settings} />;"]),
    "}",
  ].join("\n");
}
