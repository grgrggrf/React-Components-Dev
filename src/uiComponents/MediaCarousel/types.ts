import type { CSSProperties, ReactNode, Ref } from "react";

export interface CarouselItem {
  id: string;
  image: string;
  alt?: string;
  thumbnail?: string;
  category?: string;
  title?: string;
  description?: string;
  backgroundColor?: string;
  fit?: "cover" | "contain";
  href?: string;
}

export interface CarouselMark {
  icon?: "circle" | "pill" | "tv" | "chevron" | "arrow" | "play" | "star" | "heart" | "text" | "image";
  text?: string;
  image?: string;
  size?: number;
  color?: string;
  rotation?: number | "auto";
  /** 业务方可以传自己的图标节点。 */
  content?: ReactNode;
}

export interface CarouselArrow extends CarouselMark {
  visible?: boolean;
  buttonSize?: number;
  background?: "default" | "transparent" | "custom";
  backgroundColor?: string;
}

export interface CarouselOptions {
  layout?: "poster" | "split" | "image";
  aspectRatio?: number;
  radius?: number;
  showThumbnails?: boolean;
  accentColor?: string;
  railBackground?: "auto" | "transparent" | "custom";
  railColor?: string;
  indicatorPosition?: "top" | "bottom" | "outside" | "hidden";
  indicatorAlign?: "left" | "center" | "right";
  indicatorDirection?: "horizontal" | "vertical";
  activeIndicator?: CarouselMark;
  inactiveIndicator?: CarouselMark;
  showArrows?: boolean;
  arrowPosition?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "sides";
  arrowDirection?: "horizontal" | "vertical";
  previousButton?: CarouselArrow;
  nextButton?: CarouselArrow;
  effect?: "slide" | "fade" | "none";
  transitionMs?: number;
  autoPlay?: boolean;
  intervalMs?: number;
  loop?: boolean;
  pauseOnHover?: boolean;
  draggable?: boolean;
  showPlaybackControl?: boolean;
}

export interface MediaCarouselHandle {
  goTo: (index: number) => void;
}

export interface MediaCarouselProps extends CarouselOptions {
  items: readonly CarouselItem[];
  /** 临时挂起自动翻页。解除后沿用原有的播放选择。 */
  paused?: boolean;
  defaultIndex?: number;
  onChange?: (index: number, item: CarouselItem) => void;
  label?: string;
  emptyText?: string;
  ref?: Ref<MediaCarouselHandle>;
  className?: string;
  style?: CSSProperties;
}
