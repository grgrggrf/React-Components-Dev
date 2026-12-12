import { useState } from "react";
import type { CarouselArrow, CarouselMark } from "../../uiComponents/MediaCarousel";
import type { MarkTarget, StudioOptions } from "./config";
import { Choice, Color, ImageField, Range, Toggle } from "./Fields";
import styles from "./studio.module.css";

export function NavigationSettings({ config, update }: {
  config: StudioOptions; update: (patch: Partial<StudioOptions>) => void;
}) {
  const [target, setTarget] = useState<MarkTarget>("previousButton");
  const mark = config[target];
  const arrow = target === "previousButton" || target === "nextButton";
  function edit(patch: Partial<CarouselArrow>) { update({ [target]: { ...mark, ...patch } }); }
  function preset(home: boolean) {
    update({ showArrows: true, arrowDirection: "horizontal", indicatorPosition: "bottom", indicatorDirection: "horizontal",
      arrowPosition: home ? "bottom-right" : "sides", indicatorAlign: home ? "left" : "center" });
  }
  return <>
    <div className={styles.buttons}><button type="button" onClick={() => preset(true)}>视频首页排布</button>
      <button type="button" onClick={() => preset(false)}>经典两侧</button></div>
    <Choice label="导航栏底色" value={config.railBackground} choices={[["auto","跟随当前图片"],["transparent","透明（去除底色）"],["custom","自定义颜色"]]}
      change={railBackground => update({ railBackground })} />
    {config.railBackground === "custom" && <Color label="导航栏颜色" value={config.railColor} change={railColor => update({ railColor })} />}
    <Toggle label="显示翻页按钮" value={config.showArrows} change={showArrows => update({ showArrows })} />
    <Choice label="编辑对象" value={target} change={setTarget} choices={[
      ["previousButton","上一条按钮"],["nextButton","下一条按钮"],["activeIndicator","当前指示点"],["inactiveIndicator","其他指示点"],
    ]} />
    {arrow && <>
      <Toggle label={target === "previousButton" ? "显示上一条按钮" : "显示下一条按钮"} value={mark.visible !== false} change={visible => edit({ visible })} />
      <Choice label="翻页按钮底色" value={mark.background ?? "default"}
        choices={[["default","默认半透明"],["transparent","透明（只保留图标）"],["custom","自定义颜色"]]} change={background => edit({ background })} />
      {mark.background === "custom" && <Color label="自定义按钮背景色" value={mark.backgroundColor ?? "#394958"} change={backgroundColor => edit({ backgroundColor })} />}
      <Range label="按钮尺寸" value={mark.buttonSize ?? 32} min={Math.max(24, (mark.size ?? 18) + 4)} max={80} unit="px" change={buttonSize => edit({ buttonSize })} />
    </>}
    <Choice<NonNullable<CarouselMark["icon"]>> label="图标" value={mark.icon ?? "circle"} choices={[
      ["chevron","折角"],["arrow","箭头"],["circle","圆点"],["pill","短条"],["tv","小电视"],["play","播放三角"],
      ["star","星形"],["heart","爱心"],["text","自定义字符"],["image","自定义图片"],
    ]} change={icon => edit({ icon })} />
    {mark.icon === "text" && <label className={styles.field}>图标字符<input maxLength={10} value={mark.text ?? "✦"} onChange={event => edit({ text: event.target.value })} /></label>}
    {mark.icon === "image" && <ImageField key={target} label="图标" value={mark.image ?? ""} change={image => edit({ image })} />}
    <Range label="图标大小" value={mark.size ?? 18} min={5} max={arrow ? Math.min(48, (mark.buttonSize ?? 32) - 4) : 48} unit="px" change={size => edit({ size })} />
    <Color label="图标颜色" value={mark.color ?? "#ffffff"} change={color => edit({ color })} />
    <Choice<number | "auto"> label="图标朝向" value={mark.rotation ?? "auto"} choices={[["auto","自动"],[0,"原始方向"],[90,"顺时针 90°"],[180,"旋转 180°"],[270,"逆时针 90°"]]}
      change={rotation => edit({ rotation })} />
    <details className={styles.group}><summary>指示点与按钮排布</summary><div>
      <Choice label="指示点位置" value={config.indicatorPosition} choices={[["bottom","画内底部"],["top","画内顶部"],["outside","画面下方"],["hidden","隐藏"]]}
        change={indicatorPosition => update({ indicatorPosition })} />
      <Choice label="指示点对齐" value={config.indicatorAlign} choices={[["left","靠左"],["center","居中"],["right","靠右"]]} change={indicatorAlign => update({ indicatorAlign })} />
      <Choice label="指示点排列" value={config.indicatorDirection} choices={[["horizontal","横向"],["vertical","纵向"]]} change={indicatorDirection => update({ indicatorDirection })} />
      <Choice label="翻页按钮位置" value={config.arrowPosition} choices={[["bottom-right","右下成组"],["bottom-left","左下成组"],["top-right","右上成组"],["top-left","左上成组"],["sides","画面两侧分放"]]}
        change={arrowPosition => update({ arrowPosition })} />
      <Choice label="翻页按钮排列" value={config.arrowDirection} choices={[["horizontal","横向 · 左右"],["vertical","纵向 · 上下"]]} change={arrowDirection => update({ arrowDirection })} />
    </div></details>
  </>;
}
