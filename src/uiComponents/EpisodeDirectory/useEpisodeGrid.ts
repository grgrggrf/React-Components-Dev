import { useLayoutEffect, useRef, useState } from "react";
import type { EpisodeSettings } from "./types";

const gap = 6;

function dimension(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return undefined;
  return Math.max(32, Math.min(2000, Math.round(value)));
}

/** 按可用宽度分行，按钮、虚拟列表和加载占位共享同一套尺寸。 */
export function useEpisodeGrid({ media = "video", columns = 6, itemWidth, itemHeight }: EpisodeSettings) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(500);
  useLayoutEffect(() => {
    const node = container.current;
    if (!node) return;
    const measure = () => {
      if (node.clientWidth > 0) setWidth(node.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const videoColumns = Number.isSafeInteger(columns) && columns > 0 ? Math.min(columns, 12) : 6;
  const limit = media === "video" ? videoColumns : media === "comic" ? 2 : 1;
  const fixedWidth = dimension(itemWidth);
  const fit = fixedWidth === undefined
    ? Math.floor(width / (media === "comic" ? 145 : 58))
    : Math.floor((width + gap) / (fixedWidth + gap));
  const count = Math.max(1, Math.min(limit, fit));
  const columnWidth = fixedWidth === undefined ? (width - (count - 1) * gap) / count : Math.min(width, fixedWidth);
  const buttonHeight = dimension(itemHeight) ?? (media === "novel" ? 43 : 56);
  return { container, columns: count, columnWidth, fixedWidth, rowHeight: buttonHeight + gap };
}
