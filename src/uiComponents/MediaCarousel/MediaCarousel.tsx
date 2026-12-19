import { Carousel } from "antd";
import { PauseOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, RefObject } from "react";
import type { CarouselRef } from "antd/es/carousel";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { ArrowButton, Mark } from "./CarouselControls";
import { CarouselSlide, itemLink } from "./CarouselSlide";
import type { CarouselItem, CarouselOptions, MediaCarouselProps } from "./types";
import styles from "./MediaCarousel.module.css";

function indexInList(index: number | undefined, length: number) {
  return Math.trunc(clampFinite(index, 0, Math.max(0, length - 1), 0));
}

// Ant Design 会在 initialSlide 改变时跳转。同一组条目只在挂载时读取一次。
const SlideTrack = memo(function SlideTrack({ items, index, engine, effect, speed, loop, draggable, onMove }: {
  items: readonly CarouselItem[]; index: number; engine: RefObject<CarouselRef | null>;
  effect: CarouselOptions["effect"]; speed: number; loop: boolean; draggable: boolean; onMove: (index: number) => void;
}) {
  const [initial] = useState(index);
  return <Carousel ref={engine} initialSlide={initial} effect={effect === "fade" ? "fade" : "scrollx"}
    dots={false} arrows={false} accessibility={false} infinite={loop} draggable={draggable} swipe={draggable}
    rtl={false} useCSS={speed > 0} speed={speed} beforeChange={(from, to) => { if (from !== to) onMove(to); }}>
    {items.map((item, i) => <div key={item.id}><CarouselSlide item={item} eager={i === index} /></div>)}
  </Carousel>;
});

export function MediaCarousel({
  items, defaultIndex = 0, onChange, ref, label = "图片轮播", emptyText = "暂无轮播内容", className, style, paused = false,
  layout = "poster", aspectRatio = 2.15, radius = 16, showThumbnails = true, accentColor = "#287b70",
  railBackground = "auto", railColor = "#827e95", indicatorPosition = "bottom", indicatorAlign = "left",
  indicatorDirection = "horizontal", activeIndicator, inactiveIndicator, showArrows = true,
  arrowPosition = "bottom-right", arrowDirection = "horizontal", previousButton, nextButton,
  effect = "slide", transitionMs = 350, autoPlay = false, intervalMs = 4000, loop = true,
  pauseOnHover = true, draggable = true, showPlaybackControl = true,
}: MediaCarouselProps) {
  const engine = useRef<CarouselRef>(null);
  const root = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const trackKey = useMemo(() => JSON.stringify(items.map(item => item.id)), [items]);
  const [selected, setSelected] = useState(() => {
    const index = indexInList(defaultIndex, items.length);
    return { id: items[index]?.id, index: items.length ? index : defaultIndex };
  });
  const found = selected.id !== undefined && items[selected.index]?.id === selected.id
    ? selected.index : items.findIndex(item => item.id === selected.id);
  const active = found >= 0 ? found : indexInList(selected.index, items.length);
  const current = items[active];
  if (current && (selected.id !== current.id || selected.index !== active)) setSelected({ id: current.id, index: active });

  const [playing, setPlaying] = useState(autoPlay);
  const [lastAutoPlay, setLastAutoPlay] = useState(autoPlay);
  if (lastAutoPlay !== autoPlay) {
    setLastAutoPlay(autoPlay);
    setPlaying(autoPlay);
  }
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onscreen, setOnscreen] = useState(true);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const multiple = items.length > 1;
  const atEnd = !loop && active === items.length - 1;
  const running = playing && !atEnd;
  const speed = reduced || effect === "none" ? 0 : clampFinite(transitionMs, 0, 5000, 350);
  const timing = clampFinite(intervalMs, 500, 3600000, 4000);
  useEffect(() => {
    const change = () => setHidden(document.hidden);
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(!!media?.matches);
    document.addEventListener("visibilitychange", change);
    media?.addEventListener("change", motion);
    change();
    motion();
    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => setOnscreen(entry.isIntersecting)) : null;
    if (root.current) observer?.observe(root.current);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", change);
      media?.removeEventListener("change", motion);
    };
  }, []);
  useEffect(() => {
    if (!multiple || railBackground !== "transparent" || typeof ResizeObserver !== "function") return;
    const frame = root.current;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const height = entry.borderBoxSize?.[0]?.blockSize ?? (entry.target as HTMLElement).offsetHeight;
        frame?.style.setProperty(entry.target === top.current ? "--nav-top" : "--nav-bottom", height + "px");
      }
    });
    if (top.current) observer.observe(top.current, { box: "border-box" });
    if (bottom.current) observer.observe(bottom.current, { box: "border-box" });
    return () => {
      observer.disconnect();
      frame?.style.removeProperty("--nav-top");
      frame?.style.removeProperty("--nav-bottom");
    };
  }, [multiple, railBackground]);
  useEffect(() => {
    if (!multiple || !running || paused || hidden || !onscreen || focused || (pauseOnHover && hovered)) return;
    const timer = window.setTimeout(() => engine.current?.next(), Math.max(timing, speed + 50));
    return () => window.clearTimeout(timer);
  }, [multiple, running, paused, hidden, onscreen, focused, pauseOnHover, hovered, active, current?.id, timing, speed]);

  function goTo(index: number) {
    const target = indexInList(index, items.length);
    if (target !== active) engine.current?.goTo(target, speed === 0);
  }
  useImperativeHandle(ref, () => ({ goTo }));
  const onMove = useCallback((index: number) => {
    const item = items[index];
    if (!item || index === active) return;
    setSelected({ id: item.id, index });
    if (!loop && index === items.length - 1) setPlaying(false);
    onChange?.(index, item);
  }, [items, active, loop, onChange]);
  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (!multiple || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (target.closest("input,textarea,select,[contenteditable=true]")) return;
    const vertical = target.closest("[data-axis=vertical]");
    switch (event.key) {
      case "Home": goTo(0); break;
      case "End": goTo(items.length - 1); break;
      case "ArrowUp": if (!vertical) return;
        engine.current?.prev(); break;
      case "ArrowDown": if (!vertical) return;
        engine.current?.next(); break;
      case "ArrowLeft": engine.current?.prev(); break;
      case "ArrowRight": engine.current?.next(); break;
      default: return;
    }
    event.preventDefault();
  }

  const hasArrows = multiple && showArrows && (previousButton?.visible !== false || nextButton?.visible !== false);
  const [arrowDock, arrowAlign] = arrowPosition.split("-");
  const arrows = hasArrows && <div className={styles.arrows} data-axis={arrowDirection} data-align={arrowAlign}
    data-sides={arrowPosition === "sides" || undefined} role="group" aria-label="翻页按钮">
    <ArrowButton mark={previousButton} previous vertical={arrowDirection === "vertical"} disabled={!loop && active === 0} onClick={() => engine.current?.prev()} />
    <ArrowButton mark={nextButton} vertical={arrowDirection === "vertical"} disabled={!loop && active === items.length - 1} onClick={() => engine.current?.next()} />
  </div>;
  const indicators = multiple && indicatorPosition !== "hidden" && <nav className={styles.indicators} data-axis={indicatorDirection}
    data-align={indicatorAlign} aria-label="轮播指示点">{items.map((item, i) => {
      const chosen = i === active;
      return <button type="button" key={item.id} aria-current={chosen || undefined} aria-label={`第 ${i + 1} 张，${item.title || item.alt || "图片"}`}
        onClick={() => goTo(i)}><Mark mark={chosen ? activeIndicator : inactiveIndicator} fallback={chosen ? "pill" : "circle"} defaultSize={chosen ? 20 : 8} /></button>;
    })}</nav>;

  const customStyle = {
    "--ratio": clampFinite(aspectRatio, .5, 5, 2.15), "--radius": clampFinite(radius, 0, 100, 16) + "px",
    "--accent": accentColor, "--rail": railBackground === "custom" ? railColor : railBackground === "transparent" ? "transparent"
      : `color-mix(in srgb, ${current?.backgroundColor || "#294951"} 70%, #10232b)`, ...style,
  } as CSSProperties;
  const detailsUrl = itemLink(current?.href);
  return <section ref={root} aria-label={label} aria-roledescription="轮播" tabIndex={multiple ? 0 : undefined}
    className={[styles.root, className].filter(Boolean).join(" ")} style={customStyle} data-layout={layout} data-rail={railBackground}
    onKeyDown={handleKey} onFocus={event => setFocused(!(event.target as HTMLElement).closest("[data-playback]"))}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    {!current ? <div className={styles.empty} role="status">{emptyText}</div> : <>
      <div className={styles.frame} onPointerEnter={event => setHovered(event.pointerType !== "touch")} onPointerLeave={() => setHovered(false)}>
        <div className={styles.dock} ref={top} data-place="top">{indicatorPosition === "top" && indicators}{arrowDock === "top" && arrows}</div>
        <div className={styles.stage}>
          {multiple ? <SlideTrack key={trackKey} items={items} index={active} engine={engine}
            effect={effect} speed={speed} loop={loop} draggable={draggable} onMove={onMove} />
            : <CarouselSlide item={current} eager />}
          {arrowPosition === "sides" && arrows}
        </div>
        <div className={styles.dock} ref={bottom} data-place="bottom">{indicatorPosition === "bottom" && indicators}{arrowDock === "bottom" && arrows}</div>
      </div>
      {indicatorPosition === "outside" && indicators && <div className={styles.dock} data-place="outside">{indicators}</div>}
      {(multiple && showPlaybackControl || detailsUrl) && <div className={styles.playbar}>
        <span aria-live={running ? "off" : "polite"} aria-atomic="true">{active + 1} / {items.length}</span>
        {detailsUrl && <a href={detailsUrl} aria-label={`查看${current.title || "当前图片"}详情`}>查看详情</a>}
        {multiple && showPlaybackControl && <button data-playback type="button" aria-pressed={running} onClick={() => {
          if (atEnd) goTo(0);
          setPlaying(!running);
        }}>{running ? <PauseOutlined /> : <PlayCircleOutlined />}{running ? "暂停轮播" : "自动播放"}</button>}
      </div>}
      {multiple && showThumbnails && <nav className={styles.thumbnails} aria-label="缩略图">{items.map((item, i) =>
        <button key={item.id} type="button" aria-current={i === active || undefined} aria-label={`第 ${i + 1} 张，${item.title || "图片"}`} onClick={() => goTo(i)}>
          {(item.thumbnail || item.image) && <img key={item.thumbnail || item.image} src={item.thumbnail || item.image} alt="" loading="lazy"
            onError={event => { event.currentTarget.hidden = true; }} style={{ objectFit: item.fit, backgroundColor: item.backgroundColor }} />}
          <span>{item.title || `第 ${i + 1} 张`}</span>
        </button>)}</nav>}
    </>}
  </section>;
}
