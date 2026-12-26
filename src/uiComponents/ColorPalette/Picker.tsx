import { useState } from "react";
import { Slider } from "antd";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { formatPaletteColor, locateColor, paletteFormats, parsePaletteHex, type PaletteFamily } from "./colors";
import { CustomChip, Families, Samples } from "./Swatches";
import type { ColorPaletteProps, PaletteColor, PaletteFormat } from "./types";
import styles from "./ColorPalette.module.css";

interface PickerProps extends Pick<ColorPaletteProps, "renderPreview" | "allowAlpha"> {
  color: PaletteColor;
  family: PaletteFamily;
  applied: PaletteColor;
  format: PaletteFormat;
  setFormat: (format: PaletteFormat) => void;
  change: (color: PaletteColor) => void;
  apply: (color: PaletteColor) => void;
  copy: (text: string) => void;
}

export function Picker({ color, family, applied, format, setFormat, change, apply, copy, renderPreview, allowAlpha }: PickerProps) {
  const [input, setInput] = useState<string>();
  const [previewHex, setPreviewHex] = useState<string>();
  const [opacity, setOpacity] = useState<number>();
  const parsed = input === undefined ? color.hex : parsePaletteHex(input);
  const invalid = !parsed;
  const draft = { hex: previewHex ?? parsed ?? color.hex, opacity: opacity ?? color.opacity };
  const location = locateColor(draft.hex);
  const visibleFamily = location?.family ?? family;
  const code = formatPaletteColor(draft, format);

  function select(hex: string) {
    setInput(undefined);
    setPreviewHex(undefined);
    change({ hex, opacity: color.opacity });
  }
  function finishInput() {
    if (input !== undefined && parsed) select(parsed);
  }

  return <div className={styles.picker}>
    <div className={styles.demo}>
      {renderPreview ? renderPreview(draft) : <>
        <span style={{ opacity: draft.opacity / 100 }}><IconGlyph name="heart-filled" color={draft.hex} size={64} /></span>
        <small>爱心 · 64 px</small>
      </>}
    </div>
    <div className={styles.sheet}>
      <div className={styles.between}>
        <h3>选取颜色</h3>
        <small>{location ? location.family.label + " · " + location.family.name + " " + location.tone : "自定义颜色"}</small>
      </div>
      <div className={styles.edit}>
        <CustomChip hex={draft.hex} choose={select} preview={setPreviewHex} />
        <input type="text" value={input ?? color.hex} autoComplete="off" spellCheck={false}
          aria-label="自定义 HEX 色值" aria-invalid={invalid} onChange={e => setInput(e.target.value)}
          onBlur={finishInput} onKeyDown={e => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter") { e.preventDefault(); if (parsed) e.currentTarget.blur(); }
            if (e.key === "Escape" && input !== undefined) { e.stopPropagation(); setInput(undefined); }
          }} />
        <select aria-label="复制格式" value={format} onChange={e => {
          const next = paletteFormats.find(item => item === e.target.value);
          if (next) setFormat(next);
        }}>
          {paletteFormats.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>
      {invalid && <div className={styles.error} role="alert">请输入 3 位或 6 位十六进制色值</div>}
      <Families family={visibleFamily} change={next => select(next.colors[location?.tone ?? 6])} />
      <Samples mini family={visibleFamily} hex={draft.hex} choose={select} />
      {allowAlpha && <div className={styles.slider}>
        <span>不透明度</span>
        <Slider min={0} max={100} value={draft.opacity} aria-label="不透明度" onChange={setOpacity}
          onChangeComplete={value => { setOpacity(undefined); change({ hex: color.hex, opacity: value }); }} />
        <output>{draft.opacity}%</output>
      </div>}
      <div className={styles.code} aria-live="polite">{invalid ? "—" : code}</div>
      <div className={styles.actions}>
        <button type="button" className={styles.button} disabled={invalid} onClick={() => copy(code)}>
          <IconGlyph name="copy" size={16} />复制色值
        </button>
        <button type="button" className={styles.primary} disabled={invalid} onClick={() => apply(draft)}>应用颜色</button>
      </div>
      <div className={styles.between}>
        <small>当前应用</small>
        <button type="button" className={styles.restore} aria-label="重新选取已应用的颜色"
          onClick={() => { setInput(undefined); setPreviewHex(undefined); setOpacity(undefined); change(applied); }}>
          <span className={styles.dot} style={{ background: applied.hex, opacity: applied.opacity / 100 }} />
          <span role="status">{applied.hex}{allowAlpha && " · " + applied.opacity + "%"}</span>
        </button>
      </div>
    </div>
  </div>;
}
