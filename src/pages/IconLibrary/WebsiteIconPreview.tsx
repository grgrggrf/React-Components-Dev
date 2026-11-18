import { useRef, useState } from "react";
import { Button, Segmented } from "antd";
import { CommonIcon } from "../../uiComponents";
import type { WebsiteIconName, WebsiteIconPalette } from "../../uiComponents";
import { IconColorPicker } from "./IconColorPicker";

interface Props {
  name: WebsiteIconName;
  label: string;
  palette: WebsiteIconPalette;
  defaultPalette: WebsiteIconPalette;
  onPaletteChange: (palette: WebsiteIconPalette) => void;
  size: number;
  strokeWidth?: number;
  nonScalingStroke: boolean;
}

export function WebsiteIconPreview({ name, label, palette, defaultPalette, onPaletteChange, size, strokeWidth, nonScalingStroke }: Props) {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const tabIcon = useRef<HTMLSpanElement>(null);
  const dark = mode === "dark";
  const outline = dark ? "darkOutline" : "lightOutline";
  const accent = dark ? "darkAccent" : "lightAccent";
  const detail = dark ? "darkDetail" : "lightDetail";
  const fields: [string, keyof WebsiteIconPalette][] = [["主色", outline], ["强调色", accent]];
  if (defaultPalette[detail]) fields.push(["细节色", detail]);
  const props = { name, websitePalette: palette, strokeWidth, nonScalingStroke };

  function downloadFavicon() {
    // 使用预览中的实际矢量图形，导出文件不依赖 React 或 CSS Modules。
    const svg = tabIcon.current?.querySelector("svg")?.cloneNode(true) as SVGSVGElement | undefined;
    if (!svg) return;
    svg.removeAttribute("aria-hidden");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    const title = document.createElementNS(svg.namespaceURI, "title");
    title.textContent = label;
    const css = document.createElementNS(svg.namespaceURI, "style");
    css.textContent = [
      `svg { --ci-site-outline: ${palette.lightOutline}; --ci-site-accent: ${palette.lightAccent}; --ci-site-detail: ${palette.lightDetail ?? palette.lightOutline}; }`,
      `@media (prefers-color-scheme: dark) { svg { --ci-site-outline: ${palette.darkOutline}; --ci-site-accent: ${palette.darkAccent}; --ci-site-detail: ${palette.darkDetail ?? palette.darkOutline}; } }`,
    ].join("\n");
    svg.prepend(title, css);
    svg.querySelector("g")?.removeAttribute("class");
    svg.querySelectorAll("path, rect, circle, ellipse").forEach(shape => {
      if (strokeWidth !== undefined) shape.setAttribute("stroke-width", String(strokeWidth));
      if (nonScalingStroke) shape.setAttribute("vector-effect", "non-scaling-stroke");
    });
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "favicon.svg";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="space-y-2" aria-label="网站图标场景与配色">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">网站场景预览</h3>
      <Segmented<"light" | "dark"> size="small" aria-label="预览及编辑的配色" value={mode} onChange={setMode}
        options={[{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }]} />
    </div>
    <div className="overflow-hidden rounded-lg border border-app-border text-xs"
      style={{ colorScheme: mode, background: dark ? "#202631" : "#fff", color: dark ? "#e6edf7" : "#26344a" }}>
      <div className="px-2 pt-2" style={{ background: dark ? "#111822" : "#dee6f0" }}>
        <div className="flex w-fit items-center gap-2 rounded-t-md px-3 py-1.5" style={{ background: dark ? "#202631" : "#fff" }}>
          <span className="inline-flex" ref={tabIcon}><CommonIcon {...props} size={16} /></span>{label}
          <span aria-hidden="true">×</span>
        </div>
      </div>
      <div className="flex items-center gap-2 p-3"><CommonIcon {...props} size={24} /><strong>{label}</strong></div>
    </div>
    <p className="text-xs text-app-secondary">标签页 16 px · 导航栏 24 px</p>
    <div className="flex flex-wrap items-center gap-3 text-xs">
      {fields.map(([text, key]) => <div key={`${name}-${key}`} className="flex items-center gap-1">
        <label htmlFor={`site-color-${key}`}>{text}</label>
        <IconColorPicker id={`site-color-${key}`} value={palette[key] ?? defaultPalette[outline]}
          onCommit={hex => onPaletteChange({ ...palette, [key]: hex })} />
      </div>)}
      <Button size="small" onClick={() => {
        const restored = { ...palette };
        for (const [, key] of fields) restored[key] = defaultPalette[key]!;
        onPaletteChange(restored);
      }}>恢复配色</Button>
    </div>
    <Button onClick={downloadFavicon}>导出 favicon.svg</Button>
    <p className="text-xs text-app-secondary">导出透明背景的静态图标，保留两套配色并跟随系统外观。</p>
    <details className="text-xs">
      <summary className="cursor-pointer text-app-primary">如何用作浏览器标签页图标</summary>
      <p className="my-2">将 favicon.svg 放入网站静态资源根目录，在 HTML 的 head 中加入：</p>
      <code className="block break-all">{'<link rel="icon" type="image/svg+xml" href="/favicon.svg">'}</code>
    </details>
  </section>;
}
