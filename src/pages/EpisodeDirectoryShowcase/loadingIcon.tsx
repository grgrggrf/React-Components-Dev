import type { ReactNode } from "react";
import type { EpisodeLoadingIndicator } from "../../uiComponents";
import { getLibraryIcon, libraryArtwork } from "../../components/IconPicker/libraryArtwork";
import type { IconChoice } from "../../components/IconPicker/libraryArtwork";

export type IndicatorKey = "pageIndicator" | "lazyIndicator";
export interface LoadingIconDraft {
  source: "preset" | "library" | "symbol" | "image";
  library: IconChoice;
  symbol: string;
  image: string;
  filename: string;
  notice: string;
}
export const defaultLoadingIcon: LoadingIconDraft = {
  source: "preset",
  library: { id: "common-business-star" },
  symbol: "✦",
  image: "",
  filename: "",
  notice: "",
};
interface IconArtwork {
  node: ReactNode;
  jsx: () => string;
  component?: string;
}
export type LoadingArtworks = Record<IndicatorKey, IconArtwork | undefined>;

// 预览和复制均使用同一份图稿；仅在生成示例时序列化图片数据。
export function loadingArtwork(
  draft: LoadingIconDraft,
  indicator: EpisodeLoadingIndicator,
): IconArtwork | undefined {
  switch (draft.source) {
    case "preset":
      return undefined;
    case "library": {
      const item = getLibraryIcon(draft.library.id);
      if (!item) return undefined;
      const choice =
        indicator.iconColor && item.style === "business"
          ? { ...draft.library, color: indicator.iconColor }
          : draft.library;
      return libraryArtwork(item, choice, indicator.iconSize ?? 28);
    }
    case "symbol":
      return draft.symbol.trim()
        ? { node: draft.symbol, jsx: () => JSON.stringify(draft.symbol) }
        : undefined;
    case "image":
      return draft.image
        ? {
            node: <img src={draft.image} alt="" />,
            jsx: () => '<img alt="" src={' + JSON.stringify(draft.image) + "} />",
          }
        : undefined;
  }
}

export const imageTypes = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"];
export async function readLoadingImage(file: File) {
  if (!imageTypes.includes(file.type)) throw new Error("请选择 PNG、JPG、GIF、WebP 或 SVG 图片。");
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取失败，请重新选择图片。"));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error("无法显示这张图片，请重新选择。");
  }
  return src;
}
