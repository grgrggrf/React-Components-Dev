import { memo, useState } from "react";
import { ColorPicker } from "antd";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { swatchInk, type PaletteFamily } from "./colors";
import { openColorFamilies } from "./openColor";
import styles from "./ColorPalette.module.css";

export function CustomChip({ hex, choose, preview }: {
  hex: string;
  choose: (hex: string) => void;
  preview?: (hex?: string) => void;
}) {
  const [draft, setDraft] = useState<string>();
  const fill = draft ?? hex;
  function paint(value?: string) {
    setDraft(value);
    preview?.(value);
  }
  return <ColorPicker value={fill} format="hex" disabledAlpha onOpenChange={open => { if (!open) paint(); }}
    onChange={color => paint(color.toHexString().toUpperCase())}
    onChangeComplete={color => { paint(); choose(color.toHexString().toUpperCase()); }}>
    <button type="button" aria-label="自定义取色" title="自定义取色" className={styles.chip}
      style={{ background: fill, color: swatchInk(fill) }}>
      <IconGlyph name="paintbrush" size={20} />
    </button>
  </ColorPicker>;
}

export function Families({ family, change, sidebar = false }: {
  family: PaletteFamily;
  change: (family: PaletteFamily) => void;
  sidebar?: boolean;
}) {
  return <div className={sidebar ? styles.sidebar : styles.dots} role="group" aria-label="选择色系">
    {sidebar && <small>全部色系</small>}
    {openColorFamilies.map(item => (
      <button type="button" key={item.name} aria-pressed={family === item} title={item.label + " · " + item.name}
        aria-label={item.label + " " + item.name} onClick={() => change(item)}>
        <span className={styles.dot} style={{ background: item.colors[6], color: swatchInk(item.colors[6]) }} />
        {sidebar && <>{item.label}<small>{item.name}</small></>}
      </button>
    ))}
  </div>;
}

type SwatchesProps = { family: PaletteFamily; hex: string; choose: (hex: string) => void };
export function Samples({ family, hex, choose, mini = false }: SwatchesProps & { mini?: boolean }) {
  return <div className={mini ? styles.mini : styles.samples} role="group" aria-label={family.label + "色阶"}>
    {family.colors.map((color, tone) => (
      <button type="button" key={tone} aria-pressed={color === hex} aria-label={family.label + " " + tone + " " + color}
        onClick={() => choose(color)}>
        <span className={styles.paint} style={{ backgroundColor: color, color: swatchInk(color) }}>
          {color === hex ? <IconGlyph name="check" size={20} /> : mini ? tone : null}
        </span>
        {!mini && <><b>{family.name} {tone}</b><small>{color}</small></>}
      </button>
    ))}
  </div>;
}

const HueRow = memo(function HueRow({ family, hex, choose }: SwatchesProps) {
  return <div className={styles.row}>
    <span data-active={!!hex}><b>{family.label}</b><small>{family.name}</small></span>
    {family.colors.map((color, tone) =>
      <button key={tone} type="button" aria-pressed={hex === color} aria-label={family.label + " " + tone + " " + color}
        title={family.name + " " + tone + " · " + color}
        style={{ backgroundColor: color, color: swatchInk(color) }} onClick={() => choose(color)}>
        {hex === color ? <IconGlyph name="check" size={19} /> : <span>{color}</span>}
      </button>)}
  </div>;
});

export function Matrix({ family, hex, choose }: SwatchesProps) {
  return <div className={styles.matrix} role="group" aria-label="全部颜色">
    <div className={styles.row} aria-hidden="true">
      <small>色系 / 色阶</small>
      {family.colors.map((_, i) => <small key={i}>{i}</small>)}
    </div>
    {openColorFamilies.map(item =>
      <HueRow key={item.name} family={item} hex={item === family ? hex : ""} choose={choose} />)}
  </div>;
}
