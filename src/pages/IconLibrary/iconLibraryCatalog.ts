import { commonIconCatalog, loaderCatalog } from "../../uiComponents";
import type { CommonIconCategory, LoaderStatus } from "../../uiComponents";

export type IconScene = LoaderStatus | "common" | CommonIconCategory;

/** 页面统一收录两种组件的目录；常用操作不会混入加载器的图标选项。 */
export const iconLibraryCatalog = [
  ...loaderCatalog.map(icon => ({ ...icon, kind: "loader" as const })),
  ...(["cartoon", "business"] as const).flatMap(style => commonIconCatalog.map(icon => ({
    kind: "common" as const,
    value: `common-${style}-${icon.name}` as const,
    name: icon.name,
    label: icon.label,
    style,
    scenes: ["common", ...("categories" in icon ? icon.categories : [])] as const,
    color: style === "cartoon" ? icon.color : "#334155",
    description: icon.description,
  }))),
];

export type CatalogIcon = (typeof iconLibraryCatalog)[number];
