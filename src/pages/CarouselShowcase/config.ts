import type { CarouselArrow, CarouselItem, CarouselOptions } from "../../uiComponents/MediaCarousel";

export type MarkTarget = "activeIndicator" | "inactiveIndicator" | "previousButton" | "nextButton";
export type StudioOptions = Required<Omit<CarouselOptions, MarkTarget>> & Record<MarkTarget, CarouselArrow>;
export const initialOptions: StudioOptions = {
  layout: "poster", aspectRatio: 2.15, radius: 16, showThumbnails: true, accentColor: "#287b70",
  railBackground: "auto", railColor: "#827e95", indicatorPosition: "bottom", indicatorAlign: "left",
  indicatorDirection: "horizontal", activeIndicator: { icon: "tv", size: 20, color: "#ffffff" },
  inactiveIndicator: { icon: "circle", size: 8, color: "#93a1ac" },
  showArrows: true, arrowPosition: "bottom-right", arrowDirection: "horizontal",
  previousButton: { icon: "chevron", size: 18, buttonSize: 32, background: "default" },
  nextButton: { icon: "chevron", size: 18, buttonSize: 32, background: "default" },
  effect: "slide", transitionMs: 350, autoPlay: false, intervalMs: 4000, loop: true, pauseOnHover: true,
  draggable: true, showPlaybackControl: true,
};
const art = import.meta.env.BASE_URL + "carousel/";
export const sampleItems: CarouselItem[] = [
  { id: "coast", image: art + "coast.webp", title: "海岸来信", category: "影像专栏", description: "沿着北大西洋的海岸线，寻找风与潮汐留下的痕迹。",
    alt: "群山之间的海湾与海上巨岩", backgroundColor: "#294951", fit: "cover" },
  { id: "dragon", image: art + "white-dragon.webp", title: "白龙绘集", category: "角色图鉴", description: "从龙角到裙摆，翻开白龙少女的角色设定。",
    alt: "浅紫色长发的白龙少女全身立绘", backgroundColor: "#b6a8cb", fit: "contain" },
  { id: "mountain", image: art + "mountain.webp", title: "山风手记", category: "插画连载", description: "这一期，跟着画中人走进山间的故事。",
    alt: "山风手记的角色立绘", backgroundColor: "#bdb3cb", fit: "contain" },
];

export function componentCode(items: CarouselItem[], options: StudioOptions, index: number) {
  return [
    'import { MediaCarousel } from "./uiComponents/MediaCarousel";',
    'import type { MediaCarouselProps } from "./uiComponents/MediaCarousel";', "",
    "const config = " + JSON.stringify({ items, ...options, defaultIndex: index }, null, 2) + " satisfies MediaCarouselProps;", "",
    "export default function Example() {", "  return <MediaCarousel {...config} />;", "}",
  ].join("\n");
}
