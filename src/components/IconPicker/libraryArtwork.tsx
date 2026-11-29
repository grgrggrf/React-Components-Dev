import type { CSSProperties, ReactElement } from "react";
import { CartoonLoader, type LoaderStatus } from "../../uiComponents/CartoonLoader";
import { CommonIcon, type PriorityLevel, type WebsiteIconPalette } from "../../uiComponents/CommonIcon";
import { FloatingIcon } from "../../uiComponents/FloatingActionButton/FloatingIcon";
import { iconLibraryCatalog } from "./iconLibraryCatalog";
import type { CatalogIcon } from "./iconLibraryCatalog";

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

export function libraryIconImport(component: string) {
  if (component === "FloatingIcon") return 'import { FloatingIcon } from "./uiComponents/FloatingActionButton/FloatingIcon";';
  if (component === "CommonIcon" || component === "CartoonLoader")
    return `import { ${component} } from "./uiComponents/${component}";`;
  return "";
}

// 仅识别图标库生成的组件标签和字面量属性，不运行粘贴内容。
export function readLibraryIcon(text: string): IconChoice | undefined {
  const exact = icons.get(text.trim());
  if (exact) return { id: exact.value };
  const tag = text.match(/<(CommonIcon|CartoonLoader|FloatingIcon)\b([^>]*?)\/?>/);
  if (!tag) return;
  const attrs = tag[2];
  function attr(name: string) {
    const match = attrs.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\\{\\s*)?(?:\"([^\"]*)\"|'([^']*)'|([\\w.#-]+))"));
    return match?.[1] ?? match?.[2] ?? match?.[3];
  }
  function property(name: string) {
    return text.match(new RegExp("\\b" + name + "[\"']?\\s*:\\s*[\"']([^\"']+)[\"']"))?.[1];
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
  const opacity = number(attr("unselectedOpacity") ?? text.match(/\bopacity["']?\s*:\s*([\d.]+)/)?.[1]);
  const palette: Partial<WebsiteIconPalette> = {};
  for (const key of ["lightOutline", "lightAccent", "lightDetail", "darkOutline", "darkAccent", "darkDetail"] as const) {
    const value = color(property(key));
    if (value) palette[key] = value;
  }
  return {
    id: item.value, color: color(attr("color") ?? property("color")),
    background: color(attr("backgroundColor") ?? property("background")),
    selected: attr("selected") === undefined ? !text.includes("grayscale(1)") : attr("selected") !== "false",
    opacity, animated: attr("animated") === "true", pulse: attr("pulse") === "true" || text.includes("motion-safe:animate-pulse"),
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

function artwork(node: ReactElement, component: string, props: object, style?: CSSProperties, label?: string) {
  const wrapper = { style, role: label ? "img" : undefined, "aria-label": label };
  return {
    node: style ? <span {...wrapper}>{node}</span> : node,
    component,
    jsx() {
      const tag = "<" + component + " " + jsxAttributes(props) + " />";
      return style ? "<span " + jsxAttributes(wrapper) + ">" + tag + "</span>" : tag;
    },
  };
}

export function libraryArtwork(item: CatalogIcon, choice: IconChoice, size: number, label = item.label) {
  const base = { size, animated: choice.animated ?? false, label };
  const color = choice.color ?? item.color;
  const stroke = { strokeWidth: choice.strokeWidth, nonScalingStroke: choice.nonScalingStroke };
  if (item.kind === "floating") {
    const props = { name: item.name, variant: item.variant, pulse: choice.pulse };
    return artwork(<FloatingIcon {...props} />, "FloatingIcon", props, {
      display: "inline-flex", fontSize: size, color, background: choice.background, opacity: choice.opacity,
    }, label);
  }
  if (item.kind === "loader") {
    const props = { ...base, ...stroke, visualStyle: item.style, shape: item.value, color, pulse: choice.pulse,
      status: choice.status ?? item.scenes[0], showLabel: false, display: "inline" as const };
    return artwork(<CartoonLoader {...props} />, "CartoonLoader", props, {
      display: "inline-flex", background: choice.background, opacity: choice.opacity,
      filter: choice.selected === false ? "grayscale(1)" : undefined,
    });
  }
  const props = { ...base, ...stroke, name: item.name, visualStyle: item.style === "cartoon" ? "cartoon" as const : "business" as const,
    selected: choice.selected, unselectedOpacity: choice.opacity, color: item.style === "website" ? undefined : color,
    backgroundColor: choice.background, level: choice.level, websitePalette: choice.palette };
  return artwork(<CommonIcon {...props} />, "CommonIcon", props);
}
