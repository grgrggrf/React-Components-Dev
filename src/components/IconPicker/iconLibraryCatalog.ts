import { commonIconCatalog, loaderCatalog, loaderStyles } from "../../uiComponents";
import type { CommonIconCategory, LoaderStatus, FloatingIconName, FloatingIconStyle } from "../../uiComponents";
import { createSearchIndex } from "../../utils/search/createSearchIndex";
import type { SearchIndex } from "../../utils/search/createSearchIndex";
import { componentEntry, isRelatedIcon } from "./componentUsage";

export type IconScene = LoaderStatus | "common" | "floating" | Exclude<CommonIconCategory, "website">;
export const iconGroups = { ...loaderStyles, website: { label: "网站图标" }, anime: { label: "动漫" }, chibi: { label: "Q版" } };
const defaultBusinessColor = "#334155";
const floatingNames = { message: "对话", service: "客服", edit: "编辑", down: "向下", top: "回到顶部" } satisfies Record<FloatingIconName, string>;
const floatingVariants = { outlined: "线框", filled: "实心", twotone: "双色" } satisfies Record<FloatingIconStyle, string>;

/** 页面统一收录两种组件的目录；常用操作不会混入加载器的图标选项。 */
const catalogEntries = [
  ...loaderCatalog.map(icon => ({ ...icon, kind: "loader" as const })),
  ...(["cartoon", "business"] as const).flatMap(style => {
    return commonIconCatalog
      .filter((icon): icon is Exclude<typeof icon, { group: string }> => !("group" in icon))
      .filter(icon => style === "business" || !("businessOnly" in icon))
      .map(icon => ({
        kind: "common" as const,
        value: `common-${style}-${icon.name}` as const,
        name: icon.name,
        label: icon.label,
        style,
        scenes: [
          ...("businessOnly" in icon ? [] : ["common"] as const),
          ...("categories" in icon ? icon.categories ?? [] : []),
        ] as const,
        color: style === "cartoon" || "businessOnly" in icon ? icon.color : defaultBusinessColor,
        description: icon.description,
      }));
  }),
  ...(Object.keys(floatingNames) as FloatingIconName[]).flatMap(name =>
    (Object.keys(floatingVariants) as FloatingIconStyle[]).map(variant => ({
      kind: "floating" as const, name, variant, value: `floating-${name}-${variant}` as const,
      label: floatingNames[name] + " · " + floatingVariants[variant], style: "business" as const,
      scenes: ["floating"] as const, color: defaultBusinessColor,
      description: "悬浮按钮使用的 Ant Design 图标",
    }))),
  ...commonIconCatalog.filter(icon => "src" in icon).map(icon => ({
    kind: "illustration" as const, value: icon.name, name: icon.name, label: icon.label,
    style: icon.group, scenes: icon.categories, color: icon.color, description: icon.description,
  })),
  ...commonIconCatalog.filter(icon => "palette" in icon).map(icon => ({
    kind: "common" as const,
    value: `common-website-${icon.name}` as const,
    name: icon.name,
    label: icon.label,
    style: icon.group,
    palette: icon.palette,
    scenes: [] as IconScene[],
    color: icon.color,
    description: icon.description,
  })),
];

export type CatalogIcon = (typeof catalogEntries)[number];

export function entryLabel(icon: CatalogIcon) {
  if (icon.kind === "illustration" || (icon.kind === "common" && icon.style === "business")) {
    return componentEntry(icon.name)?.label;
  }
}

/** 入口只列出导航使用的款式，单个组件则保留各种可选风格。 */
export function matchesComponent(icon: CatalogIcon, scope: string) {
  if (scope === "all") return true;
  if (icon.kind === "loader") return scope === "/loader";
  if (icon.kind === "floating") return scope === "/floating-button";
  if (scope === "entries") return Boolean(entryLabel(icon));
  if (scope === "/http-status" && icon.name.startsWith("status-cartoon-")) return true;
  return isRelatedIcon(scope, icon.name);
}

// 商务目录合并后统一排序；双色款即使主色为 #334155，也有独立的辅助色。
function belongsBeforeSearch(icon: CatalogIcon) {
  return icon.style === "business" && (icon.color.toLowerCase() !== defaultBusinessColor ||
    (icon.kind === "floating" && icon.variant === "twotone"));
}

const searchIndexInCatalog = catalogEntries.findIndex(icon => icon.value === "common-business-search");
const fromSearch = catalogEntries.slice(searchIndexInCatalog);
export const iconLibraryCatalog = [
  ...catalogEntries.slice(0, searchIndexInCatalog),
  ...fromSearch.filter(belongsBeforeSearch),
  ...fromSearch.filter(icon => !belongsBeforeSearch(icon)),
];

let searchIndex: SearchIndex<CatalogIcon> | undefined;

export function searchLibraryIcons(query: string) {
  if (!query.trim()) return iconLibraryCatalog;

  // 目录是静态数据，首次搜索时建立拼音索引，后续输入复用。
  searchIndex ??= createSearchIndex(iconLibraryCatalog, {
    getText: icon => icon.label,
    getAliases: icon => [
      icon.value,
      ...(icon.kind === "common" ? [icon.name] : []),
      ...(icon.kind === "common" || icon.kind === "illustration" ? componentEntry(icon.name)?.keywords ?? [] : []),
      ...(icon.kind === "illustration" && icon.style !== "cartoon" ? [iconGroups[icon.style].label, "AI拟人", "AI娘", ...(icon.style === "chibi" ? ["Q版", "Q萌"] : ["动漫", "二次元"])] : []),
      icon.description,
      ...(icon.style === "website" ? [iconGroups.website.label, "favicon"] : []),
    ],
  });
  return searchIndex.search(query, Infinity);
}
