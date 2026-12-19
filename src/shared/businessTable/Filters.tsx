import { useId, useRef, useState } from "react";
import { useDebouncedDraft } from "./useDebouncedDraft";
import type { FieldFilter, TableField, TableQuery } from "./types";
import { attachmentFilterKey, rangeError } from "./model";

interface Props {
  fields: TableField[];
  query: TableQuery;
  statusField?: TableField;
  scopeField?: TableField;
  scopes: string[];
  statuses: string[];
  counts?: Record<string, number>;
  attachments: boolean;
  change: (patch: Partial<TableQuery>) => void;
  reset: () => void;
}

function SearchField({ label, placeholder, value, commit }: {
  label: string; placeholder?: string; value: string; commit: (next: string) => void;
}) {
  const composing = useRef(false);
  const { current, update, flush, cancel } = useDebouncedDraft(value, next => {
    if (next !== value) commit(next);
  }, 220);
  return <input type="search" aria-label={label} placeholder={placeholder} value={current}
    onCompositionStart={() => { composing.current = true; cancel(); }}
    onCompositionEnd={event => { composing.current = false; update(event.currentTarget.value); }}
    onChange={event => {
      const next = event.currentTarget.value;
      update(next, composing.current);
      if (!next && !composing.current) flush();
    }}
    onBlur={flush}
    onKeyDown={event => { if (event.key === "Enter" && !composing.current && !event.nativeEvent.isComposing) flush(); }} />;
}

export function Filters({ fields, query, statusField, scopeField, scopes, statuses, counts, attachments, change, reset }: Props) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const options = fields.filter(f => f !== scopeField && f !== statusField);
  if (attachments) options.push({ key: attachmentFilterKey, label: "附件名称", type: "text" });
  function setRule(key: string, patch: FieldFilter | null) {
    const next = { ...query.filters };
    const value = patch ? { ...next[key], ...patch } : {};
    if (Object.values(value).some(Boolean)) next[key] = value;
    else delete next[key];
    change({ filters: next });
  }
  const chips = options.flatMap(f => {
    const rule = query.filters[f.key];
    if (!rule) return [];
    const label = rule.text || [rule.min && "≥ " + rule.min, rule.max && "≤ " + rule.max].filter(Boolean).join("、");
    return [{ label: f.label + " · " + label, clear: () => setRule(f.key, null) }];
  });
  if (query.keyword) chips.unshift({ label: "关键词 · " + query.keyword, clear: () => change({ keyword: "" }) });
  if (query.scope) chips.push({ label: query.scope, clear: () => change({ scope: "" }) });
  if (query.status) chips.push({ label: query.status, clear: () => change({ status: "" }) });
  return <>
    {statusField && <nav className="bt-status" aria-label={statusField.label}>{["", ...statuses].map(s =>
      <button key={s} type="button" aria-pressed={query.status === s} onClick={() => change({ status: s })}>{s || "全部"}{counts && <small> {counts[s] ?? 0}</small>}</button>)}</nav>}
    <div className="bt-tools">
      <SearchField label="搜索记录" placeholder="搜索编号、名称或关键词" value={query.keyword} commit={keyword => change({ keyword })} />
      {scopeField && <label>{scopeField.label} <select value={query.scope} onChange={e => change({ scope: e.target.value })}>
        <option value="">全部</option>{scopes.map(value => <option key={value}>{value}</option>)}</select></label>}
      <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>多条件筛选</button>
    </div>
    {expanded && <div className="bt-filter-grid" id={id}>{options.map(field => {
      const rule = query.filters[field.key] || {};
      const range = ["date", "number", "money"].includes(field.type);
      return <fieldset key={field.key}><legend>{field.label}</legend>
        {range ? <RangeInputs field={field} value={rule} set={patch => setRule(field.key, patch)} />
          : field.type === "select" ? <select aria-label={field.label} value={rule.text || ""} onChange={e => setRule(field.key, { text: e.target.value })}>
            <option value="">全部</option>{field.options?.map(v => <option key={v}>{v}</option>)}</select>
            : <SearchField label={field.label} value={rule.text || ""} commit={text => setRule(field.key, { text })} />}
      </fieldset>;
    })}</div>}
    {!!chips.length && <div className="bt-chips">{chips.map(chip => <button key={chip.label} type="button" onClick={chip.clear} aria-label={"移除 " + chip.label}>{chip.label} ×</button>)}
      <button type="button" onClick={reset}>清空全部条件</button></div>}
  </>;
}

function RangeInputs({ field, value, set }: { field: TableField; value: FieldFilter; set: (patch: FieldFilter) => void }) {
  const [clock, setClock] = useState(false);
  const date = field.type === "date", precise = clock || (date && [value.min, value.max].some(v => v && v.length > 10));
  const error = rangeError(field, value);
  return <><div className="bt-range">{(["min", "max"] as const).map((bound, i) => {
    const hint = date ? (i ? "结束" : "开始") : (i ? "最高" : "最低");
    return <input key={bound} type={date ? (precise ? "datetime-local" : "date") : "number"} placeholder={hint}
      step={date ? undefined : "any"} aria-label={field.label + hint} aria-invalid={!!error}
      value={value[bound] || ""} onChange={e => set({ [bound]: e.target.value })} />;
  })}</div>{date && <label><input type="checkbox" checked={!!precise} onChange={e => {
    const on = e.target.checked; setClock(on);
    const convert = (s?: string, end?: boolean) => s ? s.slice(0, 10) + (on ? end ? "T23:59" : "T00:00" : "") : "";
    set({ min: convert(value.min), max: convert(value.max, true) });
  }} /> 精确到分钟</label>}</>;
}
