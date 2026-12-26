import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef, useState } from "react";
import { Button, InputNumber, Segmented, Switch } from "antd";
import { DropdownSelect, ResponsiveSkeleton } from "../../uiComponents";
import type { SkeletonBlock, SkeletonRow, SkeletonShape, SkeletonVariant } from "../../uiComponents/ResponsiveSkeleton";
import { buildSkeletonCode } from "./skeletonCode";
import type { SkeletonSettings } from "./skeletonCode";

const variants: { value: SkeletonVariant; label: string }[] = [
  { value: "article", label: "文章段落" }, { value: "list", label: "头像列表" },
  { value: "card", label: "图文卡片" }, { value: "table", label: "数据表格" },
  { value: "custom", label: "自定义" },
];
const shapes: { value: SkeletonShape; label: string }[] = [
  { value: "rect", label: "矩形" }, { value: "rounded", label: "圆角矩形 / 文本条" },
  { value: "circle", label: "圆形" }, { value: "ellipse", label: "椭圆" },
  { value: "image", label: "图片占位" }, { value: "paragraph", label: "文章段落" },
];
const widths = { 电脑: "100%", 平板: 820, 手机: 375 };
const panel = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-6";
const field = "grid min-w-0 gap-2 text-sm";

function makeBlock(shape: SkeletonShape, patch: Partial<SkeletonBlock> = {}): SkeletonBlock {
  return { shape, width: shape === "circle" ? 48 : "auto", height: shape === "image" ? 130 : 16, radius: 8, lines: 3, lastLineWidth: "65%", ...patch };
}

const initialLayout: SkeletonRow[] = [
  { blocks: Array.from({ length: 3 }, () => makeBlock("rounded", { height: 24 })) },
  { blocks: [makeBlock("image", { width: "30%", height: 100 }), makeBlock("paragraph")] },
  { blocks: [makeBlock("paragraph")] },
];

export default function SkeletonShowcase() {
  const [settings, setSettings] = usePresetState<SkeletonSettings>("settings", { variant: "custom", rows: 3, count: 3, lastLineWidth: "65%", active: true, round: true, gap: 12, rowGap: 16 });
  const [editor, setEditor] = usePresetState("editor", { layout: initialLayout, row: 0, block: 0 });
  const [device, setDevice] = useState<keyof typeof widths>("电脑");
  const [loading, setLoading] = usePresetState("loading", true);
  const [feedback, setFeedback] = useState({ code: "", text: "" });
  const codeRef = useRef<HTMLElement>(null);
  const custom = settings.variant === "custom";
  const selectedRow = editor.layout[editor.row];
  const selectedBlock = selectedRow?.blocks[editor.block];
  const code = buildSkeletonCode(settings, editor.layout, loading);
  const widthUnit = typeof selectedBlock?.width === "number" ? "px" : selectedBlock?.width === "auto" || selectedBlock?.width === undefined ? "auto" : "%";
  const widthValue = typeof selectedBlock?.width === "number" ? selectedBlock.width : Number.parseFloat(selectedBlock?.width ?? "");

  function updateSettings(patch: Partial<SkeletonSettings>) {
    setSettings(previous => ({ ...previous, ...patch }));
  }

  function updateBlock(patch: Partial<SkeletonBlock>) {
    setEditor(previous => ({ ...previous, layout: previous.layout.map((row, rowIndex) => rowIndex === previous.row
      ? { blocks: row.blocks.map((block, blockIndex) => blockIndex === previous.block ? { ...block, ...patch } : block) }
      : row) }));
    setLoading(true);
  }

  function changeBlockCount(value: number | null) {
    if (value === null || !Number.isFinite(value)) return;
    const count = Math.max(0, Math.floor(value));
    setEditor(previous => {
      const row = previous.layout[previous.row];
      if (!row || row.blocks.length === count) return previous;
      const blocks = row.blocks.slice(0, count);
      while (blocks.length < count) blocks.push(makeBlock("rounded"));
      return {
        ...previous,
        block: Math.max(0, Math.min(previous.block, count - 1)),
        layout: previous.layout.map((item, index) => index === previous.row
          ? { blocks: blocks.map(block => block.shape === "circle" ? block : { ...block, width: "auto" as const }) }
          : item),
      };
    });
    setLoading(true);
  }

  function addBlocks(shape: SkeletonShape | "image-text") {
    const blocks = shape === "image-text" ? [makeBlock("image", { width: "30%", height: 100 }), makeBlock("paragraph")] : [makeBlock(shape)];
    setEditor(previous => {
      if (!previous.layout.length) return { layout: [{ blocks }], row: 0, block: 0 };
      return { ...previous, block: previous.layout[previous.row].blocks.length,
        layout: previous.layout.map((row, index) => index === previous.row ? { blocks: [...row.blocks, ...blocks] } : row) };
    });
    setLoading(true);
  }

  function addRow() {
    setEditor(previous => ({ layout: [...previous.layout, { blocks: [makeBlock("rounded")] }], row: previous.layout.length, block: 0 }));
    setLoading(true);
  }

  function deleteRow() {
    setEditor(previous => ({ layout: previous.layout.filter((_, index) => index !== previous.row), row: Math.max(0, previous.row - 1), block: 0 }));
  }

  function deleteBlock() {
    setEditor(previous => ({ ...previous, block: Math.max(0, previous.block - 1), layout: previous.layout.map((row, index) => index === previous.row
      ? { blocks: row.blocks.filter((_, blockIndex) => blockIndex !== previous.block) } : row) }));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ code, text: "已复制当前配置及完整示例" });
    } catch {
      if (codeRef.current) {
        const range = document.createRange();
        range.selectNodeContents(codeRef.current);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
      setFeedback({ code, text: "剪贴板不可用，请手动复制下方已选中的代码。" });
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-3 text-app-text sm:p-6">
      <div><h1 className="text-2xl font-semibold sm:text-3xl"><WorkbenchText>骨架屏</WorkbenchText></h1><p className="mt-2 text-sm text-app-secondary">用内容轮廓呈现加载状态</p></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {variants.map(option => <button key={option.value} type="button" aria-pressed={settings.variant === option.value}
          className={`min-w-0 rounded-[var(--app-radius)] border bg-app-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-app-primary ${settings.variant === option.value ? "border-app-primary ring-1 ring-app-primary" : "border-app-border"}`}
          onClick={() => { updateSettings({ variant: option.value }); setLoading(true); }}>
          <div className="pointer-events-none mb-4 h-28 overflow-hidden" aria-hidden="true">
            <ResponsiveSkeleton variant={option.value} rows={2} count={1} active={false} gap={8} rowGap={8}
              layout={[{ blocks: [makeBlock("circle", { width: 28 }), makeBlock("paragraph", { height: 8, lines: 2 })] }, { blocks: [makeBlock("rounded", { height: 10 })] }]} />
          </div>
          <span className="text-sm font-medium">{option.label}</span>
        </button>)}
      </div>

      {custom && <section className={panel}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">内容行编辑</h2>
          <div className="flex flex-wrap gap-2"><Button onClick={addRow}>＋ 添加一行</Button><Button disabled={!selectedRow} onClick={deleteRow}>删除当前行</Button></div>
        </div>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="选择内容行">{editor.layout.map((row, index) => <Button key={index} type={editor.row === index ? "primary" : "default"} aria-pressed={editor.row === index}
          onClick={() => { setEditor(previous => ({ ...previous, row: index, block: 0 })); setLoading(true); }}>第 {index + 1} 行 · {row.blocks.length} 块</Button>)}</div>
        <label className={`${field} mb-4 max-w-48`}>当前行块数<InputNumber<number> className="!w-full" min={0} precision={0} disabled={!selectedRow} value={selectedRow?.blocks.length ?? 0} onChange={changeBlockCount} /></label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="添加骨架块">
          <Button onClick={() => addBlocks("rounded")}>＋ 文本条</Button><Button onClick={() => addBlocks("circle")}>＋ 圆形</Button>
          <Button onClick={() => addBlocks("image")}>＋ 图片</Button><Button onClick={() => addBlocks("paragraph")}>＋ 文章段落</Button><Button onClick={() => addBlocks("image-text")}>＋ 图文组合</Button>
        </div>
        <p className="mt-3 text-sm text-app-secondary">修改块数后，非圆形块均分剩余宽度。减少块数从行末删除；宽度不足时自动换行。</p>
      </section>}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className={panel}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold"><WorkbenchText>实时预览</WorkbenchText></h2><Segmented value={device} options={Object.keys(widths)} onChange={value => setDevice(value as keyof typeof widths)} /></div>
          <div className="rounded-lg bg-app-page p-2 sm:p-4"><div className="mx-auto min-h-72 max-w-full rounded-lg bg-app-surface p-3 sm:p-4" style={{ width: widths[device] }}>
            <ResponsiveSkeleton {...settings} layout={editor.layout} loading={loading}>
              <article><h2 className="mb-3 text-xl font-semibold">内容已加载</h2><p>这里是加载完成后的示例内容。</p></article>
            </ResponsiveSkeleton>
            {loading && custom && !editor.layout.some(row => row.blocks.length) && <p className="text-sm text-app-secondary">请添加内容行和骨架块。</p>}
          </div></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-app-divider pt-4"><span className="text-sm text-app-secondary" role="status">{loading ? "正在加载内容" : "内容已加载"}</span><Button type="primary" onClick={() => setLoading(value => !value)}>{loading ? "查看加载完成" : "返回骨架屏"}</Button></div>
        </section>

        <section className={`${panel} space-y-5`}>
          <h2 className="font-semibold"><WorkbenchText>参数设置</WorkbenchText></h2>
          {custom ? <>
            <p className="text-sm text-app-secondary" role="status">{selectedBlock ? `第 ${editor.row + 1} 行 / 第 ${editor.block + 1} 块` : "添加骨架块后即可编辑"}</p>
            <label className={field}>当前骨架块
              <DropdownSelect<number> appearance="theme" className="contents" aria-label="当前骨架块" placeholder="" disabled={!selectedBlock}
                value={selectedBlock ? editor.block : undefined}
                options={selectedRow?.blocks.map((block, index) => ({ value: index, label: `第 ${index + 1} 块 · ${shapes.find(shape => shape.value === block.shape)?.label}` })) ?? []}
                onChange={block => { if (block !== undefined) setEditor(previous => ({ ...previous, block })); }} />
            </label>
            {selectedBlock && <>
              <label className={field}>形状
                <DropdownSelect<SkeletonShape> appearance="theme" className="contents" aria-label="形状" value={selectedBlock.shape} options={shapes}
                  onChange={shape => { if (shape !== undefined) updateBlock({ shape, ...(shape === "circle" ? { width: 48 } : {}) }); }} />
              </label>
              <label className={field}>宽度<div className="grid grid-cols-[minmax(0,1fr)_80px] gap-2">
                <InputNumber<number> className="!w-full" min={1} max={widthUnit === "%" ? 100 : undefined} disabled={widthUnit === "auto"} value={widthUnit === "auto" ? null : widthValue}
                  onChange={value => { if (value !== null) updateBlock({ width: widthUnit === "%" ? `${Math.max(1, Math.min(100, value))}%` : value }); }} />
                <DropdownSelect<typeof widthUnit> appearance="theme" className="contents" aria-label="宽度单位" value={widthUnit} disabled={selectedBlock.shape === "circle"}
                  options={[{ value: "auto", label: "均分" }, { value: "%", label: "%" }, { value: "px", label: "px" }]}
                  onChange={unit => { if (unit !== undefined) updateBlock({ width: ({ auto: "auto", "%": "50%", px: 100 } as const)[unit] }); }} />
              </div></label>
              <label className={field}>{selectedBlock.shape === "paragraph" ? "每行高度（px）" : selectedBlock.shape === "circle" ? "高度（与宽度相同）" : "高度（px）"}
                <InputNumber<number> className="!w-full" min={1} disabled={selectedBlock.shape === "circle"} value={selectedBlock.shape === "circle" ? widthValue : selectedBlock.height} onChange={value => { if (value !== null) updateBlock({ height: value }); }} /></label>
              {!["circle", "ellipse", "rect"].includes(selectedBlock.shape) && <label className={field}>圆角（px）<InputNumber<number> className="!w-full" min={0} value={selectedBlock.radius} onChange={value => { if (value !== null) updateBlock({ radius: value }); }} /></label>}
              {selectedBlock.shape === "paragraph" && <>
                <label className={field}>段落行数<InputNumber<number> className="!w-full" min={1} precision={0} value={selectedBlock.lines} onChange={value => { if (value !== null) updateBlock({ lines: value }); }} /></label>
                <label className={field}>末行宽度（%）<InputNumber<number> className="!w-full" min={1} max={100} value={Number.parseFloat(selectedBlock.lastLineWidth ?? "65%")}
                  onChange={value => { if (value !== null) updateBlock({ lastLineWidth: `${Math.max(1, Math.min(100, value))}%` }); }} /></label>
              </>}
              <Button onClick={deleteBlock}>删除当前块</Button>
            </>}
          </> : <>
            <label className={field}>{settings.variant === "table" ? "数据行数" : "段落行数"}<InputNumber<number> className="!w-full" min={0} precision={0} value={settings.rows} onChange={value => { if (value !== null) updateSettings({ rows: value }); }} /></label>
            {["card", "list"].includes(settings.variant) && <label className={field}>项目数量<InputNumber<number> className="!w-full" min={0} precision={0} value={settings.count} onChange={value => { if (value !== null) updateSettings({ count: value }); }} /></label>}
            <label className={field}>{settings.variant === "table" ? "第一列宽度（%）" : "末行宽度（%）"}<InputNumber<number> className="!w-full" min={1} max={100} value={Number.parseFloat(settings.lastLineWidth)} onChange={value => { if (value !== null) updateSettings({ lastLineWidth: `${Math.max(1, Math.min(100, value))}%` }); }} /></label>
            <label className="flex items-center justify-between gap-2 text-sm">圆角线条<Switch checked={settings.round} onChange={round => updateSettings({ round })} /></label>
          </>}
          <label className={field}>块间距（px）<InputNumber<number> className="!w-full" min={0} value={settings.gap} onChange={value => { if (value !== null) updateSettings({ gap: value }); }} /></label>
          <label className={field}>行间距（px）<InputNumber<number> className="!w-full" min={0} value={settings.rowGap} onChange={value => { if (value !== null) updateSettings({ rowGap: value }); }} /></label>
          <label className="flex items-center justify-between gap-2 text-sm">扫光动画<Switch checked={settings.active} onChange={active => updateSettings({ active })} /></label>
        </section>
      </div>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold"><WorkbenchText>直接用在你的项目里</WorkbenchText></h2>
          <PresetButton code={code} summary={settings.variant}
            params={{ settings, editor, loading }}>
            <Button type="primary" onClick={copy}><WorkbenchText>复制代码</WorkbenchText></Button>
          </PresetButton></div>
        <p className="mt-3 text-sm text-app-secondary">复制 ResponsiveSkeleton 文件夹至 src/uiComponents，示例保存为 src/SkeletonExample.tsx。依赖 React、Ant Design 和 CSS Modules。</p>
        <p className="mt-2 text-sm" role="status">{feedback.code === code && feedback.text}</p>
        <pre className="mt-4 max-h-96 overflow-auto rounded-lg bg-app-page p-4 text-xs leading-6"><code ref={codeRef}>{code}</code></pre>
      </section>
    </div>
  );
}
