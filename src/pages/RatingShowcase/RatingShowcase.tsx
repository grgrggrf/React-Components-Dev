import { useId, useRef, useState } from "react";
import { Button, ColorPicker, Input, InputNumber, Segmented, Switch, message } from "antd";
import { Rating } from "../../uiComponents/Rating";
import type { RatingProps, RatingShape } from "../../uiComponents/Rating";
import { copyText } from "../../utils/copyText/copyText";
import styles from "./RatingShowcase.module.css";

const shapes: { shape: RatingShape; title: string }[] = [
  { shape: "star", title: "星形" }, { shape: "heart", title: "爱心" }, { shape: "face", title: "表情" },
  { shape: "diamond", title: "菱形" }, { shape: "segment", title: "分段刻度" }, { shape: "number", title: "数字按钮" },
];
const initialColors = { activeColor: "#7654D6", inactiveColor: "#DFDCE8", hoverColor: "#9677F0" };
type ColorKey = keyof typeof initialColors;
const colorFields: { key: ColorKey; label: string }[] = [
  { key: "activeColor", label: "选中" }, { key: "inactiveColor", label: "未选中" }, { key: "hoverColor", label: "悬停" },
];
const presets = [{ label: "预设颜色", colors: ["#7654D6", "#DFDCE8", "#9677F0", "#4179CE", "#13866C", "#DA657D", "#DC951D", "#788393"] }];

function ColorField({ label, value, onChange, onFocus }: { label: string; value: string; onChange: (color: string) => void; onFocus: () => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string>();
  const invalid = draft !== undefined && !/^#[\da-f]{6}$/i.test(draft);
  function apply(hex: string) {
    setDraft(undefined);
    onChange(hex.toUpperCase());
  }
  return <div className={styles.colorField} onFocus={onFocus}>
    <ColorPicker value={value} format="hex" disabledAlpha presets={presets} onChange={color => apply(color.toHexString())}>
      <button type="button" aria-label={label + "取色器"} className={styles.swatch} style={{ backgroundColor: value }} />
    </ColorPicker>
    <label htmlFor={id}>{label}</label>
    <Input id={id} value={draft ?? value} maxLength={7} status={invalid ? "error" : undefined} aria-invalid={invalid}
      onChange={event => { const hex = event.target.value; if (/^#[\da-f]{6}$/i.test(hex)) apply(hex); else setDraft(hex); }}
      onKeyDown={event => { if (event.key === "Escape") setDraft(undefined); }}
      onBlur={() => setDraft(undefined)} />
  </div>;
}

export default function RatingShowcase() {
  const [messageApi, messageContext] = message.useMessage();
  const codeDetails = useRef<HTMLDetailsElement>(null);
  const [colors, setColors] = useState(initialColors);
  const [editingColor, setEditingColor] = useState(colorFields[0]);
  const [shape, setShape] = useState<RatingShape>("diamond");
  const [size, setSize] = useState(24);
  const [gap, setGap] = useState(6);
  const [count, setCount] = useState(5);
  const [score, setScore] = useState(3.5);
  const [allowHalf, setAllowHalf] = useState(true);
  const [allowClear, setAllowClear] = useState(true);
  const [showValue, setShowValue] = useState(true);
  const [mode, setMode] = useState("可编辑");
  const discrete = shape === "face" || shape === "number";
  const props: RatingProps = { ...colors, shape, count, size, gap, allowHalf, allowClear, showValue, readOnly: mode === "只读", disabled: mode === "禁用" };
  const attributes = Object.entries(props).map(([key, value]) =>
    "    " + key + "=" + (typeof value === "string" ? JSON.stringify(value) : "{" + value + "}"));
  const snippet = `import { Rating } from "./uiComponents/Rating";\n\nexport default function Example() {\n  return <Rating\n    defaultValue={${score}}\n${attributes.join("\n")}\n  />;\n}`;

  async function copyComponent() {
    if (await copyText(snippet)) {
      messageApi.success("已复制当前配置的评分组件");
    } else {
      if (codeDetails.current) codeDetails.current.open = true;
      messageApi.warning("无法写入剪贴板，请手动复制下方代码。");
    }
  }

  return <main className={styles.page}>
    {messageContext}
    <header><h1>评分组件</h1><p>颜色与样式</p></header>
    <div className={styles.columns}>
      <section className={styles.panel}>
        <h2>自定义颜色</h2>
        <div className={styles.colors}>{colorFields.map(field =>
          <ColorField key={field.key} label={field.label} value={colors[field.key]} onFocus={() => setEditingColor(field)}
            onChange={color => setColors(current => ({ ...current, [field.key]: color }))} />)}
          <p>点击色块打开取色器，或输入六位 HEX 色值。</p>
          <div className={styles.presets} role="group" aria-label={editingColor.label + "色预设"}>
            <span>{editingColor.label}色预设</span>
            {presets[0].colors.map(color => <button key={color} type="button" aria-label={editingColor.label + "色 " + color}
              aria-pressed={colors[editingColor.key] === color} style={{ backgroundColor: color }}
              onClick={() => setColors(current => ({ ...current, [editingColor.key]: color }))} />)}
          </div>
        </div>
        <h2>评分预览</h2>
        <div className={styles.preview}><Rating {...props} value={score} onChange={setScore} aria-label="评分预览" /></div>
      </section>
      <section className={styles.panel}>
        <h2>样式对照</h2>
        <fieldset className={styles.cards}><legend className={styles.srOnly}>选择评分风格</legend>
          {shapes.map(option => <label className={styles.card} key={option.shape}>
            <span className={styles.cardTitle}>{option.title}<input type="radio" name="rating-showcase-shape"
              value={option.shape} checked={shape === option.shape} onChange={() => setShape(option.shape)} /></span>
            <span aria-hidden="true" className={styles.sample}>
              <Rating {...colors} shape={option.shape} value={score} size={size} gap={gap} allowHalf={allowHalf}
                count={count} readOnly labels={[]} />
            </span>
          </label>)}
        </fieldset>
        <div className={styles.row}><span>图标大小</span><Segmented aria-label="常用尺寸" value={size} onChange={setSize}
          options={[16, 24, 32].map(value => ({ value, label: value + " px" }))} />
          <InputNumber aria-label="自定义图标大小" min={8} max={64} value={size} onChange={v => v !== null && setSize(v)} suffix="px" /></div>
      </section>
    </div>
    <section className={styles.panel}><h2>评分规则</h2>
      <div className={styles.settings}>
        <label>满分<InputNumber aria-label="满分" min={1} max={10} precision={0} disabled={shape === "face"}
          value={shape === "face" ? 5 : count} onChange={v => v !== null && setCount(v)} /></label>
        <label>图标间距<InputNumber aria-label="图标间距" min={0} max={32} value={gap} onChange={v => v !== null && setGap(v)} suffix="px" /></label>
        <label>允许半分<Switch aria-label="允许半分" disabled={discrete} checked={!discrete && allowHalf} onChange={setAllowHalf} /></label>
        <label>允许清空<Switch aria-label="允许清空" checked={allowClear} onChange={setAllowClear} /></label>
        <label>显示分值<Switch aria-label="显示分值" checked={showValue} onChange={setShowValue} /></label>
        <Segmented aria-label="评分状态" value={mode} onChange={setMode} options={["可编辑", "只读", "禁用"]} />
      </div>
    </section>
    <section className={styles.code}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <h2 className="font-semibold">当前配置的 React 用法</h2>
        <Button type="primary" onClick={copyComponent}>复制组件</Button>
      </div>
      <details ref={codeDetails}><summary>查看组件代码</summary><pre>{snippet}</pre></details>
    </section>
  </main>;
}
