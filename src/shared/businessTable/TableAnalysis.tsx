import { useId, useMemo } from "react";
import { displayValue, summarize, summaryFields } from "./analysis";
import { fieldValue } from "./model";
import type { TableField, TableRecord, TableSort, TableSummary, TableSummaryGroup } from "./types";

export function RowDetails({ fields, row }: { fields: TableField[]; row: TableRecord }) {
  return <dl className="bt-row-details" aria-label={row.id + " 的展开详情"}>
    {Object.entries(row.details ?? {}).map(([label, value]) =>
      <div key={"extra:" + label}><dt>{label}</dt><dd>{value}</dd></div>)}
    {fields.filter(f => !f.hidden).map(f => <div key={f.key}>
      <dt>{f.label}</dt><dd>{displayValue(f, fieldValue(row, f))}</dd>
    </div>)}
  </dl>;
}

interface SortProps {
  fields: TableField[];
  sorts: TableSort[];
  onChange: (next: TableSort[]) => void;
}

export function SortSettings({ fields, sorts, onChange }: SortProps) {
  const id = useId();
  const available = fields.filter(field => !field.hidden && !sorts.some(s => s.key === field.key));
  function move(index: number, delta: number) {
    const next = sorts.slice();
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  }
  return <section className="bt-columns bt-sort" aria-labelledby={id}>
    <div className="bt-actions">
      <strong id={id}>排序优先级</strong>
      <select value="" aria-label="添加排序字段" disabled={!available.length} onChange={e => {
        if (e.target.value) onChange([...sorts, { key: e.target.value, direction: "asc" }]);
      }}>
        <option value="">{available.length ? "添加排序字段" : "已添加全部字段"}</option>
        {available.map(field => <option key={field.key} value={field.key}>{field.label}</option>)}
      </select>
      {!!sorts.length && <button type="button" onClick={() => onChange([])}>清空排序</button>}
    </div>
    <small>上一项相同时，再按下一项排序。点击表头可单独按该列排序。</small>
    {sorts.map((sort, i) => {
      const label = fields.find(field => field.key === sort.key)?.label ?? sort.key;
      return <div key={sort.key} className="bt-actions">
        <span>{i + 1}. {label}</span>
        <select aria-label={label + "排序方向"} value={sort.direction} onChange={e => {
          const next = sorts.slice();
          next[i] = { ...sort, direction: e.target.value === "asc" ? "asc" : "desc" };
          onChange(next);
        }}><option value="asc">升序 ↑</option><option value="desc">降序 ↓</option></select>
        <button type="button" disabled={!i} aria-label={"上移" + label} onClick={() => move(i, -1)}>上移</button>
        <button type="button" disabled={i === sorts.length - 1} aria-label={"下移" + label} onClick={() => move(i, 1)}>下移</button>
        <button type="button" aria-label={"移除" + label} onClick={() => onChange(sorts.filter(s => s !== sort))}>移除</button>
      </div>;
    })}
  </section>;
}

interface TotalsProps {
  virtual?: boolean;
  config: TableSummary;
  fields: TableField[];
  page: TableRecord[];
  matched: TableRecord[];
  remote: boolean;
  serverGroups?: TableSummaryGroup[];
}

export function TableTotals({ config, fields, page, matched, remote, serverGroups, virtual }: TotalsProps) {
  const metrics = summaryFields(fields, config);
  const pageGroups = useMemo(() => config.scope === "filtered" ? [] : summarize(page, fields, config),
    [page, fields, config]);
  const groups = useMemo(() => config.scope === "page" ? [] : remote ? serverGroups : summarize(matched, fields, config),
    [remote, serverGroups, matched, fields, config]);
  function totals(label: string, items?: TableSummaryGroup[], fromServer = false) {
    return <div className="bt-total-line">
      <strong>{label}</strong>
      {!items?.length ? <small>{fromServer ? "服务端未返回筛选合计" : "暂无可用合计"}</small> :
        <div>{items.map(({ group, count, sums }, i) => <div key={i}>
          {config.groupBy && <b>{group || "未分类"}</b>}
          <span>{count} 条</span>
          {metrics.map(field => <span key={field.key}>{field.label}
            <b>{Number.isFinite(sums?.[field.key]) ? displayValue(field, sums[field.key]) : "—"}</b>
          </span>)}
        </div>)}</div>}
    </div>;
  }
  return <section className="bt-totals" aria-label="数据合计">
    {config.scope !== "filtered" && (!virtual || remote || config.scope === "page") && totals(virtual ? "已加载合计" : "当前页合计", pageGroups)}
    {config.scope !== "page" && totals("筛选结果合计", groups, remote)}
  </section>;
}
