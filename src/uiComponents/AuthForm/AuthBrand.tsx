import { useEffect, useRef } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { commonIconCatalog, isWebsiteIcon } from "../../shared/icons/commonIconCatalog";
import { LoaderGlyph } from "../../shared/loader/LoaderGlyph";
import { loaderCatalog } from "../../shared/loader/loaderCatalog";
import { FloatingIcon } from "../../shared/floatingIcons/FloatingIcon";
import type { FloatingIconName, FloatingIconStyle } from "../../shared/floatingIcons/FloatingIcon";
import type { AuthConfig } from "./config";

function Portrait({
  src,
  size,
  color,
  quality,
}: { src: string } & Pick<AuthConfig["brand"], "size" | "color" | "quality">) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (quality === "hd" && !color) return;
    let active = true;
    const image = new Image();
    image.onload = () => {
      const canvas = ref.current;
      if (!active || !canvas) return;
      const side =
        quality === "hd" ? Math.min(512, Math.ceil(size * Math.max(3, window.devicePixelRatio))) : 80;
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const scale = Math.min(side / image.width, side / image.height);
      const w = image.width * scale,
        h = image.height * scale;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h);
      if (color) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, side, side);
      }
    };
    image.src = src;
    return () => {
      active = false;
    };
  }, [src, size, color, quality]);
  return quality === "hd" && !color ? (
    <img
      src={src}
      width={size}
      height={size}
      alt=""
      style={{ width: size, height: size, flexShrink: 0, objectFit: "contain" }}
    />
  ) : (
    <canvas ref={ref} aria-hidden style={{ width: size, height: size }} />
  );
}
export function AuthBrand({ brand }: { brand: AuthConfig["brand"] }) {
  const { kind, id, size, color } = brand;
  if (kind === "none") return null;
  if (kind === "symbol")
    return <span style={{ fontSize: size, color: color || undefined, lineHeight: 1 }}>{brand.symbol}</span>;
  const name = id.replace(/^common-(cartoon|business|website)-/, "");
  const entry = commonIconCatalog.find((x) => x.name === name);
  if (entry && "src" in entry) return <Portrait {...brand} src={entry.src} />;
  if (entry && id.startsWith("common-"))
    return (
      <IconGlyph
        name={entry.name}
        size={size}
        visualStyle={id.startsWith("common-cartoon-") ? "cartoon" : "business"}
        color={color || undefined}
        websitePalette={
          color && isWebsiteIcon(entry.name) ? { lightOutline: color, darkOutline: color } : undefined
        }
      />
    );
  const loader = loaderCatalog.find((x) => x.value === id);
  if (loader)
    return (
      <LoaderGlyph
        shape={loader.value}
        visualStyle={loader.style}
        status={loader.scenes[0]}
        size={size}
        color={color || loader.color}
        showLabel={false}
        animated={false}
        display="inline"
      />
    );
  const floating = /^floating-(message|service|edit|down|top)-(outlined|filled|twotone)$/.exec(id);
  if (floating)
    return (
      <span style={{ display: "inline-flex", fontSize: size, color: color || undefined }}>
        <FloatingIcon name={floating[1] as FloatingIconName} variant={floating[2] as FloatingIconStyle} />
      </span>
    );
  return null;
}
