import { Button, Checkbox, Input, InputNumber } from "antd";
import { useId } from "react";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import type { TableField, TableFormatRule } from "../../uiComponents/BusinessTable/types";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { analysisPresets, highlight, type AnalysisOptions } from "./analysisPresets";
import { scenes, type SceneKey } from "./scenes";

const operators: Record<TableFormatRule["operator"], string> = {
  eq: "等于", neq: "不等于", contains: "包含", gt: "大于", gte: "大于等于", lt: "小于", lte: "小于等于",
};
const box = "grid min-w-0 content-start gap-1.5 text-sm text-app-secondary";
const checkGroup = "flex flex-wrap items-center gap-x-5 gap-y-2";

function select<T extends string>(label: string, value: T, options: { value: T; label: string }[], change: (next: T) => void) {
  return <div className={box}><span>{label}</span>
    <DropdownSelect<T> appearance="theme" animation="none" aria-label={label} options={options} value={value}
      onChange={v => { if (v !== undefined) change(v); }} />
  </div>;
}

function FormatEditor({ rule, fields, change, remove }: {
  rule: TableFormatRule;
  fields: TableField[];
  change: (rule: TableFormatRule) => void;
  remove: () => void;
}) {
  const id = useId();
  const field = fields.find(f => f.key === rule.field)!;
  const numeric = field.type === "money" || field.type === "number";
  const comparisons = (Object.keys(operators) as TableFormatRule["operator"][])
    .filter(op => op === "eq" || op === "neq" || (op === "contains" ? field.type === "text" : numeric || field.type === "date"))
    .map(value => ({ value, label: operators[value] }));
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] items-end gap-3 rounded-lg bg-app-page p-3">
    {select("判断字段", rule.field, fields.map(f => ({ label: f.label, value: f.key })), key => {
      const next = fields.find(f => f.key === key)!;
      change({ ...rule, field: key, operator: "eq", value: next.options?.[0] ?? "" });
    })}
    {select("条件", rule.operator, comparisons, operator => change({ ...rule, operator }))}
    {field.options ? select("比较值", String(rule.value), field.options.map(value => ({ label: value, value })),
      value => change({ ...rule, value })) :
      <label className={box}><span>比较值</span>
        {numeric ? <InputNumber<number> className="w-full" aria-label="比较值" value={rule.value === "" ? null : Number(rule.value)}
          onChange={value => change({ ...rule, value: value ?? "" })} /> :
          <Input type={field.type === "date" ? "datetime-local" : "text"} aria-label="比较值" value={rule.value}
            onChange={e => change({ ...rule, value: e.target.value })} />}
      </label>}
    {select("高亮范围", rule.target ?? "cell", [{ label: "当前单元格", value: "cell" }, { label: "整行业务列", value: "row" }],
      target => change({ ...rule, target }))}
    <div className="flex gap-3">
      <div className={box}><label htmlFor={id + "fg"}>文字</label>
        <IconColorPicker id={id + "fg"} value={rule.color!} onCommit={color => change({ ...rule, color })} /></div>
      <div className={box}><label htmlFor={id + "bg"}>底色</label>
        <IconColorPicker id={id + "bg"} value={rule.backgroundColor!} onCommit={backgroundColor => change({ ...rule, backgroundColor })} /></div>
    </div>
    <Button onClick={remove}>移除规则</Button>
  </div>;
}

export function AnalysisSettings({ sceneKey, options, onChange, availableFields }: {
  sceneKey: SceneKey;
  availableFields: TableField[];
  options: AnalysisOptions;
  onChange: (options: AnalysisOptions) => void;
}) {
  const { fields } = scenes[sceneKey];
  const { summary, rules } = options;
  const metrics = availableFields.filter(f => f.key !== "id" && (f.type === "number" || f.type === "money"));
  const update = (patch: Partial<AnalysisOptions>) => onChange({ ...options, ...patch });
  return <section className="grid gap-3 rounded-lg border border-app-border p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="text-sm text-app-heading">行详情、排序与数据分析</strong>
      <Button type="link" size="small" onClick={() => onChange(analysisPresets[sceneKey])}>恢复本分类预设</Button>
    </div>
    <div className={checkGroup}>
      <Checkbox checked={options.expand} onChange={e => update({ expand: e.target.checked })}>行展开</Checkbox>
      <Checkbox disabled={!options.expand} checked={options.expansionMode === "single"}
        onChange={e => update({ expansionMode: e.target.checked ? "single" : "multiple" })}>只展开一行</Checkbox>
      <Checkbox checked={options.allowMultiSort} onChange={e => update({ allowMultiSort: e.target.checked })}>多字段排序</Checkbox>
      <Checkbox checked={options.showSummary} onChange={e => update({ showSummary: e.target.checked })}>数据合计</Checkbox>
      <Checkbox checked={options.highlight} onChange={e => update({ highlight: e.target.checked })}>条件格式</Checkbox>
    </div>
    {options.showSummary && <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-t border-app-divider pt-3">
      <div className={checkGroup + " w-full"}>
        <Checkbox checked={!!summary.allowToggle} onChange={e => update({
          summary: { ...summary, allowToggle: e.target.checked },
        })}>允许用户开关合计</Checkbox>
        {summary.allowToggle && <Checkbox checked={summary.defaultEnabled !== false} onChange={e => update({
          summary: { ...summary, defaultEnabled: e.target.checked },
        })}>默认开启合计</Checkbox>}
      </div>
      <div className="w-full sm:w-52">{select("合计范围", summary.scope, [
        { value: "both", label: "当前页与全部筛选结果" }, { value: "page", label: "仅当前页" }, { value: "filtered", label: "仅全部筛选结果" },
      ], scope => update({ summary: { ...summary, scope } }))}</div>
      {sceneKey !== "finance" && <div className="w-full sm:w-44">{select("分组合计", summary.groupBy ?? "", [
        { value: "", label: "不分组" }, ...fields.filter(f => f.type === "select" || f.key === scenes[sceneKey].scopeKey)
          .map(f => ({ value: f.key, label: f.label })),
      ], key => update({ summary: { ...summary, groupBy: key || undefined } }))}</div>}
      <div className={box}><span>合计指标</span><div className={checkGroup + " min-h-8"}>
        <span>记录条数</span>
        {metrics.map(f => <Checkbox key={f.key} checked={summary.fields.includes(f.key)} onChange={e => update({
          summary: { ...summary, fields: e.target.checked ? [...summary.fields, f.key] : summary.fields.filter(key => key !== f.key) },
        })}>{f.label}</Checkbox>)}
      </div></div>
      {sceneKey === "finance" && <small className="text-app-secondary">按币种分别统计原币发生额，收支均以正数累加。</small>}
    </div>}
    {options.highlight && <div className="grid gap-2 border-t border-app-divider pt-3">
      <div className={checkGroup}>
        <Button size="small" onClick={() => update({ rules: [...rules, highlight("state", fields.find(f => f.key === "state")!.options![0])] })}>添加条件</Button>
        <small className="text-app-secondary">单元格优先于整行。相同范围内，先匹配的规则生效。</small>
      </div>
      {rules.map((rule, i) => <FormatEditor key={i} fields={fields} rule={rule}
        change={next => update({ rules: rules.map((r, j) => i === j ? next : r) })}
        remove={() => update({ rules: rules.filter((_, j) => i !== j) })} />)}
    </div>}
  </section>;
}
