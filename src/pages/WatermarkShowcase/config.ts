import receiptSource from "./DeliveryNote.tsx?raw";
import type { WatermarkProps } from "../../uiComponents/Watermark";

export const initial = {
  enabled: true,
  mode: "text" as "text" | "image",
  scope: "document" as "document" | "details",
  layout: "staggered" as NonNullable<WatermarkProps["layout"]>,
  content: "内部样稿\n林栀 · LC-024",
  color: "#54645e",
  opacity: 24,
  angle: -22,
  fontSize: 15,
  imageWidth: 78,
  gapX: 36,
  gapY: 32,
  image:
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="64"><rect width="180" height="64" fill="#285347"/><text x="90" y="45" text-anchor="middle" fill="white" font-family="serif" font-size="36" font-weight="bold">岚 川</text></svg>',
    ),
};
export type Settings = typeof initial;
export function markProps(s: Settings): WatermarkProps {
  const { mode, scope: _, image, ...common } = s;
  return mode === "image" ? { ...common, image } : common;
}
export function copyCode(s: Settings) {
  return (
    receiptSource
      .replaceAll('"../../uiComponents/', '"./uiComponents/')
      .trim() +
    "\n\nexport default function Example(){\n  return <DeliveryNote scope=" +
    JSON.stringify(s.scope) +
    " mark={" +
    JSON.stringify(markProps(s), null, 2) +
    "} />;\n}\n"
  );
}
