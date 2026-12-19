import { BlockBoundary } from "./BlockBoundary";
import { ResourceImage } from "../../shared/network/ResourceImage";
import { useRequest } from "../../shared/network/context";
import { Suspense, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Modal } from "antd";
import { ReadingMedia } from "./ReadingMedia";
import { AppBlock } from "./AppBlocks";
import { isWebAddress } from "./bindings";
import { usePageData } from "./usePageData";
import { BusinessBlock } from "./BusinessBlocks";
import {
  ArrowLeftOutlined, ArrowRightOutlined, CompassOutlined, DownOutlined,
  EnvironmentOutlined, LeftOutlined, MenuOutlined, ReadOutlined, RightOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { landingBlocks, landingImage, landingRegions } from "./landing";
import type {
  LandingAction, LandingBackground, LandingBlock, LandingPageProps, LandingRegion,
} from "./landing";
import frame from "./ResponsiveLayout.module.css";
import s from "./LandingPage.module.css";

function Background({ value }: { value: LandingBackground }) {
  if (value.mode === "none") return null;
  const background = value.mode === "gradient"
    ? "linear-gradient(130deg," + value.color + "," + value.end + ")"
    : value.mode === "solid" ? value.color : undefined;
  return <div className={s.background} aria-hidden style={{ background, opacity: value.opacity / 100 }}>
    {value.mode === "image" && <img alt="" src={landingImage(value.image)} draggable={false} />}
  </div>;
}

type Controls = Pick<LandingPageProps, "slots" | "onSlideChange" | "slideIndices" | "onRowsChange" | "editing" | "onSubmit"> & {
  act: (action: LandingAction) => void;
  brand: string;
  search?: { id: string; keyword: string; revision: number };
  active?: string;
};

function BlockBody({ block, region, controls }: {
  block: LandingBlock; region: LandingRegion; controls: Controls;
}) {
  const { avatar: Avatar, search: Search, rating: Rating } = controls.slots ?? {};
  const { texts, images = [], size, color, fill } = block;
  const [localSlide, setLocalSlide] = useState(0);
  const text = (i: number) => <span data-landing-text={i}>{texts[i]}</span>;
  const act = (type: LandingAction["type"], index = 0, value = texts[index] ?? "") =>
    controls.act({ type, index, value, block });
  const search = (value: string) => act("search", 0, value);
  switch (block.kind) {
    case "product":
    case "results":
    case "profile":
    case "form":
    case "auth":
    case "chat":
    case "code":
      return <Suspense fallback={<div role="status">正在加载组件…</div>}><AppBlock {...controls} block={block} /></Suspense>;
    case "video":
    case "reader":
    case "comments":
      return <Suspense fallback={<div role="status">正在载入内容…</div>}>
        <ReadingMedia block={block} slots={controls.slots} editing={controls.editing} brand={controls.brand} />
      </Suspense>;
    case "menu":
    case "metric":
    case "chart":
    case "progress":
    case "table":
      return <BusinessBlock {...controls} block={block} navigate={i => act("section", i, block.targets?.[i] ?? "")} />;
    case "brand":
      return <div className={s.brand}><CompassOutlined />{text(0)}</div>;
    case "nav":
      return <nav className={s.nav}>{texts.map((label, i) =>
        <button type="button" key={i} onClick={() => act(i === 0 ? "home" : i === 1 ? "catalog" : "journal", i, label)}>
          {region === "sider" && [<CompassOutlined />, <EnvironmentOutlined />, <ReadOutlined />][i]}{text(i)}
        </button>)}</nav>;
    case "avatar":
      return <button type="button" className={s.avatar} data-landing-field="0" aria-label={texts[0] || "个人主页"} onClick={() => act("profile")}>
        {Avatar ? <Avatar userId={block.id} name={texts[0]} size={size ?? 32} source="initials" background={fill ?? controls.brand} color={color ?? "#fff"} /> :
          <span style={{ width: size ?? 32, background: fill ?? controls.brand, color: color ?? "#fff" }}>{Array.from(texts[0] || "我")[0]}</span>}
      </button>;
    case "search":
      return <div data-landing-field="0" className={s.search} style={{ "--search-ink": color } as CSSProperties}>
        {Search ? <Search variant="pill" placeholder={texts[0]} ariaLabel={texts[0] || "搜索"} color={controls.brand} onSearch={search} /> :
          <label><SearchOutlined /><input type="search" aria-label={texts[0] || "搜索"} placeholder={texts[0]}
            onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); search(e.currentTarget.value); } }} /></label>}
      </div>;
    case "hero": {
      const total = Math.max(1, images.length);
      const active = (controls.slideIndices?.[block.id] ?? localSlide) % total;
      const offset = active * 4;
      const go = (n: number) => {
        const next = (n + total) % total;
        setLocalSlide(next);
        controls.onSlideChange?.(block.id, next);
      };
      return <section className={s.hero} aria-label="轮播图" style={{ minHeight: block.height ?? 238, color }}>
        <ResourceImage key={images[active]} operation="布局图片" src={landingImage(images[active])} alt="" draggable={false}
          fallback={retry => <button type="button" onClick={retry}>背景图加载失败，重新加载</button>} />
        <div className={s.kicker}>{text(offset)}</div>
        <strong aria-live="polite">{text(offset + 1)}</strong>
        <div className={s.caption}>{text(offset + 2)}</div>
        <button type="button" className={s.invite} onClick={() => act("catalog", offset + 3)}>{text(offset + 3)}<ArrowRightOutlined /></button>
        {total > 1 && <div className={s.pager} data-landing-controls="">
          {images.map((_, i) => <button key={i} type="button" aria-label={"第 " + (i + 1) + " 张"} aria-current={i === active} onClick={() => go(i)}><i /></button>)}
          <button type="button" aria-label="上一张" onClick={() => go(active - 1)}><LeftOutlined /></button>
          <button type="button" aria-label="下一张" onClick={() => go(active + 1)}><RightOutlined /></button>
        </div>}
      </section>;
    }
    case "cards":
      return <>
        <div className={s.sectionTitle}>{text(0)}{images.length > 0 &&
          <button type="button" onClick={() => act("catalog", 1)}>{text(1)}<RightOutlined /></button>}</div>
        {!images.length ? <div className={s.status} role="status">暂无图文内容</div> :
        <div className={s.list}>{images.map((image, i) =>
          <button key={i} type="button" onClick={() => act("detail", i, texts[2 + i * 2])}>
            <img src={landingImage(image)} draggable={false} alt="" />
            <strong>{text(2 + i * 2)}</strong><small>{text(3 + i * 2)}</small>
          </button>)}</div>}
      </>;
    case "heading": return <h2 style={{ fontSize: size ?? 23 }}>{text(0)}</h2>;
    case "text": return <div style={{ fontSize: size ?? "var(--body-size, 14px)" }}>{text(0)}</div>;
    case "image": return <figure><ResourceImage key={images[0]} operation="布局图片" draggable={false} src={landingImage(images[0])} alt="" fallback={retry => <button type="button" onClick={retry}>图片加载失败，重新加载</button>} /><figcaption>{text(0)}</figcaption></figure>;
    case "line": return <div className={s.line} role="separator" />;
    case "button":
      return <button type="button" className={s.action} style={{ background: fill ?? controls.brand, color }} onClick={() => act("button")}>
        {text(0)}<ArrowRightOutlined /></button>;
    case "rating":
      return <div className={s.rating}>{Rating
        ? <Rating readOnly value={block.score ?? 5} size={14} gap={2} allowHalf />
        : <span aria-hidden>{"★".repeat(Math.max(0, Math.min(5, Math.round(block.score ?? 5))))}</span>}{text(0)}</div>;
  }
}

function Catalog({ action, items, act, close }: {
  action: LandingAction; items: LandingBlock[]; act: Controls["act"]; close: () => void;
}) {
  const query = action.type === "search" ? action.value.trim() : "";
  const matches = items.flatMap(block => (block.images ?? []).map((image, i) => ({
    image, block, index: i, title: block.texts[2 + i * 2], note: block.texts[3 + i * 2],
  }))).filter(item => [item.title, item.note].join(" ").toLowerCase().includes(query.toLowerCase()));
  const detail = action.type === "detail";
  return <div className={s.catalog}>
    <button type="button" onClick={close}><ArrowLeftOutlined />返回首页</button>
    <h2>{action.type === "profile" ? "个人主页 · " + action.value : query ? "搜索「" + query + "」" : action.value || "全部内容"}</h2>
    {detail ? <>
      <img alt="" src={landingImage(action.block.images?.[action.index])} />
      <p>{action.block.texts[3 + action.index * 2]}</p>
    </> : matches.length ? <div className={s.list}>{matches.map(({ image, block, index, title, note }) =>
      <button key={block.id + "-" + index} type="button" onClick={() => act({ type: "detail", block, index, value: title })}>
        <img alt="" src={landingImage(image)} /><strong>{title}</strong><small>{note}</small>
      </button>)}</div> : <p>{query ? "没有找到匹配的内容" : "暂无更多内容"}</p>}
  </div>;
}

/** 只接收可序列化的页面配置。拖放、历史、草稿与选区由宿主按需提供。 */
export function LandingPage({
  config: provided, slots, className, children, renderBlock, renderEmpty, onAction, onSlideChange,
  editing, loadData, onEvent, onSubmit,
  slideIndices, collapseSider = true, onRowsChange,
}: LandingPageProps) {
  const run = useRequest();
  const { page: config, status } = usePageData(provided, loadData, editing);
  const [dialog, setDialog] = useState<{ title: string; message: string }>();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>();
  const [search, setSearch] = useState<Controls["search"]>();
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<LandingAction>();
  const variant = config.sider ? config.variant : "stack";
  const regions = landingRegions[variant];
  const controls: Controls = {
    slots, slideIndices, onSlideChange, onRowsChange, editing, onSubmit, brand: config.brand, search, active,
    act: onAction ?? (event => {
      setOpen(false);
      const binding = event.block.events?.[event.type === "catalog" && event.block.kind === "cards" ? "more" : event.index];
      if (binding) {
        const { kind, value } = binding;
        if (kind === "none") return;
        if (kind === "dialog") return setDialog({ title: event.value, message: value });
        if (kind === "link") {
          if (isWebAddress(value)) window.location.assign(value);
          else setDialog({ title: "无法打开页面", message: "请检查跳转地址。" });
          return;
        }
        if (kind === "emit") {
          if (!onEvent) setDialog({ title: "模拟事件", message: value + " · " + event.value });
          else void run("布局操作", () => onEvent(value, event)).catch(() =>
            setDialog({ title: "操作失败", message: "请稍后重试。" }));
          return;
        }
        if (!value) return;
      }
      if (!binding) {
        if (event.type === "submit" || event.type === "auth") return;
        if (event.type === "cart" || event.type === "buy") {
          const data = event.data;
          return setDialog({ title: event.type === "cart" ? "模拟加入购物车" : "模拟确认订单",
            message: event.block.texts[0] + " · " + data?.variant + " × " + data?.quantity + "，合计 ¥" + Number(data?.total).toFixed(2) });
        }
        if (event.type === "history" || event.type === "result") {
          return setDialog({ title: event.value, message: String(event.data?.note ?? "已打开示例内容。") });
        }
      }
      const target = binding?.kind === "section" ? binding.value : event.type === "section" ? event.value : event.type === "search"
        ? root.current?.querySelector<HTMLElement>('[data-kind="table"],[data-kind="results"]')?.dataset.landingId : undefined;
      if (target) {
        const selector = '[data-landing-id="' + CSS.escape(target) + '"]';
        const destination = root.current?.querySelector<HTMLElement>(selector);
        if (!destination) return;
        setAction(undefined);
        if (destination.closest('[data-landing-zone="sider"]')) setOpen(true);
        setActive(target);
        if (event.type === "search") setSearch(prev => ({ id: target, keyword: event.value, revision: (prev?.revision ?? 0) + 1 }));
        requestAnimationFrame(() => destination.scrollIntoView({
          block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        }));
        return;
      }
      if (event.type === "section") return;
      setAction(event.type === "home" ? undefined : event);
    }),
  };
  function renderZone(name: LandingRegion, parent?: LandingBlock): ReactNode {
    const zone = parent ? parent.container : config[name];
    if (!zone) return null;
    const extra = !parent && name === "content" ? children : null;
    if (!parent && !zone.items.length && !extra && !renderEmpty && name !== "sider") return null;
    const layout = {
      gridArea: parent ? undefined : name, color: zone.color, "--pad": zone.padding + "px", "--gap": zone.gap + "px",
      "--align": zone.align, "--cols": zone.columns,
    } as CSSProperties;
    const tags = { header: "header", content: "div", footer: "footer", sider: "aside" } as const;
    const Tag = parent ? "div" : tags[name];
    return <Tag key={parent?.id ?? name} data-landing-zone={parent ? undefined : name}
      data-landing-container={parent?.id} className={s.zone} style={layout} data-flow={zone.flow}>
      <Background value={zone.background} />
      {!parent && name === "sider" && collapseSider && zone.items.length > 0 &&
        <button type="button" aria-label="侧栏" aria-expanded={open} className={s.toggle} onClick={() => setOpen(!open)}><MenuOutlined />侧栏<DownOutlined /></button>}
      {zone.items.map(block => {
        const issue = status(block);
        const body = block.kind === "container" ? renderZone(name, block) : <BlockBody block={block} region={name} controls={controls} />;
        return <div key={block.id} data-landing-id={block.id} data-kind={block.kind} data-width={block.widthPx == null ? block.width : "fixed"}
          className={s.block} style={{ width: block.widthPx, minHeight: block.minHeight, color: block.color,
            "--block-ink": block.color, "--round": block.radius == null ? undefined : block.radius + "px" } as CSSProperties}>
          <BlockBoundary key={block.kind}>
            {issue && <div className={s.status} role={issue.retry ? "alert" : "status"}>
              {issue.message}
              {issue.retry && <button type="button" onClick={issue.retry}>重试此数据源</button>}
            </div>}
            {(!issue || editing) && (renderBlock ? renderBlock(block, name, body) : body)}
          </BlockBoundary>
        </div>;
      })}
      {extra}{!zone.items.length && !extra && renderEmpty?.(name, parent?.id)}
    </Tag>;
  }
  const dimensions = {
    "--brand": config.brand, "--rl-sider": config.siderWidth + "px",
  } as CSSProperties;
  const catalog = onAction ? undefined : action;
  return <div ref={root} className={[frame.container, s.site, className].filter(Boolean).join(" ")} style={dimensions}>
    <Background value={config.background} />
    {dialog && <Modal open title={dialog.title} onCancel={() => setDialog(undefined)} footer={null}>
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{dialog.message}</p>
    </Modal>}
    {/* 保留页面实例，关闭详情后继续使用原有的查询条件、页码和本地表格修改。 */}
    <div className={frame.grid + " " + s.layout} data-variant={variant} style={catalog ? { display: "none" } : undefined}>
      {regions.map(name => renderZone(name))}
    </div>
    {catalog && <Catalog action={catalog} items={regions.flatMap(name => [...landingBlocks(config[name]?.items ?? [])]).filter(item => item.kind === "cards")}
      act={controls.act} close={() => setAction(undefined)} />}
  </div>;
}
