import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Segmented, message } from "antd";
import { MediaCarousel } from "../../uiComponents/MediaCarousel";
import type { CarouselItem, MediaCarouselHandle } from "../../uiComponents/MediaCarousel";
import { copyText } from "../../utils/copyText/copyText";
import { initialOptions, sampleItems, componentCode } from "./config";
import type { StudioOptions } from "./config";
import { Choice, Color, ImageField, Range, Toggle } from "./Fields";
import { NavigationSettings } from "./NavigationSettings";
import styles from "./studio.module.css";

type Panel = "外观" | "导航" | "播放" | "内容";

export default function CarouselShowcase() {
  const [panel, setPanel] = useState<Panel>("导航");
  const [config, setConfig] = usePresetState("config", initialOptions);
  const [items, setItems] = usePresetState("items", sampleItems);
  const [active, setActive] = usePresetState("active", 0);
  const onSlideChange = useCallback((index: number) => setActive(index), []);
  const [codeOpen, setCodeOpen] = useState(false);
  const [api, context] = message.useMessage();
  const control = useRef<MediaCarouselHandle>(null);
  const nextId = useRef(1);
  const pendingSlide = useRef<string | null>(null);
  const codeBox = useRef<HTMLDetailsElement>(null);
  const [empty, setEmpty] = usePresetState("empty", false);
  const shown = empty ? [] : items;
  const item = shown[active];
  useEffect(() => {
    if (!pendingSlide.current) return;
    const index = items.findIndex(entry => entry.id === pendingSlide.current);
    if (index >= 0) {
      pendingSlide.current = null;
      control.current?.goTo(index);
    }
  }, [items]);
  function addItem() {
    const id = "slide-" + nextId.current++;
    pendingSlide.current = id;
    setItems(previous => [...previous, { id, image: "", title: "新轮播项", fit: "cover" }]);
  }
  function removeItem() {
    setItems(previous => previous.filter(entry => entry.id !== item.id));
    setActive(Math.max(0, Math.min(active, items.length - 2)));
  }
  function update(patch: Partial<StudioOptions>) { setConfig(previous => ({ ...previous, ...patch })); }
  function editItem(patch: Partial<CarouselItem>) {
    setItems(previous => previous.map(entry => entry.id === item.id ? { ...entry, ...patch } : entry));
  }
  async function copy() {
    if (await copyText(componentCode(shown, config, empty ? 0 : active))) api.success("已复制当前配置的走马灯组件");
    else { if (codeBox.current) codeBox.current.open = true; api.warning("请从下方展开的代码中手动复制。"); }
  }
  return <main className={styles.studio}>
    {context}<header><h1><WorkbenchText>走马灯</WorkbenchText></h1></header>
    <div className={styles.workspace}>
      <section className={styles.card}><h2>精选内容</h2>
        <MediaCarousel ref={control} items={shown} {...config} label="精选内容" paused={panel === "内容"} onChange={onSlideChange} />
      </section>
      <aside className={styles.card} aria-label="走马灯参数"><h2><WorkbenchText>轮播设置</WorkbenchText></h2>
        <Toggle label="模拟暂无轮播内容" value={empty} change={setEmpty} />
        <Segmented<Panel> block aria-label="参数分类" options={["外观", "导航", "播放", "内容"]} value={panel} onChange={setPanel} />
        {panel === "导航" && <NavigationSettings config={config} update={update} />}
        {panel === "外观" && <>
          <Choice label="画面布局" value={config.layout} choices={[["poster","海报叠字"],["split","图文分栏"],["image","纯图片"]]} change={layout => update({ layout })} />
          <Choice label="画面比例" value={config.aspectRatio} choices={[[2.15,"宽幅"],[16/9,"16 ∶ 9"],[4/3,"4 ∶ 3"],[1,"正方形"]]} change={aspectRatio => update({ aspectRatio })} />
          <Range label="画面圆角" value={config.radius} min={0} max={32} unit="px" change={radius => update({ radius })} />
          <Toggle label="显示缩略图" value={config.showThumbnails} change={showThumbnails => update({ showThumbnails })} />
          {config.showThumbnails && <Color label="缩略图选中色" value={config.accentColor} change={accentColor => update({ accentColor })} />}
        </>}
        {panel === "播放" && <>
          <Choice label="切换效果" value={config.effect} choices={[["slide","水平滑动"],["fade","淡入淡出"],["none","无动画"]]} change={effect => update({ effect })} />
          {config.effect !== "none" && <Range label="过渡时长" value={config.transitionMs} min={100} max={800} step={50} unit="ms" change={transitionMs => update({ transitionMs })} />}
          <Toggle label="打开页面时自动播放" value={config.autoPlay} change={autoPlay => update({ autoPlay })} />
          <Range label="播放间隔" value={config.intervalMs / 1000} min={2} max={10} unit="秒" change={seconds => update({ intervalMs: seconds * 1000 })} />
          <Toggle label="显示播放 / 暂停按钮" value={config.showPlaybackControl} change={showPlaybackControl => update({ showPlaybackControl })} />
          <Toggle label="首尾循环" value={config.loop} change={loop => update({ loop })} />
          <Toggle label="悬停画面时暂停" value={config.pauseOnHover} change={pauseOnHover => update({ pauseOnHover })} />
          <Toggle label="鼠标拖动 / 触屏滑动翻页" value={config.draggable} change={draggable => update({ draggable })} />
        </>}
        {panel === "内容" && !empty && <>
          <div className={styles.buttons}><button type="button" onClick={addItem}>添加轮播项</button>
            {item && <button type="button" onClick={removeItem}>移除当前项</button>}</div>
          {item && <>
          <small>编辑内容期间暂停自动翻页。</small>
          <Choice label="编辑轮播项" value={active} choices={items.map((entry, i) => [i, entry.title || "未命名"] as const)} change={i => control.current?.goTo(i)} />
          {([["category","分类"],["title","标题"],["description","副标题"],["alt","图片替代文字"],["href","点击跳转地址"]] as const).map(([field,label]) =>
            <label className={styles.field} key={field}>{label}<input value={item[field] ?? ""} onChange={event => editItem({ [field]: event.target.value })} /></label>)}
          <ImageField key={item.id} label="轮播图片" value={item.image} change={image => editItem({ image })} />
          <Choice label="图片填充" value={item.fit ?? "cover"} choices={[["cover","铺满裁切"],["contain","完整显示"]]} change={fit => editItem({ fit })} />
          <Color label="图片衬底色" value={item.backgroundColor ?? "#294951"} change={backgroundColor => editItem({ backgroundColor })} />
          </>}
        </>}
      </aside>
    </div>
    <section className={styles.card}><div className={styles.inline}><h2>当前配置的 React 用法</h2>
      <PresetButton code={() => componentCode(shown, config, empty ? 0 : active)}
        params={{ config, items, active, empty }}>
        <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
      </PresetButton></div>
      <details ref={codeBox} onToggle={event => setCodeOpen(event.currentTarget.open)}><summary>查看组件代码</summary>
        {codeOpen && <pre><code>{componentCode(shown, config, empty ? 0 : active)}</code></pre>}
      </details>
    </section>
  </main>;
}
