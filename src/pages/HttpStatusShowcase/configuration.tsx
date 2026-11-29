import type { ReactNode } from "react";
import { CommonIcon, httpStatusCodes } from "../../uiComponents";
import type { CommonIconName, HttpStatusCode, HttpStatusPageProps } from "../../uiComponents";
import { getLibraryIcon, libraryArtwork } from "../../components/IconPicker/libraryArtwork";
import type { IconChoice } from "../../components/IconPicker/libraryArtwork";

export type ArtSource = HttpStatusCode | "default" | "cartoon" | "library" | "custom" | "none";
export interface PageSettings extends Pick<HttpStatusPageProps, "title" | "description" | "primaryLabel" | "secondaryLabel" | "retryAfter" | "appearance"> {
  source?: ArtSource;
  choice?: IconChoice;
  picture?: { name: string; url: string };
}
const cartoonNames = {
  401: "status-cartoon-failure-401", 403: "status-cartoon-failure-403", 404: "status-cartoon-failure-404",
  410: "status-cartoon-failure-410", 429: "status-cartoon-failure-429", 500: "status-cartoon-500",
  502: "status-cartoon-failure-502", 503: "status-cartoon-failure-503", 504: "status-cartoon-504",
} satisfies Record<HttpStatusCode, CommonIconName>;
export const defaultChoice: IconChoice = { id: "common-business-search" };

export function configuredArtwork(code: HttpStatusCode, settings: PageSettings): { node?: ReactNode; jsx?: () => string; component?: string } {
  const size = settings.appearance?.artSize ?? 200;
  switch (settings.source) {
    case "cartoon": {
      const name = cartoonNames[code];
      return { node: <CommonIcon name={name} size={size} />, component: "CommonIcon",
        jsx: () => '<CommonIcon name="' + name + '" size={' + size + '} />' };
    }
    case "library": {
      const choice = settings.choice ?? defaultChoice;
      const item = getLibraryIcon(choice.id);
      return item ? libraryArtwork(item, choice, size) : {};
    }
    case "custom": {
      const picture = settings.picture;
      if (!picture) return {};
      return { node: <img src={picture.url} alt="" />, jsx: () => "<img alt=\"\" src={" + JSON.stringify(picture.url) + "} />" };
    }
    case "none": return { node: null, jsx: () => "null" };
    default: return {};
  }
}

export function selectedPreset(source: ArtSource | undefined) {
  return typeof source === "number" && httpStatusCodes.includes(source) ? source : undefined;
}
