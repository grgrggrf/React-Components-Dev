import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Checkbox, ColorPicker, Input, InputNumber, Segmented, Switch, message } from "antd";
import { Rating, RatingPublisher } from "../../uiComponents/Rating";
import type { RatingProps, RatingShape, RatingSummaryOptions } from "../../uiComponents/Rating";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { DropdownOption } from "../../uiComponents/DropdownSelect";
import { copyText } from "../../utils/copyText/copyText";
import { summarizeStarRatings } from "../../utils/summarizeStarRatings/summarizeStarRatings";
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

function ColorField({ label, value, onChange, onFocus, onPreview }: {
  label: string; value: string; onChange: (color: string) => void; onFocus?: () => void; onPreview?: (color: string) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string>();
  const [pickerColor, setPickerColor] = useState<string>();
  const frame = useRef<number | undefined>(undefined);
  const pending = useRef("");
  useEffect(() => () => { if (frame.current !== undefined) cancelAnimationFrame(frame.current); }, []);
  function preview(hex: string) {
    pending.current = hex;
    if (frame.current !== undefined) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      setPickerColor(pending.current);
      onPreview?.(pending.current);
    });
  }
  const invalid = draft !== undefined && !/^#[\da-f]{6}$/i.test(draft);
  function apply(hex: string) {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = undefined;
    setPickerColor(undefined);
    onPreview?.("");
    setDraft(undefined);
    onChange(hex.toUpperCase());
  }
  return <div className={styles.colorField} onFocus={onFocus}>
    <ColorPicker value={pickerColor ?? value} format="hex" disabledAlpha presets={presets}
      onChange={color => preview(color.toHexString())} onChangeComplete={color => apply(color.toHexString())}>
      <button type="button" aria-label={label + "取色器"} className={styles.swatch} style={{ backgroundColor: pickerColor ?? value }} />
    </ColorPicker>
    <label htmlFor={id}>{label}</label>
    <Input id={id} value={draft ?? value} maxLength={7} status={invalid ? "error" : undefined} aria-invalid={invalid}
      onChange={event => { const hex = event.target.value; if (/^#[\da-f]{6}$/i.test(hex)) apply(hex); else setDraft(hex); }}
      onKeyDown={event => { if (event.key === "Escape") setDraft(undefined); }}
      onBlur={() => setDraft(undefined)} />
  </div>;
}

const sampleStarCounts = [150, 230, 620, 1680, 2939];
const initialSummary: Required<Omit<RatingSummaryOptions, "starCounts">> = {
  average: 8.5, ratingCount: 5619, showScore: true, showCount: true, emptyText: "暂无评分",
  emptyBandText: "无人评分",
  scoreColor: "#68584B", countColor: "#375077", scoreIcon: "star", countIcon: "users", scoreSide: "left", countSide: "left",
};
const scoreIcons: DropdownOption<typeof initialSummary.scoreIcon>[] = [
  { value: "star", label: "星星" }, { value: "heart", label: "爱心" }, { value: "award", label: "奖章" }, { value: "none", label: "无" },
];
const countIcons: DropdownOption<typeof initialSummary.countIcon>[] = [
  { value: "users", label: "人群" }, { value: "user", label: "用户" }, { value: "speech-bubble", label: "评论" }, { value: "none", label: "无" },
];
const sides: DropdownOption<"left" | "right">[] = [{ value: "left", label: "文字左侧" }, { value: "right", label: "文字右侧" }];

function SummaryEditor({ config, change }: {
  config: typeof initialSummary & Pick<RatingSummaryOptions, "starCounts">;
  change: (patch: Partial<typeof initialSummary>) => void;
}) {
  const preview = useRef<HTMLDivElement>(null);
  return <div className={styles.columns}>
    <section className={styles.panel}><h2><WorkbenchText>组件预览</WorkbenchText></h2>
      <div ref={preview} className="grid min-h-40 place-items-center rounded-b-lg bg-app-page p-5">
        {config.showScore || config.showCount || config.starCounts ? <div className="min-w-0 max-w-full rounded-lg bg-white px-6 py-4 shadow-sm">
          <Rating summary={{ ...config, scoreColor: "var(--preview-score, " + config.scoreColor + ")", countColor: "var(--preview-count, " + config.countColor + ")" }} />
        </div> : <span className="text-sm text-app-secondary">评分与人数均已隐藏</span>}
      </div></section>
    <section className={styles.panel}><h2><WorkbenchText>显示参数</WorkbenchText></h2>
      <label className="m-4 grid gap-1">无人评分提示
        <Input value={config.emptyText} onChange={e => change({ emptyText: e.target.value })} />
      </label>
      {(["score", "count"] as const).map(row => {
        const scoreRow = row === "score", label = scoreRow ? "评分" : "人数";
        const visibleKey = scoreRow ? "showScore" : "showCount", colorKey = scoreRow ? "scoreColor" : "countColor";
        const sideKey = scoreRow ? "scoreSide" : "countSide";
        return <fieldset key={row} className="m-4 grid min-w-0 gap-3">
          <legend className="mb-2"><Switch checked={config[visibleKey]} aria-label={"显示" + label}
            onChange={checked => change({ [visibleKey]: checked })} /> 显示{label}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">{scoreRow ? "平均分" : "参与人数"}
              <InputNumber className="w-full" aria-label={scoreRow ? "平均分" : "参与人数"} min={0} max={scoreRow ? 10 : Number.MAX_SAFE_INTEGER}
                disabled={!!config.starCounts}
                precision={scoreRow ? 1 : 0} step={scoreRow ? 0.1 : 1} value={scoreRow ? config.average : config.ratingCount}
                onChange={v => { if (v !== null) change(scoreRow ? { average: v } : { ratingCount: v }); }} /></label>
            <div className="grid gap-1"><span>图标</span>{scoreRow ?
              <DropdownSelect animation="none" aria-label="评分图标" options={scoreIcons} value={config.scoreIcon} onChange={v => v && change({ scoreIcon: v })} /> :
              <DropdownSelect animation="none" aria-label="人数图标" options={countIcons} value={config.countIcon} onChange={v => v && change({ countIcon: v })} />}</div>
            <div className="grid gap-1"><span>图标位置</span><DropdownSelect animation="none" aria-label={label + "图标位置"}
              disabled={(scoreRow ? config.scoreIcon : config.countIcon) === "none"} options={sides} value={config[sideKey]}
              onChange={v => v && change({ [sideKey]: v })} /></div>
          </div>
          <ColorField label={label + "文字色"} value={config[colorKey]} onChange={color => change({ [colorKey]: color })}
            onPreview={color => preview.current?.style.setProperty("--preview-" + row, color)} />
        </fieldset>;
      })}
    </section></div>;
}

export default function RatingShowcase() {
  const [messageApi, messageContext] = message.useMessage();
  const scalePreview = useRef<HTMLDivElement>(null);
  const codeDetails = useRef<HTMLDetailsElement>(null);
  const [colors, setColors] = usePresetState("colors", initialColors);
  const [editingColor, setEditingColor] = useState(colorFields[0]);
  const [shape, setShape] = usePresetState<RatingShape>("shape", "diamond");
  const [size, setSize] = usePresetState("size", 24);
  const [gap, setGap] = usePresetState("gap", 6);
  const [count, setCount] = usePresetState("count", 5);
  const [score, setScore] = usePresetState("score", 3.5);
  const [allowHalf, setAllowHalf] = usePresetState("allowHalf", true);
  const [allowClear, setAllowClear] = usePresetState("allowClear", true);
  const [showValue, setShowValue] = usePresetState("showValue", true);
  const [mode, setMode] = usePresetState("mode", "可编辑");
  const [timeoutMs, setTimeoutMs] = usePresetState("timeoutMs", 10000);
  const [readRetries, setReadRetries] = usePresetState("readRetries", 0);
  const [mockEmpty, setMockEmpty] = usePresetState("mockEmpty", false);
  const [emptyBands, setEmptyBands] = usePresetState<number[]>("emptyBands", []);
  const [publishDistribution, setPublishDistribution] = usePresetState("publishDistribution", true);
  const [summaryDistribution, setSummaryDistribution] = usePresetState("summaryDistribution", false);
  const [view, setView] = usePresetState("view", "交互评分");
  const [summary, setSummary] = usePresetState("summary", initialSummary);
  const discrete = shape === "face" || shape === "number";
  const props: RatingProps = { ...colors, shape, count, size, gap, allowHalf, allowClear, showValue, readOnly: mode === "只读", disabled: mode === "禁用" };
  const previewColors = {
    activeColor: `var(--preview-activeColor, ${colors.activeColor})`,
    inactiveColor: `var(--preview-inactiveColor, ${colors.inactiveColor})`,
    hoverColor: `var(--preview-hoverColor, ${colors.hoverColor})`,
  };
  const publishing = view === "发布评分";
  const showDistribution = publishing ? publishDistribution : summaryDistribution;
  const supportsDistribution = view === "评分摘要" || (publishing && (shape === "face" || count === 5));
  const allEmpty = publishing && mockEmpty;
  const starCounts = supportsDistribution && (publishing || showDistribution)
    ? sampleStarCounts.map((votes, index) => allEmpty || emptyBands.includes(index + 1) ? 0 : votes)
    : undefined;
  const totals = !publishing && starCounts ? summarizeStarRatings(starCounts) : undefined;
  const previewSummary = totals
    ? { ...summary, starCounts, average: totals.score ?? 0, ratingCount: totals.count }
    : summary;
  const publishOptions = {
    mockEmpty, emptyText: summary.emptyText, timeoutMs, readRetries,
    ...(starCounts && { mockStarCounts: starCounts, showDistribution: publishDistribution, emptyBandText: summary.emptyBandText }),
  };
  const attributes = Object.entries({ ...(publishing ? publishOptions : { defaultValue: score }), ...props })
    .map(([key, value]) => `    ${key}={${JSON.stringify(value)}}`).join("\n");
  const usage = view === "评分摘要"
    ? "<Rating summary={" + JSON.stringify(previewSummary, null, 2) + "} />"
    : `<${publishing ? 'RatingPublisher source="mock"' : 'Rating'}\n${attributes}\n  />`;
  const snippet = `import { ${publishing ? "RatingPublisher" : "Rating"} } from "./uiComponents/Rating";\n\nexport default function Example() {\n  return ${usage};\n}`;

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
    <header className="flex flex-wrap items-center justify-between gap-3"><h1><WorkbenchText>评分组件</WorkbenchText></h1>
      <Segmented aria-label="评分展示方式" options={["交互评分", "发布评分", "评分摘要"]} value={view} onChange={setView} /></header>
    {view === "评分摘要" ? <SummaryEditor config={previewSummary} change={patch => setSummary(current => ({ ...current, ...patch }))} /> : <>
    <div className={styles.columns} ref={scalePreview}>
      <section className={styles.panel}>
        <h2><WorkbenchText>自定义颜色</WorkbenchText></h2>
        <div className={styles.colors}>{colorFields.map(field =>
          <ColorField key={field.key} label={field.label} value={colors[field.key]} onFocus={() => setEditingColor(field)}
            onPreview={color => scalePreview.current?.style.setProperty("--preview-" + field.key, color)}
            onChange={color => setColors(current => ({ ...current, [field.key]: color }))} />)}
          <p>点击色块打开取色器，或输入六位 HEX 色值。</p>
          <div className={styles.presets} role="group" aria-label={editingColor.label + "色预设"}>
            <span>{editingColor.label}色预设</span>
            {presets[0].colors.map(color => <button key={color} type="button" aria-label={editingColor.label + "色 " + color}
              aria-pressed={colors[editingColor.key] === color} style={{ backgroundColor: color }}
              onClick={() => setColors(current => ({ ...current, [editingColor.key]: color }))} />)}
          </div>
        </div>
        <h2><WorkbenchText>评分预览</WorkbenchText></h2>
        <div className={styles.preview}>{publishing
          ? <RatingPublisher source="mock" {...publishOptions} {...props} {...previewColors} aria-label="发布评分预览" />
          : <Rating {...props} {...previewColors} value={score} onChange={setScore} aria-label="评分预览" />}</div>
      </section>
      <section className={styles.panel}>
        <h2><WorkbenchText>样式对照</WorkbenchText></h2>
        <fieldset className={styles.cards}><legend className={styles.srOnly}>选择评分风格</legend>
          {shapes.map(option => <label className={styles.card} key={option.shape}>
            <span className={styles.cardTitle}>{option.title}<input type="radio" name="rating-showcase-shape"
              value={option.shape} checked={shape === option.shape} onChange={() => setShape(option.shape)} /></span>
            <span aria-hidden="true" className={styles.sample}>
              <Rating {...previewColors} shape={option.shape} value={score} size={size} gap={gap} allowHalf={allowHalf}
                count={count} readOnly labels={[]} />
            </span>
          </label>)}
        </fieldset>
        <div className={styles.row}><span>图标大小</span><Segmented aria-label="常用尺寸" value={size} onChange={setSize}
          options={[16, 24, 32].map(value => ({ value, label: value + " px" }))} />
          <InputNumber aria-label="自定义图标大小" min={8} max={64} value={size} onChange={v => v !== null && setSize(v)} suffix="px" /></div>
      </section>
    </div>
    <section className={styles.panel}><h2><WorkbenchText>评分规则</WorkbenchText></h2>
      <div className={styles.settings}>
        {publishing && <>
          <label>模拟无人评分<Switch aria-label="模拟无人评分" checked={mockEmpty} onChange={setMockEmpty} /></label>
          <label>无人评分提示<Input value={summary.emptyText} onChange={e => setSummary({ ...summary, emptyText: e.target.value })} /></label>
          <label>请求超时（毫秒）<InputNumber min={100} max={600000} precision={0} value={timeoutMs} onChange={v => v && setTimeoutMs(v)} /></label>
          <label>读取重试次数<InputNumber min={0} max={3} precision={0} value={readRetries} onChange={v => v !== null && setReadRetries(v)} /></label>
        </>}
        <label>满分<InputNumber aria-label="满分" min={1} max={10} precision={0} disabled={shape === "face"}
          value={shape === "face" ? 5 : count} onChange={v => v !== null && setCount(v)} /></label>
        <label>图标间距<InputNumber aria-label="图标间距" min={0} max={32} value={gap} onChange={v => v !== null && setGap(v)} suffix="px" /></label>
        <label>允许半分<Switch aria-label="允许半分" disabled={discrete} checked={!discrete && allowHalf} onChange={setAllowHalf} /></label>
        <label>允许清空<Switch aria-label="允许清空" checked={allowClear} onChange={setAllowClear} /></label>
        <label>显示分值<Switch aria-label="显示分值" checked={showValue} onChange={setShowValue} /></label>
        <Segmented aria-label="评分状态" value={mode} onChange={setMode} options={["可编辑", "只读", "禁用"]} />
      </div>
    </section>
    </>}
    {supportsDistribution && <section className={styles.panel}>
      <h2 className="flex items-center gap-3">五分制评分分布
        <Switch aria-label="显示五分制评分分布" checked={showDistribution}
          onChange={publishing ? setPublishDistribution : setSummaryDistribution} />
      </h2>
      {showDistribution && <div className="grid gap-3 p-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3" role="group" aria-label="模拟无人评分的分档">
          <span>模拟无人评分的分档</span>
          {sampleStarCounts.map((_, i) => {
            const band = i + 1;
            return <Checkbox key={band} disabled={allEmpty} checked={allEmpty || emptyBands.includes(band)}
              onChange={e => setEmptyBands(e.target.checked ? [...emptyBands, band] : emptyBands.filter(v => v !== band))}>
              {band} 分
            </Checkbox>;
          })}
          <label className="flex items-center gap-2">单档提示
            <Input className="max-w-36" value={summary.emptyBandText} onChange={e => setSummary({ ...summary, emptyBandText: e.target.value })} />
          </label>
        </div>
        <p className="text-sm text-app-secondary">
          {allEmpty ? "已模拟全部无人评分。关闭上方的“模拟无人评分”后可单独选择分档。"
            : publishing ? "勾选的分档从 0 人开始。半分向下归档，0.5 分计入 1 分档，平均分按实际分值计算。"
            : "勾选的分档人数为 0。平均分和参与人数由各档示例票数计算，关闭分布后可手动编辑。"}
        </p>
      </div>}
    </section>}
    <section className={styles.code}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <h2 className="font-semibold">当前配置的 React 用法</h2>
        <PresetButton code={snippet} group={view} title={view} summary={shape + " · " + size + " px · " + colors.activeColor}
          params={{
            colors, shape, size, gap, count, score, allowHalf, allowClear, showValue, mode, timeoutMs,
            readRetries, mockEmpty, emptyBands, publishDistribution, summaryDistribution, view, summary,
          }}>
          <Button type="primary" onClick={copyComponent}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton>
      </div>
      <details ref={codeDetails}><summary>查看组件代码</summary><pre>{snippet}</pre></details>
    </section>
  </main>;
}
