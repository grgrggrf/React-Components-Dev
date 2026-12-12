import { ArrowRightOutlined, CaretRightOutlined, HeartOutlined, RightOutlined, StarOutlined } from "@ant-design/icons";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import type { CSSProperties } from "react";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import type { CarouselArrow, CarouselMark } from "./types";
import styles from "./MediaCarousel.module.css";

const icons = { arrow: ArrowRightOutlined, chevron: RightOutlined, play: CaretRightOutlined, heart: HeartOutlined, star: StarOutlined };

export function Mark({ mark, fallback, angle = 0, defaultSize }: {
  mark?: CarouselMark; fallback: NonNullable<CarouselMark["icon"]>; angle?: number; defaultSize: number;
}) {
  const kind = mark?.icon ?? fallback;
  const size = clampFinite(mark?.size, 4, 96, defaultSize);
  const rotation = typeof mark?.rotation === "number" ? mark.rotation
    : kind === "chevron" || kind === "arrow" || kind === "play" ? angle : 0;
  const Icon = kind in icons ? icons[kind as keyof typeof icons] : undefined;
  let content = mark?.content;
  if (content == null) {
    if (kind === "tv") content = <MediaIcon name="tv" size={size} />;
    else if (Icon) content = <Icon />;
    else if (kind === "image" && mark?.image) content = <img src={mark.image} alt="" draggable={false} />;
    else if (kind === "text" || kind === "image") content = mark?.text || "✦";
    else content = <i className={kind === "pill" ? styles.pill : styles.dot} />;
  }
  return <span aria-hidden="true" className={styles.mark} style={{
    width: size, height: size, fontSize: size, color: mark?.color, transform: `rotate(${rotation}deg)`,
  }}>{content}</span>;
}

export function ArrowButton({ mark, previous, vertical, disabled, onClick }: {
  mark?: CarouselArrow; previous?: boolean; vertical: boolean; disabled: boolean; onClick: () => void;
}) {
  if (mark?.visible === false) return null;
  const color = mark?.background === "custom" ? mark.backgroundColor ?? "#394958" : undefined;
  const style = { "--button-size": `${clampFinite(mark?.buttonSize, 24, 120, 32)}px`, backgroundColor: color } as CSSProperties;
  return <button type="button" className={styles.arrow} data-action={previous ? "previous" : "next"} data-fill={mark?.background} aria-label={previous ? "上一条" : "下一条"}
    style={style} disabled={disabled} onClick={onClick}>
    <Mark mark={mark} fallback="chevron" defaultSize={18} angle={vertical ? previous ? 270 : 90 : previous ? 180 : 0} />
  </button>;
}
