import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef, useState } from "react";
import type { ComponentProps } from "react";
import { Button, Checkbox, ColorPicker, Segmented, message } from "antd";
import { DropdownSelect, useAppTheme } from "../../uiComponents";
import type { PaginationProps } from "../../uiComponents";
import { copyText } from "../../utils/copyText/copyText";
import { DocumentPreview } from "./DocumentPreview";
import previewCode from "./DocumentPreview.tsx?raw";
import styles from "./PaginationShowcase.module.css";

type Shape = NonNullable<PaginationProps["shape"]>;
type Navigation = NonNullable<PaginationProps["navigation"]>;
const shapeOptions = [{ value: "rounded", label: "圆角矩形" }, { value: "square", label: "方形" }, { value: "circle", label: "圆形 / 胶囊" }] as const;
const navigationOptions = [{ value: "icon", label: "左右箭头" }, { value: "text", label: "上一条 / 下一条" }, { value: "both", label: "图标和文字" }] as const;
const triggerOptions = [{ value: "auto", label: "滚动到底部" }, { value: "manual", label: "点击加载更多" }] as const;
const baseCode = previewCode.replaceAll('from "../../', 'from "./');
function validQuantity(value: string) {
  return /^[0-9]+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function Quantity({ mode, value, onChange }: { mode: "basic" | "lazy"; value: number; onChange: (n: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const isValid = validQuantity(draft);
  return <label className="grid gap-1">
    {mode === "basic" ? "每页条数" : "每批条数"}
    <span className={styles.quantity}>
      <input type="text" inputMode="numeric" autoComplete="off" value={draft} aria-invalid={!isValid}
        onChange={event => {
          const next = event.target.value;
          setDraft(next);
          if (validQuantity(next)) onChange(Number(next));
        }} onBlur={() => setDraft(String(value))} />
      <span>条 / {mode === "basic" ? "页" : "批"}</span>
    </span>
    {!isValid && <small role="status">请输入大于 0 的整数</small>}
  </label>;
}

export default function PaginationShowcase() {
  const [mode, setMode] = usePresetState<"basic" | "lazy">("mode", "basic");
  const [empty, setEmpty] = usePresetState("empty", false);
  const [pageSize, setPageSize] = usePresetState("pageSize", 4);
  const [batchSize, setBatchSize] = usePresetState("batchSize", 4);
  const [shape, setShape] = usePresetState<Shape>("shape", "rounded");
  const [navigation, setNavigation] = usePresetState<Navigation>("navigation", "icon");
  const [trigger, setTrigger] = usePresetState<"auto" | "manual">("trigger", "auto");
  const [backgroundColor, setBackground] = usePresetState<string | undefined>("backgroundColor", undefined);
  const [textColor, setText] = usePresetState<string | undefined>("textColor", undefined);
  const [messageApi, messages] = message.useMessage();
  const details = useRef<HTMLDetailsElement>(null);
  const { palette } = useAppTheme();
  const config: ComponentProps<typeof DocumentPreview> = mode === "basic" ? { mode, pageSize, shape, navigation, backgroundColor, textColor, empty } : { mode, batchSize, trigger, empty };
  const attributes = Object.entries(config).filter(([, value]) => value !== undefined)
    .map(([name, value]) => typeof value !== "string" ? `${name}={${value}}` : `${name}=${JSON.stringify(value)}`);
  const snippet = baseCode + `\nexport default function Example() {\n  return <DocumentPreview ${attributes.join(" ")} />;\n}\n`;

  async function copy() {
    if (await copyText(snippet)) messageApi.success("已复制当前配置的分页组件");
    else {
      if (details.current) details.current.open = true;
      messageApi.warning("请手动复制下方代码。");
    }
  }

  return <main className="mx-auto max-w-5xl space-y-4 p-2 text-app-text sm:p-4">
    {messages}<h1 className="text-2xl font-semibold"><WorkbenchText>分页</WorkbenchText></h1>
    <Segmented<typeof mode> aria-label="分页模式" value={mode} onChange={setMode}
      options={[{ value: "basic", label: "基础分页" }, { value: "lazy", label: "懒加载" }]} />
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)]">
      <DocumentPreview key={[mode, pageSize, batchSize, empty].join("-")} {...config} />
      <section className="grid min-w-0 gap-4 rounded-xl border border-app-border bg-app-surface p-4">
        <h2 className="font-semibold"><WorkbenchText>分页设置</WorkbenchText></h2>
        <Checkbox checked={empty} onChange={e => setEmpty(e.target.checked)}>模拟暂无文档</Checkbox>
        {mode === "basic" ? <>
          <div><label htmlFor="pager-nav">翻页按钮</label><DropdownSelect<Navigation> id="pager-nav" width="100%" animation="none" value={navigation}
            options={[...navigationOptions]} onChange={v => v && setNavigation(v)} /></div>
          <div><label htmlFor="pager-shape">按钮形状</label><DropdownSelect<Shape> id="pager-shape" width="100%" animation="none" value={shape}
            options={[...shapeOptions]} onChange={v => v && setShape(v)} /></div>
          {([["按钮背景色", backgroundColor, setBackground, palette.surface], ["按钮文字颜色", textColor, setText, palette.text]] as const)
            .map(([label, color, change, fallback]) => <div key={label} className="flex items-center justify-between gap-2">
              <span>{label}</span><ColorPicker disabledAlpha value={color ?? fallback} onChangeComplete={v => change(v.toHexString())}>
                <button type="button" aria-label={label} className="h-8 w-10 rounded border border-app-border"
                  style={{ backgroundColor: color ?? fallback }} />
              </ColorPicker>
            </div>)}
        </> : <div><label htmlFor="pager-trigger">追加方式</label><DropdownSelect<typeof trigger> id="pager-trigger" width="100%" animation="none"
          value={trigger} options={[...triggerOptions]} onChange={v => v && setTrigger(v)} /></div>}
        <Quantity key={mode} mode={mode} value={mode === "basic" ? pageSize : batchSize}
          onChange={mode === "basic" ? setPageSize : setBatchSize} />
        {mode === "lazy" && <p className="text-sm text-app-secondary">{trigger === "auto" ? "在文档列表内向下滚动，触底后追加下一批。" : "点击列表底部的「加载更多」追加下一批。"}</p>}
      </section>
    </div>
    <section className="rounded-xl border border-app-border bg-app-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">当前配置的 React 用法</h2>
        <PresetButton code={snippet} summary={mode === "lazy" ? "懒加载" : "基础分页"}
          params={{ mode, empty, pageSize, batchSize, shape, navigation, trigger, backgroundColor, textColor }}>
          <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton></div>
      <details ref={details}><summary className="mt-2 cursor-pointer">查看组件代码</summary>
        <pre className="mt-2 max-h-96 overflow-auto bg-app-elevated p-3 text-xs"><code>{snippet}</code></pre>
      </details>
    </section>
  </main>;
}
