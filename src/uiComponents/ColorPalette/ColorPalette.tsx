import { useCallback, useState, type CSSProperties } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { openColorFamilies } from "./openColor";
import { formatPaletteColor, locateColor, normalizeColor, paletteFormats, paletteGroupCss, parsePaletteHex, swatchInk } from "./colors";
import type { PaletteFamily } from "./colors";
import type { ColorPaletteProps, PaletteColor, PaletteFormat } from "./types";
import { usePaletteCopy } from "./CopyFeedback";
import { CustomChip, Families, Matrix, Samples } from "./Swatches";
import { Picker } from "./Picker";
import styles from "./ColorPalette.module.css";

const defaults = { overview: "#228BE6", detail: "#7950F2", picker: "#E64980" };

function pixels(value: number | undefined, base: number, max: number, min = 0) {
  return (typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : base) + "px";
}

export function ColorPalette(props: ColorPaletteProps) {
  const { view = "overview", theme = "auto", showHex = true } = props;
  const [local, setLocal] = useState(() => normalizeColor(props.defaultValue, defaults[view]));
  const [lastApplied, setApplied] = useState(() => normalizeColor(props.value ?? local));
  const [localFormat, setLocalFormat] = useState<PaletteFormat>(props.defaultFormat ?? "HEX");
  const [localAuto, setLocalAuto] = useState(props.defaultCopyOnSelect ?? true);
  const [recent, setRecent] = useState<string[]>([]);
  const { copy, feedback } = usePaletteCopy(props.onCopy);
  const allowAlpha = view === "picker" && props.allowAlpha !== false;
  const format = props.format ?? localFormat;
  const auto = props.copyOnSelect ?? localAuto;
  const color = normalizeColor(props.value ?? local, defaults[view]);
  const applied = normalizeColor(props.appliedValue ?? lastApplied);
  if (!allowAlpha) { color.opacity = 100; applied.opacity = 100; }
  const { hex } = color;
  const location = locateColor(hex);
  const family = location?.family ?? locateColor(recent.find(locateColor) ?? defaults[view])?.family ?? openColorFamilies[6];
  const selected = location ? family.label + " · " + family.name + " " + location.tone : "自定义颜色";
  const accent = parsePaletteHex(props.accent ?? "") ?? "#1768DE";
  const style = {
    colorScheme: theme === "auto" ? "inherit" : theme,
    "--cp-radius": pixels(props.radius, 7, 20),
    "--cp-height": pixels(props.swatchHeight, view === "picker" ? 44 : 36, 64, 30),
    "--cp-brand": accent,
    "--cp-on-brand": swatchInk(accent),
  } as CSSProperties;

  const remember = useCallback((next: string) => {
    setRecent(previous => previous[0] === next ? previous : [next, ...previous.filter(x => x !== next)].slice(0, 5));
  }, []);
  // 保持色块回调稳定，切换选中颜色时只更新前后两个色系。
  const controlled = props.value !== undefined;
  const { onChange } = props;
  const change = useCallback((next: PaletteColor) => {
    if (!controlled) setLocal(next);
    remember(next.hex);
    onChange?.(next);
  }, [controlled, onChange, remember]);
  function setFormat(next: PaletteFormat) {
    if (props.format === undefined) setLocalFormat(next);
    props.onFormatChange?.(next);
  }
  const select = useCallback((next: string) => {
    change({ hex: next, opacity: 100 });
  }, [change]);
  const choose = useCallback((next: string) => {
    select(next);
    // 复制本次点击的颜色。受控值可能要等到父级下一次渲染才变化。
    if (view === "overview" && auto) void copy(formatPaletteColor(next, format));
  }, [select, view, auto, copy, format]);
  function changeFamily(next: PaletteFamily) {
    select(next.colors[location?.tone ?? 6]);
  }
  function copyColor(as: PaletteFormat) {
    remember(hex);
    void copy(formatPaletteColor(color, as));
  }

  const compact = <div className={styles.compact}>
    <Families family={family} change={changeFamily} />
    {view === "overview" && <><h3>{family.label} · {family.name}</h3>
      <Samples family={family} hex={hex} choose={choose} /></>}
  </div>;
  const history = <footer className={styles.between}>
    <div className={styles.recent}>
      <small>最近选取</small>
      {(recent.length ? recent : [hex]).map(item => (
        <button type="button" key={item} onClick={() => choose(item)} title={item}
          aria-label={"选取 " + item} style={{ backgroundColor: item }} />
      ))}
    </div>
    <small lang="en">Open Color · v1.9.1</small>
  </footer>;

  return <section className={styles.palette} data-view={view} style={style} aria-label="颜色选取与复制">
    {view === "overview" && <div className={styles.overview}>
      <div className={styles.between}>
        <div className={styles.readout}>
          <CustomChip hex={hex} choose={select} />
          <div><small>{selected}</small>
            <output className={styles.code} data-format={format}>{formatPaletteColor(color, format)}</output>
          </div>
        </div>
        <div className={styles.bar}>
          <div role="group" aria-label="复制格式" className={styles.formats}>
            {paletteFormats.map(item => <button type="button" key={item} aria-pressed={item === format}
              onClick={() => setFormat(item)}>{item}</button>)}
          </div>
          <button type="button" className={styles.primary} onClick={() => copyColor(format)}>
            <IconGlyph name="copy" size={16} />复制色值
          </button>
        </div>
      </div>
      <div className={styles.between}>
        <small>13 个色系 · 130 色</small>
        <label className={styles.auto}><input type="checkbox" checked={auto} onChange={e => {
          if (props.copyOnSelect === undefined) setLocalAuto(e.target.checked);
          props.onCopyOnSelectChange?.(e.target.checked);
        }} />点击色块直接复制</label>
      </div>
      <div data-hex={showHex}><Matrix family={family} hex={hex} choose={choose} /></div>
      {compact}
      {history}
    </div>}
    {view === "detail" && <div className={styles.inspector}>
      <Families sidebar family={family} change={changeFamily} />
      <div className={styles.column}>
        <div className={styles.between}>
          <h3>{family.label} · {family.name}</h3>
          <button type="button" className={styles.button} onClick={() => void copy(paletteGroupCss(family.name))}>
            <IconGlyph name="copy" size={16} />复制整组 CSS
          </button>
        </div>
        {compact}
        <Samples family={family} hex={hex} choose={select} />
        <div className={styles.detail}>
          <div className={styles.preview} style={{ background: hex, color: swatchInk(hex) }}>
            <div className={styles.between}><span>Aa</span><CustomChip hex={hex} choose={select} /></div>
            <div>{selected}<strong className={styles.code}>{hex}</strong></div>
          </div>
          <div className={styles.outputs}>
            <h3>复制颜色</h3>
            {paletteFormats.map(item => <button type="button" key={item} className={styles.button}
              aria-label={"复制 " + item + " " + formatPaletteColor(color, item)}
              onClick={() => { setFormat(item); copyColor(item); }}>
              <small>{item}</small><span>{formatPaletteColor(color, item)}</span><IconGlyph name="copy" size={16} />
            </button>)}
          </div>
        </div>
        {history}
      </div>
    </div>}
    {view === "picker" && <Picker color={color} family={family} applied={applied} format={format}
      setFormat={setFormat} change={change} allowAlpha={allowAlpha} renderPreview={props.renderPreview} copy={copy}
      apply={next => { if (props.appliedValue === undefined) setApplied(next); props.onApply?.(next); }} />}
    {feedback}
  </section>;
}
