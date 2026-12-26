import type { Snapshot } from "../../shared/presets/model";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { getLibraryIcon, libraryArtwork, readLibraryIcon } from "../IconPicker/libraryArtwork";

// 仅在查看图标方案时加载完整图标目录，首页和其他组件不必建立图标搜索索引。
export default function PresetIcon({ item }: { item: Snapshot }) {
  const icon = typeof item.params.selected === "string" && getLibraryIcon(item.params.selected);
  if (!icon) return <CommonIcon name="palette" size={28} />;
  const size = icon.style === "website" ? item.params.siteSize : item.params.standardSize;
  const choice = readLibraryIcon(item.code);
  return libraryArtwork(icon, { ...choice, id: icon.value },
    typeof size === "number" ? Math.min(48, Math.max(12, size)) : 30).node;
}
