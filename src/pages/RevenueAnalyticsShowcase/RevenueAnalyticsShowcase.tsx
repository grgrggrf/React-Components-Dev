import { useMemo, useState } from "react";
import { Button, ColorPicker, Input, InputNumber, Modal, Select } from "antd";
import { Appearance, Field, LanguageStudio, Pick, Toggle } from "../../components/WorkbenchLanguage/LanguageStudio";
import { useWorkbenchText } from "../../components/WorkbenchLanguage/text";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { createRevenueDemo, RevenueAnalytics, revenueDemoRows, revenueMonths,
  type RevenueEdit, type RevenueFormat, type RevenueSimulation, type RevenueView } from "../../uiComponents/RevenueAnalytics";
import { generateCode, initial, initialView, type Options } from "./config";

const simulations: Record<RevenueSimulation, string> = {
  normal: "正常", loading: "加载中", empty: "暂无数据", none: "无匹配", gap: "缺失一期",
  offline: "断网", timeout: "请求超时", server: "服务器错误",
};

function Editor({ view, edits, close, apply }: {
  view: RevenueView; edits: RevenueEdit[]; close: () => void; apply: (edit: RevenueEdit) => void;
}) {
  const months = revenueMonths(view.range);
  const [month, select] = useState(view.point || months[months.length-1]);
  const [draft, set] = useState<Partial<Record<"revenue" | "previousYear" | "target", number | null>>>({});
  const { department, product } = view;
  const rows = useMemo(() => revenueDemoRows(edits).filter(r =>
    (!department || department === r.department) && (!product || product === r.product)), [edits, department, product]);
  const previous = Number(month.slice(0, 4)) - 1 + month.slice(4);
  function input(key: keyof typeof draft, label: string) {
    const matches = rows.filter(r => r.month === (key === "previousYear" ? previous : month));
    const value = matches.reduce((n, r) => n + ((key === "target" ? r.target : r.revenue) ?? 0), 0) / 10000;
    return <Field label={label}>
      <InputNumber<number> aria-label={label} style={{ width: "100%" }} disabled={!matches.length} min={0} max={99999}
        precision={1} step={0.1} value={draft[key] === undefined ? matches.length ? value : null : draft[key]}
        onChange={next => set(old => ({ ...old, [key]: next }))} />
    </Field>;
  }
  const valid = Object.keys(draft).length > 0 && Object.values(draft).every(v => v != null && v >= 0 && v <= 99999);
  function save() {
    if (!valid) return;
    const yuan = (n?: number | null) => n == null ? undefined : Math.round(n * 10000);
    apply({ department, product, month, revenue: yuan(draft.revenue), target: yuan(draft.target),
      previousYear: yuan(draft.previousYear) });
  }
  return <Modal open title="编辑示例数据" onCancel={close} okText="应用修改" cancelText="取消" onOk={save} okButtonProps={{ disabled: !valid }}>
    <div className="grid gap-4 py-3">
      <p>{department || "全部部门"} · {product || "全部产品"}，金额在当前范围内按原占比分摊。</p>
      <Field label="月份"><Select value={month} options={months.map(value => ({ value, label: value }))}
        onChange={value => { select(value); set({}); }} /></Field>
      {input("revenue", "营收（万）")}{input("previousYear", "去年同期（万）")}{input("target", "目标（万）")}
      <small>精确到 0.1 万。改动也会影响其他统计周期内的对比值。未提供的历史月份不可修改。</small>
    </div>
  </Modal>;
}

export default function RevenueAnalyticsShowcase() {
  const t = useWorkbenchText();
  const [config, set] = usePresetState("config", initial);
  const [view, change] = usePresetState("view", initialView);
  const [edits, edit] = usePresetState<RevenueEdit[]>("edits", []);
  const [mode, simulate] = useState<RevenueSimulation>("normal");
  const [editing, open] = useState(false);
  const months = revenueMonths(view.range);
  const gap = mode === "gap" ? months[Math.floor(months.length * .6)] : undefined;
  const source = useMemo(() => createRevenueDemo(edits, mode, gap), [edits, mode, gap]);
  // 无匹配演示的临时条件只用于预览，切回正常时仍保留用户自己选好的范围。
  const preview = mode === "none" ? { ...view, department: "华东销售部", product: "协作套件" } : view;
  function updateView(next: RevenueView) {
    if (mode === "none") simulate("normal");
    change(next);
  }
  function patch(next: Partial<Options>) { set(old => ({ ...old, ...next })); }
  function reset() {
    set(initial); change(initialView); edit([]); simulate("normal"); open(false);
  }
  function number(key: "height" | "radius" | "timeoutMs", label: string, min: number, max: number) {
    return <Field label={label}><InputNumber<number> style={{ width: "100%" }} min={min} max={max} precision={0}
      aria-label={t(label)} value={config[key]} onChange={v => { if (v != null) patch({ [key]: v }); }} /></Field>;
  }
  return <LanguageStudio title="营收分析" params={{ config, view, edits }} reset={reset} code={generateCode(config, view, edits)}
    controls={<>
      <Pick<RevenueSimulation> label="场景模拟" value={mode} options={simulations} change={simulate} />
      <small className="text-app-secondary">故障只模拟首次请求，重试恢复。临时模拟状态不写入复制代码或收藏。</small>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => open(true)}>编辑示例数据</Button>
        <Button disabled={!edits.length} onClick={() => edit(old => old.slice(0, -1))}>撤销修改</Button>
      </div>
      <Field label="标题"><Input maxLength={48} value={config.title} onChange={e => patch({ title: e.target.value })} /></Field>
      <Field label="空数据提示"><Input value={config.emptyText} onChange={e => patch({ emptyText: e.target.value })} /></Field>
      <Appearance {...config} change={patch} />
      <Field label="增长或对比颜色"><ColorPicker key={config.curve} defaultValue={config.curve} showText disabledAlpha
        onChangeComplete={v => patch({ curve: v.toHexString() })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        {number("height", "图表高度", 180, 700)}{number("radius", "圆角", 0, 36)}
      </div>
      <Toggle label="平滑曲线" value={config.smooth} change={smooth => patch({ smooth })} />
      <Toggle label="标注营收数值" value={config.numbers} change={numbers => patch({ numbers })} />
      <Toggle label="顶部统计指标" value={config.metrics} change={metrics => patch({ metrics })} />
      <Toggle label="底部营收构成" value={config.composition} change={composition => patch({ composition })} />
      <Field label="导出格式"><Select<RevenueFormat[]> mode="multiple" allowClear value={config.formats}
        placeholder="关闭导出" options={initial.formats.map(value => ({ label: value === "xlsx" ? "Excel" : value.toUpperCase(), value }))}
        onChange={formats => patch({ formats })} /></Field>
      <Field label="默认文件名"><Input placeholder="自动使用标题、周期和范围" maxLength={90} value={config.fileName}
        onChange={e => patch({ fileName: e.target.value })} /></Field>
      <Field label="PDF 和 PNG 水印"><Input maxLength={36} value={config.watermark} placeholder="例如 仅供内部使用"
        onChange={e => patch({ watermark: e.target.value })} /></Field>
      {number("timeoutMs", "加载超时（毫秒）", 200, 180000)}
    </>}>
    <RevenueAnalytics {...config} badge="模拟数据" source={source} view={preview} onViewChange={updateView}
      actions={<button type="button" onClick={() => open(true)}>调整</button>} />
    {editing && <Editor view={view} edits={edits} close={() => open(false)} apply={entry => {
      edit(old => [...old, entry]); simulate("normal"); open(false);
    }} />}
  </LanguageStudio>;
}
