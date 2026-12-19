import { useMemo, useRef, useState } from "react";
import { Button, ColorPicker, Input, InputNumber, Select, Slider, Tooltip } from "antd";
import {
  AlignCenterOutlined, AlignLeftOutlined, AlignRightOutlined, ArrowLeftOutlined, ArrowRightOutlined,
  ColumnWidthOutlined, CopyOutlined, DeleteOutlined, RollbackOutlined, SlidersOutlined,
} from "@ant-design/icons";
import { landscapes, type LandingBackground, type LandingBlock, type LandingRegion, type LandingZone } from "../../uiComponents/ResponsiveLayout";
import { throttle } from "../../utils/throttle/throttle";
import { fields, labels, newId, regions, scenes, type Area } from "./studioModel";
import { BusinessSettings } from "./BusinessSettings";
import { AppSettings } from "./AppSettings";
import { BindingSettings } from "./DataSources";
import type { Studio } from "./useStudio";
import s from "./studio.module.css";

type Update<T> = (value: T, group?: string) => void;

/** 控件即时跟手，整页最多每 60 ms 更新一次，松手提交最终值。每次拖动只占一条撤销记录。 */
function useLiveControl<T extends number | string>(value: T, change: Update<T>) {
  const [local, setLocal] = useState<T>();
  const gesture = useRef("");
  const preview = useMemo(() => throttle((apply: () => void) => apply(), 60, { edges: ["leading"] }), []);
  function input(next: T) {
    setLocal(next);
    if (!gesture.current) gesture.current = "drag/" + newId();
    preview(() => change(next, gesture.current));
  }
  function finish(next: T) {
    preview.cancel();
    if (gesture.current || value !== next) change(next, gesture.current);
    gesture.current = "";
    setLocal(undefined);
  }
  function finishPending() {
    if (gesture.current && local !== undefined) finish(local);
  }
  return { current: local ?? value, input, finish, finishPending };
}
function Range({ label, value, min, max, change, unit = "px", step = 1 }: {
  label: string; value: number; min: number; max: number; change: Update<number>; unit?: string; step?: number;
}) {
  const { current, input, finish } = useLiveControl(value, change);
  return <div><div className="flex justify-between gap-1">{label}<output>{current} {unit}</output></div>
    <Slider range={false} ariaLabelForHandle={label} min={min} max={max} step={step} value={current}
      onChange={input} onChangeComplete={finish} /></div>;
}
function Tint({ label, value, change, reset }: {
  label: string; value: string; change: Update<string>; reset?: () => void;
}) {
  const { current, input, finish, finishPending } = useLiveControl(value, change);
  return <div className="grid gap-1"><div className="flex items-center justify-between">{label}
    {reset && <button type="button" className="text-app-primary" onClick={reset}>默认</button>}</div>
    <ColorPicker value={current} disabledAlpha showText format="hex"
      onChange={color => input(color.toHexString())}
      onChangeComplete={color => finish(color.toHexString())}
      onOpenChange={open => { if (!open) finishPending(); }} />
  </div>;
}
function Images({ value, change }: { value: string; change: (key: string) => void }) {
  return <div className="grid grid-cols-2 gap-2">{(Object.keys(landscapes) as (keyof typeof landscapes)[]).map(key =>
    <button className={s.picture} type="button" key={key} aria-label={scenes[key]} aria-pressed={value === key} onClick={() => change(key)}>
      <img src={landscapes[key]} alt={scenes[key]} draggable={false} />
    </button>)}</div>;
}
function BackgroundSettings({ area, bg, change }: {
  area: Area | "container"; bg: LandingBackground; change: Update<LandingBackground>;
}) {
  const options = { none: "默认", solid: "纯色", gradient: "渐变", image: "图片" } as const;
  return <section>
    <strong>{area === "container" ? "容器" : regions[area]}背景</strong>
    <div className={s.choices}>{(Object.keys(options) as (keyof typeof options)[]).map(mode =>
      <button type="button" key={mode} aria-pressed={bg.mode === mode}
        onClick={() => change({ ...bg, mode, opacity: mode === "image" && bg.opacity === 100 ? 26 : bg.opacity })}>
        {options[mode]}
      </button>)}</div>
    {bg.mode === "none" ? <span className="text-app-secondary">{area === "page" ? "跟随系统外观" : "沿用整页背景"}</span> :
      bg.mode === "image" ? <Images value={bg.image} change={image => change({ ...bg, image })} /> :
        <Tint label={bg.mode === "solid" ? "背景色" : "起始颜色"} value={bg.color} change={(color, group) => change({ ...bg, color }, group)} />}
    {bg.mode === "gradient" && <Tint label="结束颜色" value={bg.end} change={(end, group) => change({ ...bg, end }, group)} />}
    {bg.mode !== "none" && <Range label="不透明度" min={0} max={100} value={bg.opacity} unit="%" change={(opacity, group) => change({ ...bg, opacity }, group)} />}
  </section>;
}
function BlockSettings({ studio, area, item }: { studio: Studio; area: LandingRegion; item: LandingBlock }) {
  const { config, tree, patchItem, slide, choose, place, field, editText } = studio;
  const { parent, index } = studio.layer!;
  const { id, kind, images } = item;
  const from = { from: area, id };
  const destinations = [...tree.zones.values()].filter(target => tree.accepts(from, target));
  const base = kind === "hero" ? slide * 4 : 0;
  const n = kind === "hero" ? base + (field % 4) : field;
  const img = kind === "hero" ? slide : kind === "cards" ? Math.max(0, Math.floor((n - 2) / 2)) : 0;
  const names = kind === "menu" ? item.texts.map((_, index) => "菜单项 " + (index + 1)) : fields[kind] ?? ["文字"];
  const business = ["menu", "metric", "chart", "progress", "table"].includes(kind);
  const width = { auto: "内容宽度", grow: "填满余下空间", third: "1/3 行", half: "1/2 行", full: "整行" };
  return <>
    <section>
      <strong className="flex items-center justify-between">{labels[kind]}<small>{parent.label} · {index + 1}</small></strong>
      <div className={s.choices}>
        <button type="button" aria-label="前移" disabled={index === 0} onClick={() => place(from, parent.key, index - 1)}><ArrowLeftOutlined /></button>
        <button type="button" aria-label="后移" disabled={index === parent.zone.items.length - 1} onClick={() => place(from, parent.key, index + 2)}><ArrowRightOutlined /></button>
        <button type="button" aria-label="复制一份" onClick={studio.duplicate}><CopyOutlined /></button>
        <button type="button" aria-label="删除组件" onClick={studio.remove}><DeleteOutlined style={{ color: "#db6057" }} /></button>
      </div>
      <label>移动到<Select aria-label="移动到" value={parent.key} options={destinations.map(z => ({ label: z.label, value: z.key }))}
        onChange={to => place(from, to)} /></label>
      <label>宽度预设<Select<LandingBlock["width"]> aria-label="组件宽度" value={item.widthPx == null ? item.width : undefined}
        placeholder="自定义宽度" options={Object.entries(width).map(([value, label]) => ({ value, label }))}
        onChange={width => patchItem({ width, widthPx: undefined })} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label>宽度 (px)<InputNumber<number> aria-label="宽度像素" min={24} max={4096} precision={0} controls={false}
          placeholder="自动" value={item.widthPx ?? null} onChange={v => patchItem({ widthPx: v ?? undefined }, id + "-width")} /></label>
        <label>最小高度 (px)<InputNumber<number> aria-label="最小高度像素" min={0} max={4096} precision={0} controls={false}
          placeholder="自动" value={(kind === "hero" ? item.height : item.minHeight) ?? null}
          onChange={v => patchItem(kind === "hero" ? { height: v ?? 238 } : { minHeight: v ?? undefined }, id + "-height")} /></label>
      </div>
      <button type="button" className="text-app-primary" onClick={() => patchItem({
        widthPx: undefined, minHeight: undefined, ...(kind === "hero" && { height: 238 }),
      })}>恢复自适应尺寸</button>
    </section>
    {item.container && <ZoneSettings studio={studio} zone={item.container} area={area} />}
    <AppSettings studio={studio} item={item} />
    {!!item.texts.length && <section>
      {kind === "hero" && <div className={s.choices}>{images?.map((_, i) =>
        <button key={i} type="button" aria-pressed={i === slide} onClick={() => studio.changeSlide(id, i)}>第 {i + 1} 张</button>)}</div>}
      {names.length > 1 ? <label>编辑文案<Select aria-label="编辑文案" value={n}
        options={names.map((label, i) => ({ label, value: base + i }))} onChange={field => choose({ area, id, field })} /></label> :
        <strong>{names[0]}</strong>}
      <Input.TextArea aria-label="编辑文字" rows={kind === "code" && n === 1 ? 8 : 2}
        maxLength={kind === "code" || kind === "text" ? 12000 : 120} value={item.texts[n]}
        onChange={e => editText({ area, id, field: n }, e.target.value, true)} />
      {kind === "reader" && <Range label="正文字号" min={12} max={32} value={item.size ?? 17}
        change={(size, group) => patchItem({ size }, group)} />}
      {(kind === "heading" || kind === "text") && <Range label="文字大小" min={11} max={44}
        value={item.size ?? (area === "footer" ? 12 : 14)} change={(size, group) => patchItem({ size }, group)} />}
      {kind === "avatar" && <Range label="头像大小" min={24} max={72} value={item.size ?? 32} change={(size, group) => patchItem({ size }, group)} />}
      {kind === "rating" && <Range label="评分" min={0} max={5} step={0.5} value={item.score ?? 5} unit="分"
        change={(score, group) => patchItem({ score, texts: item.texts[0] === item.score + " 分" ? [score + " 分"] : item.texts }, group)} />}
      {kind === "metric" && <Range label="数值字号" min={14} max={48} value={item.size ?? 26}
        change={(size, group) => patchItem({ size }, group)} />}
      {kind !== "table" && <Tint label={kind === "search" ? "占位文字颜色" : "文字颜色"}
        value={item.color ?? (["hero", "button", "avatar"].includes(kind) ? "#ffffff" : "#1b2d3c")}
        change={(color, group) => patchItem({ color }, group)} reset={item.color ? () => patchItem({ color: undefined }) : undefined} />}
      {(business || kind === "button" || kind === "avatar") && <Tint label={business ? "强调色" : "底色"} value={item.fill ?? config.brand} change={(fill, group) => patchItem({ fill }, group)}
        reset={item.fill ? () => patchItem({ fill: undefined }) : undefined} />}
    </section>}
    {business && <BusinessSettings studio={studio} item={item} />}
    <BindingSettings studio={studio} item={item} />
    {(images || item.radius != null) && <section>
      {images && kind !== "product" && <><strong>{kind === "cards" ? "配图 " + (img + 1) : "画面"}</strong>
        <Images value={images[img]} change={key => patchItem({ images: images.toSpliced(img, 1, key) })} /></>}
      {item.height != null && <Range label="展示高度" min={kind === "chat" ? 360 : Math.min(174, item.height)} max={kind === "chat" ? 900 : Math.max(440, item.height)}
        value={item.height} change={(height, group) => patchItem({ height }, group)} />}
      {item.radius != null && <Range label="圆角" min={0} max={40} value={item.radius} change={(radius, group) => patchItem({ radius }, group)} />}
    </section>}
    <Button type="link" icon={<RollbackOutlined />} onClick={() => choose({ area, id: parent.path.at(-1) })}>
      返回{parent.path.length ? "上级容器" : regions[area]}设置
    </Button>
  </>;
}
const alignments = [
  ["start", "左对齐", AlignLeftOutlined], ["center", "居中", AlignCenterOutlined],
  ["end", "右对齐", AlignRightOutlined], ["space-between", "两端对齐", ColumnWidthOutlined],
] as const;

function ZoneSettings({ studio, zone, area }: { studio: Studio; zone: LandingZone; area: LandingRegion }) {
  const { config, choose, patchZone } = studio;
  return <>
    {area === "sider" && !studio.block && <section><Range label="侧栏宽度" min={112} max={220} value={config.siderWidth}
      change={(siderWidth, group) => studio.patchPage({ siderWidth }, group)} /><span className="text-app-secondary">窄屏预览时折叠为菜单</span></section>}
    <BackgroundSettings area={studio.block ? "container" : area} bg={zone.background} change={(background, group) => patchZone({ background }, group)} />
    <section>
      <strong>区域排版</strong>
      <div className={s.choices}>{(["row", "stack", "grid"] as const).map((flow, i) =>
        <button type="button" key={flow} aria-pressed={zone.flow === flow}
          onClick={() => patchZone({ flow, align: flow !== "row" && zone.align === "space-between" ? "start" : zone.align })}>
          {["横排", "纵排", "网格"][i]}
        </button>)}</div>
      {zone.flow === "grid" && <Range label="每行列数" min={1} max={4} unit="列" value={zone.columns} change={(columns, group) => patchZone({ columns }, group)} />}
      <span>对齐方式</span>
      <div className={s.choices}>{alignments.map(([align, label, Icon]) => (align !== "space-between" || zone.flow === "row") &&
        <Tooltip key={align} title={label}><button type="button" aria-label={label} aria-pressed={zone.align === align}
          onClick={() => patchZone({ align })}><Icon /></button></Tooltip>)}</div>
      <Range label="内边距" min={0} max={44} value={zone.padding} change={(padding, group) => patchZone({ padding }, group)} />
      <Range label="组件间距" min={0} max={40} value={zone.gap} change={(gap, group) => patchZone({ gap }, group)} />
      <Tint label="区域文字" value={zone.color ?? "#1b2d3c"} change={(color, group) => patchZone({ color }, group)}
        reset={zone.color ? () => patchZone({ color: undefined }) : undefined} />
    </section>
    <section><strong>区域内组件</strong>
      <div className={s.choices}>{zone.items.length ? zone.items.map(b => <button type="button" key={b.id} onClick={() => choose({ area, id: b.id })}>{labels[b.kind]}</button>) : "暂无组件"}</div>
    </section>
  </>;
}

export function Inspector({ studio }: { studio: Studio }) {
  const { area, block, layer, zone, config, visible, choose, patchPage } = studio;
  return <aside className={s.inspector} aria-label="属性设置">
    <h3><SlidersOutlined />{block ? "组件属性" : "布局设置"}</h3>
    <div className={s.regionTabs}>{(["page", ...visible] as Area[]).map(k =>
      <button key={k} type="button" data-destination={k === "page" ? undefined : k} aria-pressed={area === k} onClick={() => choose({ area: k })}>
        {regions[k]}
      </button>)}</div>
    {area === "page" ? <>
      <BackgroundSettings area={area} bg={config.background} change={(background, group) => patchPage({ background }, group)} />
      <section><Tint label="品牌色" value={config.brand} change={(brand, group) => patchPage({ brand }, group)} />
        <strong>区域</strong><div className={s.choices}>{visible.map(k =>
          <button type="button" key={k} onClick={() => choose({ area: k })}>{regions[k]}</button>)}</div></section>
    </> : layer && (layer.hidden || layer.locked) ? <section>
      <strong>{labels[layer.item.kind]}{layer.hidden ? "已隐藏" : "已锁定"}</strong>
      {layer.parent.locked || layer.parent.hidden ?
        <Button onClick={() => choose({ area, id: layer.parent.key })}>查看上级容器</Button> :
        <Button onClick={() => studio.toggleLayer(layer.item.id, layer.locked ? "locked" : "hidden")}>
          {layer.locked ? "解锁" : "显示"}{labels[layer.item.kind]}
        </Button>}
    </section> : block ? <BlockSettings studio={studio} item={block} area={area} key={block.id} /> :
      zone && <ZoneSettings studio={studio} area={area} zone={zone} key={area} />}
  </aside>;
}
