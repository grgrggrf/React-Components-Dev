import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { Watermark as AntWatermark } from "antd";

export interface WatermarkProps {
  children?: ReactNode;
  enabled?: boolean;
  layout?: "staggered" | "grid" | "corner";
  content?: string | readonly string[];
  /** 有图片地址时优先使用图片；图片加载失败后使用 content。 */
  image?: string;
  imageWidth?: number;
  fontSize?: number;
  color?: string;
  opacity?: number;
  angle?: number;
  gapX?: number;
  gapY?: number;
  className?: string;
  style?: CSSProperties;
}
const defaultText = "内部样稿\n林栀 · LC-024";

function useLogo(src?: string) {
  const [result, setResult] = useState<{
    src: string;
    image: HTMLImageElement | null;
  }>();
  useEffect(() => {
    if (!src) return;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => setResult({ src, image });
    image.onerror = () => setResult({ src, image: null });
    image.src = src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);
  return result?.src === src ? result?.image : undefined;
}

interface MarkProps {
  lines: string[];
  image?: HTMLImageElement | null;
  width: number;
  height: number;
  fontSize: number;
  color: string;
  angle: number;
  gapX: number;
  gapY: number;
  corner: boolean;
}

// SVG 图案只定义一次，浏览器负责重复铺设。旋转后的包围盒用于保留实际间距。
function AlignedMark({
  lines,
  image,
  width,
  height,
  fontSize,
  color,
  angle,
  gapX,
  gapY,
  corner,
}: MarkProps) {
  const id = useId().replace(/:/g, "");
  const group = useRef<SVGGElement>(null);
  const [bounds, setBounds] = useState({ x: 0, y: 0, width: 1, height: 1 });
  const text = lines.join("\n");
  useLayoutEffect(() => {
    const el = group.current;
    if (!el) return;
    const box = el.getBBox();
    setBounds((prev) =>
      prev.x === box.x &&
      prev.y === box.y &&
      prev.width === box.width &&
      prev.height === box.height
        ? prev
        : { x: box.x, y: box.y, width: box.width, height: box.height },
    );
  }, [text, image, width, height, fontSize]);
  const rad = (angle * Math.PI) / 180,
    c = Math.abs(Math.cos(rad)),
    s = Math.abs(Math.sin(rad));
  const w = Math.max(1, bounds.width * c + bounds.height * s),
    h = Math.max(1, bounds.width * s + bounds.height * c);
  const shape = (
    <g id={id + "-shape"} ref={group}>
      {image ? (
        <image href={image.src} width={width} height={height} />
      ) : (
        <text
          fill={color}
          fontFamily="system-ui, sans-serif"
          fontSize={fontSize}
          fontWeight={500}
          textAnchor="middle"
        >
          {lines.map((line, i) => (
            <tspan key={i} x={0} y={i * fontSize * 1.38}>
              {line}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
  const stamp = (
    <use
      href={"#" + id + "-shape"}
      transform={`translate(${w / 2} ${h / 2}) rotate(${angle}) translate(${-bounds.x - bounds.width / 2} ${-bounds.y - bounds.height / 2})`}
    />
  );
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      style={{ display: "block" }}
    >
      <defs>
        {shape}
        <pattern
          id={id + "-tile"}
          patternUnits="userSpaceOnUse"
          x={8}
          y={8}
          width={w + gapX}
          height={h + gapY}
        >
          {stamp}
        </pattern>
      </defs>
      {corner ? (
        <svg x="100%" y="100%" overflow="visible">
          <g transform={`translate(${-w - 12} ${-h - 12})`}>{stamp}</g>
        </svg>
      ) : (
        <rect width="100%" height="100%" fill={`url(#${id}-tile)`} />
      )}
    </svg>
  );
}

function Layer({
  layout = "staggered",
  content = defaultText,
  image,
  imageWidth = 78,
  fontSize = 15,
  color = "#54645e",
  opacity = 24,
  angle = -22,
  gapX = 36,
  gapY = 32,
}: WatermarkProps) {
  const logo = useLogo(image);
  const lines = useMemo(
    () =>
      typeof content === "string"
        ? content.split(/\r?\n/)
        : Array.from(content),
    [content],
  );
  if (image && logo === undefined) return null;
  if (!logo && !lines.some(Boolean)) return null;
  const w = Math.max(1, imageWidth),
    h = logo ? (w * logo.naturalHeight) / logo.naturalWidth : 0;
  const x = Math.max(0, gapX),
    y = Math.max(0, gapY);
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        userSelect: "none",
        zIndex: 1,
        opacity: Math.max(0, Math.min(100, opacity)) / 100,
      }}
    >
      {layout === "staggered" ? (
        <AntWatermark
          key={logo?.src}
          inherit={false}
          style={{ width: "100%", height: "100%" }}
          rotate={angle}
          gap={[x, y]}
          content={lines}
          font={{
            fontSize,
            color,
            fontFamily: "system-ui, sans-serif",
            fontWeight: 500,
          }}
          image={logo?.src}
          width={logo ? w : undefined}
          height={logo ? h : undefined}
        />
      ) : (
        <AlignedMark
          lines={lines}
          image={logo}
          width={w}
          height={h}
          fontSize={fontSize}
          color={color}
          angle={angle}
          gapX={x}
          gapY={y}
          corner={layout === "corner"}
        />
      )}
    </div>
  );
}

export function Watermark({
  children,
  enabled = true,
  className,
  style,
  ...mark
}: WatermarkProps) {
  return (
    <div
      className={className}
      style={{ position: "relative", isolation: "isolate", ...style }}
    >
      {children}
      {enabled && <Layer {...mark} />}
    </div>
  );
}
