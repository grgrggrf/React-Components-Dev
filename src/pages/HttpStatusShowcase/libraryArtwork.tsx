import type { CSSProperties, ReactElement } from "react";
import { CartoonLoader, CommonIcon, FloatingIcon } from "../../uiComponents";
import type { LoaderStatus, PriorityLevel, WebsiteIconPalette } from "../../uiComponents";
import { iconLibraryCatalog } from "../IconLibrary/iconLibraryCatalog";
import type { CatalogIcon } from "../IconLibrary/iconLibraryCatalog";

export interface IconChoice {
  id: CatalogIcon["value"];
  color?: string;
  background?: string;
  selected?: boolean;
  opacity?: number;
  animated?: boolean;
  pulse?: boolean;
  strokeWidth?: number;
  nonScalingStroke?: boolean;
  level?: PriorityLevel;
  status?: LoaderStatus;
  palette?: Partial<WebsiteIconPalette>;
}
const icons = new Map<string, CatalogIcon>(iconLibraryCatalog.map(item => [item.value, item]));
export const getLibraryIcon = (id: string) => icons.get(id);

// 仅识别图标库生成的组件标签和字面量属性，不运行粘贴内容。
export function readLibraryIcon(text: string): IconChoice | undefined {
  const exact = icons.get(text.trim());
  if (exact) return { id: exact.value };
  const tag = text.match(/<(CommonIcon|CartoonLoader|FloatingIcon)\b([^>]*?)\/?>/);
  if (!tag) return;
  const attrs = tag[2];
  function attr(name: string) {
    const match = attrs.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|\\{\\s*([\\w.#-]+)\\s*\\})"));
    return match?.[1] ?? match?.[2] ?? match?.[3];
  }
  function property(name: string) {
    return text.match(new RegExp("\\b" + name + "\\s*:\\s*[\"']([^\"']+)[\"']"))?.[1];
  }
  function color(value?: string) {
    return value && CSS.supports("color", value) ? value : undefined;
  }
  function number(value?: string) {
    if (value && /^\d*\.?\d+$/.test(value) && Number.isFinite(Number(value))) return Number(value);
  }
  const name = attr("name");
  const style = attr("visualStyle") ?? "business";
  let item: CatalogIcon | undefined;
  if (tag[1] === "CartoonLoader") item = icons.get(attr("shape") ?? "");
  else if (tag[1] === "FloatingIcon") item = icons.get("floating-" + name + "-" + (attr("variant") ?? "outlined"));
  else if (name) item = icons.get("common-" + style + "-" + name) ?? icons.get("common-website-" + name) ?? icons.get(name);
  if (!item) return;
  if (tag[1] === "CommonIcon" && item.kind !== "common" && item.kind !== "illustration") return;
  if (tag[1] === "CartoonLoader" && item.kind !== "loader") return;

  const level = attr("level");
  const status = attr("status");
  const opacity = number(attr("unselectedOpacity") ?? text.match(/\bopacity:\s*([\d.]+)/)?.[1]);
  const palette: Partial<WebsiteIconPalette> = {};
  for (const key of ["lightOutline", "lightAccent", "lightDetail", "darkOutline", "darkAccent", "darkDetail"] as const) {
    const value = color(property(key));
    if (value) palette[key] = value;
  }
  return {
    id: item.value, color: color(attr("color") ?? property("color")),
    background: color(attr("backgroundColor") ?? property("background")),
    selected: attr("selected") === undefined ? !text.includes("grayscale(1)") : attr("selected") !== "false",
    opacity, animated: attr("animated") === "true", pulse: text.includes("motion-safe:animate-pulse"),
    strokeWidth: number(attr("strokeWidth")), nonScalingStroke: attr("nonScalingStroke") === "true",
    level: level === "low" || level === "normal" || level === "high" ? level : undefined,
    status: status === "normal" || status === "loading" || status === "error" ? status : undefined,
    palette: Object.keys(palette).length ? palette : undefined,
  };
}

function jsxAttributes(props: object) {
  return Object.entries(props).filter(([, value]) => value !== undefined)
    .map(([name, value]) => name + "={" + JSON.stringify(value) + "}").join(" ");
}

function artwork(node: ReactElement, component: string, props: object, style?: CSSProperties, pulse?: boolean) {
  const wrapper = { style, className: pulse ? "motion-safe:animate-pulse" : undefined };
  return {
    node: style ? <span {...wrapper}>{node}</span> : node,
    component,
    jsx() {
      const tag = "<" + component + " " + jsxAttributes(props) + " />";
      return style ? "<span " + jsxAttributes(wrapper) + ">" + tag + "</span>" : tag;
    },
  };
}

export function libraryArtwork(item: CatalogIcon, choice: IconChoice, size: number) {
  const base = { size, animated: choice.animated ?? false, label: item.label };
  const color = choice.color ?? item.color;
  const stroke = { strokeWidth: choice.strokeWidth, nonScalingStroke: choice.nonScalingStroke };
  if (item.kind === "floating") {
    const props = { name: item.name, variant: item.variant };
    return artwork(<FloatingIcon {...props} />, "FloatingIcon", props, {
      display: "inline-flex", fontSize: size, color, background: choice.background, opacity: choice.opacity,
    }, choice.pulse);
  }
  if (item.kind === "loader") {
    const props = { ...base, ...stroke, visualStyle: item.style, shape: item.value, color,
      status: choice.status ?? item.scenes[0], showLabel: false, display: "inline" as const };
    return artwork(<CartoonLoader {...props} />, "CartoonLoader", props, {
      display: "inline-flex", background: choice.background, opacity: choice.opacity,
      filter: choice.selected === false ? "grayscale(1)" : undefined,
    }, choice.pulse);
  }
  const props = { ...base, ...stroke, name: item.name, visualStyle: item.style === "cartoon" ? "cartoon" as const : "business" as const,
    selected: choice.selected, unselectedOpacity: choice.opacity, color: item.style === "website" ? undefined : color,
    backgroundColor: choice.background, level: choice.level, websitePalette: choice.palette };
  return artwork(<CommonIcon {...props} />, "CommonIcon", props);
}
