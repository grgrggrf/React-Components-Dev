import { commonIconCatalog, loaderCatalog, loaderStyles } from "../../uiComponents";
import type { CommonIconCategory, LoaderStatus } from "../../uiComponents";
import { createSearchIndex } from "../../utils";
import type { SearchIndex } from "../../utils";

export type IconScene = LoaderStatus | "common" | Exclude<CommonIconCategory, "website">;
export const iconGroups = { ...loaderStyles, website: { label: "网站图标" } };
const defaultBusinessColor = "#334155";

/** 页面统一收录两种组件的目录；常用操作不会混入加载器的图标选项。 */
export const iconLibraryCatalog = [
  ...loaderCatalog.map(icon => ({ ...icon, kind: "loader" as const })),
  ...(["cartoon", "business"] as const).flatMap(style => {
    const icons = commonIconCatalog
      .filter(icon => !("group" in icon))
      .filter(icon => style === "business" || !("businessOnly" in icon))
      .map(icon => ({
        kind: "common" as const,
        value: `common-${style}-${icon.name}` as const,
        name: icon.name,
        label: icon.label,
        style,
        scenes: "businessOnly" in icon ? icon.categories : ["common", ...("categories" in icon ? icon.categories : [])] as const,
        color: style === "cartoon" || "businessOnly" in icon ? icon.color : defaultBusinessColor,
        description: icon.description,
      }));
    if (style === "cartoon") return icons;
    return [
      ...icons.filter(icon => icon.color !== defaultBusinessColor),
      ...icons.filter(icon => icon.color === defaultBusinessColor),
    ];
  }),
  ...commonIconCatalog.filter(icon => "group" in icon).map(icon => ({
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

export type CatalogIcon = (typeof iconLibraryCatalog)[number];

let searchIndex: SearchIndex<CatalogIcon> | undefined;

export function searchLibraryIcons(query: string) {
  if (!query.trim()) return iconLibraryCatalog;

  // 目录是静态数据，首次搜索时建立拼音索引，后续输入复用。
  searchIndex ??= createSearchIndex(iconLibraryCatalog, {
    getText: icon => icon.label,
    getAliases: icon => [
      icon.value,
      ...(icon.kind === "common" ? [icon.name] : []),
      icon.description,
      ...(icon.style === "website" ? [iconGroups.website.label, "favicon"] : []),
    ],
  });
  return searchIndex.search(query, Infinity);
}
