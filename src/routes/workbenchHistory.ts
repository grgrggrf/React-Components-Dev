import { createLocalHistoryStore } from "../uiComponents/BrowsingHistory/localStore";
import type { HistoryVisit } from "../uiComponents/BrowsingHistory/types";
import type { ShowcaseEntry } from "./showcaseCatalog";
import coast from "../uiComponents/VideoPlayer/coast-poster.webp";
import gallery from "../shared/icons/characters/anime-chatgpt-unselected.webp";

export const workbenchHistory = createLocalHistoryStore("component-workbench");

export function workbenchVisit(entry: ShowcaseEntry): HistoryVisit | null {
  if (entry.path === "/browsing-history") return null;
  const visit: HistoryVisit = { href: entry.path, title: entry.label, type: "doc", source: entry.category };
  if (entry.path === "/video-player") return { ...visit, type: "video", cover: coast };
  if (entry.path === "/icons") return { ...visit, type: "image", cover: gallery };
  return visit;
}
