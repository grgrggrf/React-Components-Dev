import { useRequest } from "../network/context";
import { useEffect, useMemo, useRef, useState } from "react";
import { displayValue, summarize } from "./analysis";
import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";
import { printTable, makePdf } from "./tableDocument";
import { TableModal } from "./RecordDialog";
import { fileBase, makeWorkbook, withId, type Preview } from "./spreadsheet";
import type { DuplicatePolicy, TableExcelOptions, TableField, TablePermissions, TableQuery, TableRecord, TableSource } from "./types";
import ImportPanel from "./ImportPanel";
import ExcelPreview from "./ExcelPreview";
import "./transfer.css";

type Mode = "import" | "export" | "tasks" | "closed";
interface Props {
  authority?: import("./useGovernance").TableAuthority;
  mode: Mode;
  setMode: (mode: Mode) => void;
  inline?: {
    id: string;
    selectedOnly: boolean;
    select: (selected: boolean) => void;
    close: () => void;
    message?: string;
  };
  fields: TableField[];
  previewFields: TableField[];
  pendingEdits: boolean;
  rows: TableRecord[];
  filtered: TableRecord[];
  selected: TableRecord[];
  title: string;
  onImport: (preview: Preview, policy: DuplicatePolicy) => Promise<void>;
  options?: TableExcelOptions;
  canEdit: boolean;
  source?: TableSource;
  query: TableQuery;
  permissions?: TablePermissions;
  filteredCount: number;
  filteredOffset: number;
  validate?: (record: TableRecord) => string;
}

interface Job {
  name: string;
  count: number;
  percent: number;
  error?: string;
  blob?: Blob;
  cancelled?: boolean;
}

export default function ExcelPanel({ mode, setMode, inline, fields, previewFields, pendingEdits, rows, filtered, selected, title, options = {}, canEdit,
  onImport, source, query, permissions, filteredCount, filteredOffset, validate, authority }: Props) {
  const [draftScope, setScope] = useState<"filtered" | "selected">();
  const scope = draftScope ?? (inline?.selectedOnly ? "selected" : "filtered");
  const [draftName, setName] = useState<string>();
  const name = draftName ?? (options.fileName || title + "-记录");
  const exportFields = authority?.exportAccess.fields ?? fields;
  const schema = useMemo(() => withId(exportFields), [exportFields]);
  const [draftFields, setChosen] = useState<Set<string>>();
  const chosen = useMemo(() => draftFields ?? new Set(options.exportFields ?? schema.map(f => f.key)),
    [draftFields, options.exportFields, schema]);
  const columns = useMemo(() => schema.filter(field => chosen.has(field.key)), [schema, chosen]);
  const [draftEnabled, setEnabled] = useState<boolean>();
  const [draftStyled, setStyled] = useState<boolean>();
  const styled = draftStyled ?? options.styleTotals ?? false;
  const [draftTotals, setTotals] = useState<string[]>();
  const groupBy = options.totalGroupBy;
  const groupField = schema.find(field => field.key === groupBy);
  const canGroup = !groupBy || (!!groupField && chosen.has(groupBy)
    && (authority?.exportAccess.clear(groupBy) ?? previewFields.some(f => f.key === groupBy)));
  const includeTotals = columns.length > 0 && canGroup && (draftEnabled ?? options.includeTotals ?? false);
  const metrics = useMemo(() => columns.filter(f => f.key !== "id" && !f.redactOtherRows
    && (f.type === "number" || f.type === "money")), [columns]);
  const totalKeys = useMemo(() => metrics.filter(f => (draftTotals ?? options.totalFields)?.includes(f.key)).map(f => f.key),
    [metrics, draftTotals, options.totalFields]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notice, setNotice] = useState("");
  const [running, setRunning] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const center = options.taskCenter !== false;
  const run = useRequest();
  const legacy = !!source && !source.exportFile;
  const count = scope === "selected" ? selected.length : filteredCount;
  const selection = scope === "selected" ? selected : filtered;
  const previewing = mode === "export" || (!!inline && !inline.message);
  const preview = useMemo(() => {
    // 仅获准导出的原文不在界面预览。服务端分页也不能用当前已加载页替代全部数据。
    if (!previewing || !includeTotals || source || !count || selection.length !== count) return;
    if (groupBy && !previewFields.some(f => f.key === groupBy)) return;
    return summarize(selection, previewFields, { scope: "filtered", fields: totalKeys, groupBy });
  }, [previewing, includeTotals, source, count, selection, previewFields, totalKeys, groupBy]);
  function exportRows() {
    authority?.assertFresh();
    if (!authority || source) return selection;
    const originals = new Map(rows.map(r => [r.id, r]));
    return selection.map(r => authority!.exportAccess.project(originals.get(r.id) ?? r));
  }
  const filename = fileBase(name || title);
  const invalid = pendingEdits || !count || (!legacy && !columns.length) || (!source && selection.length !== count);
  const large = center && count >= (options.backgroundThreshold ?? 1000);
  function close() {
    setMode("closed");
    setEnabled(undefined); setStyled(undefined); setTotals(undefined);
    setName(undefined); setChosen(undefined); setScope(undefined); setNotice("");
  }

  function cancel() {
    controller.current?.abort();
    controller.current = null;
    setRunning(false);
    setJobs(list => list.map((job, i) => i ? job : { ...job, cancelled: true }));
    setNotice("已取消导出");
  }
  async function start(format: "xlsx" | "pdf", background: boolean) {
    if (controller.current || invalid) return;
    const control = new AbortController();
    const { signal } = control;
    controller.current = control;
    const fileName = filename + "." + format;
    const job = { name: fileName, count, percent: 0 };
    setJobs(list => [job, ...list.slice(0, center ? 4 : 0)]);
    setRunning(true); setNotice("");
    if (background) setMode("tasks");
    let last = 0;
    function patch(value: Partial<Job>) {
      if (!signal.aborted) setJobs(list => list.map((item, i) => i ? item : { ...item, ...value }));
    }
    function progress(n: number) {
      const percent = Math.min(99, Math.floor(n));
      if (percent > last) { last = percent; patch({ percent }); }
    }
    try {
      const records = exportRows();
      const totals = format === "xlsx" && includeTotals ? { fields: totalKeys, groupBy, styled } : undefined;
      let blob: Blob | undefined;
      if (source) {
        const { keyword, status, scope: category, filters, sort, thenBy } = query;
        const conditions = { keyword, status, scope: category, filters, sort, thenBy };
        const ids = scope === "selected" ? selected.map(r => r.id) : undefined;
        if (source.exportFile) {
          blob = await run("导出文件", s => source.exportFile!(conditions, ids, {
            format, fileName, fields: columns.map(f => f.key), signal:s, onProgress: progress,
            ...(totals && { totals }),
          }), {signal, timeoutMs:120000});
        } else if (source.exportExcel) await run("导出文件", () => source.exportExcel!(conditions, ids, permissions), {signal, timeoutMs:120000});
        else throw new Error("未配置导出接口");
      } else if (format === "pdf") {
        blob = await run("导出文件", s => makePdf(filename, columns, records, { signal:s, progress }), {signal, timeoutMs:120000});
      } else blob = await run("导出文件", s => makeWorkbook(columns, records, { signal:s, progress }, { totals }), {signal, timeoutMs:120000});
      signal.throwIfAborted();
      authority?.assertFresh();
      if (blob && !background) downloadBlob(blob, fileName);
      patch({ percent: 100, blob: center ? blob : undefined });
      setNotice(background ? "文件已就绪，可在下载任务中获取" : "已导出 " + count + " 条记录");
    } catch (e) {
      if (signal.aborted) return;
      const message = e instanceof Error ? e.message : "导出失败";
      patch({ error: message }); setNotice(message);
    } finally {
      if (controller.current === control) { controller.current = null; setRunning(false); }
    }
  }
  if (mode === "closed" && !inline) return null;
  const sheet = <ExcelPreview key={scope} columns={columns} readable={previewFields} rows={selection} count={count}
    project={authority?.exportAccess.project} offset={scope === "filtered" ? filteredOffset : 0}
    totals={includeTotals ? totalKeys : undefined} groups={preview} styled={styled} remote={!!source} />;
  const inlinePreview = inline && <section id={inline.id} className="bt-inline-preview" aria-label="表格下方的 Excel 预览">
    <div className="bt-actions">
      <label><input type="checkbox" checked={inline.selectedOnly} disabled={!selected.length && !inline.selectedOnly}
        onChange={event => inline.select(event.target.checked)} /> 仅看已勾选记录（{selected.length} 条）</label>
      {pendingEdits && <small role="status">预览含未保存修改，保存或放弃修改后可导出。</small>}
      <button type="button" disabled={!!inline.message || !count} onClick={() => setMode("export")}>导出设置</button>
      <button type="button" onClick={inline.close}>收起预览</button>
    </div>
    {inline.message ? <small role="status">{inline.message}</small>
      : inline.selectedOnly && !selected.length
        ? <small role="status">请在表格中勾选记录，或取消「仅看已勾选记录」以预览全部筛选结果。</small>
        : sheet}
  </section>;
  if (mode === "closed") return inlinePreview;
  if (mode === "import") return <>{inlinePreview}<ImportPanel title={title} fields={fields} options={options}
    existing={rows} sample={filtered[0]} source={source} canEdit={canEdit} validate={validate} close={close} commit={onImport} /></>;

  if (mode === "tasks") return <>{inlinePreview}<TableModal title="下载任务" onClose={close}>
    <div className="bt-transfer">
      <p className="bt-dialog-note">{jobs.length ? "保留本次会话最近 5 个任务，关闭此窗口不会中断生成。" : "暂无下载任务"}</p>
      {jobs.map((job, i) => <article className="bt-job" key={i}>
        <strong>{job.name}</strong>
        <span>{job.count} 条 · {job.cancelled ? "已取消" : job.error || (job.percent === 100 ? "已完成" : "生成中 " + job.percent + "%")}</span>
        {i === 0 && running && <><progress value={job.percent} max={100} />
          <button type="button" onClick={cancel}>取消任务</button></>}
        {job.blob && <button type="button" onClick={() => {
          try { authority?.assertFresh(); downloadBlob(job.blob!, job.name); }
          catch { setJobs([]); }
        }}>下载文件</button>}
      </article>)}
      <div className="bt-dialog-actions">
        {!!jobs.length && <button type="button" onClick={() => setJobs(running ? jobs.slice(0, 1) : [])}>清理已结束任务</button>}
        <button type="button" className="bt-dialog-primary" onClick={close}>关闭</button>
      </div>
    </div>
  </TableModal></>;

  return <>{inlinePreview}<TableModal title={title + " · 导出 Excel"} onClose={() => { if (!center && running && !legacy) cancel(); close(); }} busy={running && legacy}>
    <div className="bt-transfer">
      <fieldset className="bt-export-scope bt-export-range" disabled={running}>
        <legend>导出范围</legend>
        <label><input type="radio" name="bt-scope" checked={scope === "filtered"} onChange={() => setScope("filtered")} />当前筛选结果（{filteredCount} 条）</label>
        <label><input type="radio" name="bt-scope" disabled={!selected.length} checked={scope === "selected"} onChange={() => setScope("selected")} />已勾选记录（{selected.length} 条）</label>
      </fieldset>
      {!legacy ? <>
        <label>文件名称<input value={name} disabled={running} maxLength={120} placeholder={title} onChange={e => setName(e.target.value)} /></label>
        <details open><summary>导出字段 · {columns.length} / {schema.length}</summary>
          <div className="bt-columns">
            <button type="button" disabled={running} onClick={() => setChosen(new Set(schema.map(f => f.key)))}>全选字段</button>
            <button type="button" disabled={running} onClick={() => setChosen(new Set())}>清空字段</button>
          </div>
          <div className="bt-columns">{schema.map(f => <label key={f.key}>
            <input type="checkbox" checked={chosen.has(f.key)} disabled={running} onChange={e => {
              const next = new Set(chosen);
              if (e.target.checked) next.add(f.key); else next.delete(f.key);
              setChosen(next);
            }} />{f.label}
          </label>)}</div>
        </details>
        <fieldset className="bt-export-scope bt-export-totals" disabled={running}>
          <label><input type="checkbox" checked={includeTotals} disabled={!canGroup || !columns.length}
            onChange={e => setEnabled(e.target.checked)} /><strong>Excel 末尾添加合计行</strong>（含记录条数）</label>
          {!canGroup && <small>{groupField && !chosen.has(groupField.key) ? "请先勾选导出字段「" + groupField.label + "」，以便分组合计。"
            : "分组字段不可用，本次只导出明细。"}</small>}
          {includeTotals && <>
            <label><input type="checkbox" checked={styled} onChange={e => setStyled(e.target.checked)} />
              启用合计行样式<small>底色、加粗、行高和列宽</small>
            </label>
            {!!metrics.length && <div className="bt-columns" role="group" aria-label="Excel 求和字段">
              {metrics.map(field => <label key={field.key} title={field.label}>
                <input type="checkbox" checked={totalKeys.includes(field.key)} onChange={e => {
                  const keys = draftTotals ?? options.totalFields ?? [];
                  setTotals(e.target.checked ? [...keys, field.key] : keys.filter(key => key !== field.key));
                }} />{field.totalLabel || field.label + "合计"}
              </label>)}
            </div>}
            {groupField && <small>按{groupField.label}分别合计</small>}
            {source ? <small>由服务端按本次导出范围计算合计，请确认导出接口支持合计参数。</small>
              : preview && <div className="bt-totals-preview" aria-label="Excel 合计预览" aria-live="polite">
                {preview.map(({ group, count: size, sums }) => <div key={group ?? ""}>
                  {group && <strong>{group}</strong>}<span>共 {size} 条</span>
                  {metrics.filter(f => totalKeys.includes(f.key)).map(f => <span key={f.key}>
                    {f.totalLabel || f.label + "合计"} <b>{Number.isFinite(sums[f.key]) ? displayValue(f, sums[f.key]) : "仅导出"}</b>
                  </span>)}
                </div>)}
              </div>}
          </>}
        </fieldset>
        {sheet}
        {pendingEdits && <small role="status">当前为草稿预览。请先保存或放弃修改，再导出文件。</small>}
      </> : <p className="bt-dialog-note">文件名称、字段和进度由原有导出接口管理。</p>}
      {large && !legacy && <p className="bt-dialog-note">达到后台导出阈值，将转入下载任务。</p>}
      {running && !legacy && <div role="status">正在生成 · {jobs[0]?.percent}%<progress value={jobs[0]?.percent ?? 0} max={100} /></div>}
      {notice && <p className="bt-dialog-note" role="status">{notice}</p>}
      <div className="bt-dialog-actions">
        <button type="button" disabled={running && (legacy || !center)} onClick={close}>关闭</button>
        {running && !legacy && <button type="button" onClick={cancel}>取消导出</button>}
        {center && !legacy && !large && <button type="button" disabled={invalid || running} onClick={() => void start("xlsx", true)}>后台导出</button>}
        {options.pdf !== false && !legacy && <>
          {selection.length === count && <button type="button" disabled={invalid || running} onClick={() => {
            try { printTable(filename, columns, exportRows()); } catch (e) { setNotice(e instanceof Error ? e.message : "打开预览失败"); }
          }}>打印预览</button>}
          <button type="button" disabled={invalid || running} onClick={() => void start("pdf", large)}>导出 PDF</button>
        </>}
        <button type="button" className="bt-dialog-primary" disabled={invalid || running} onClick={() => void start("xlsx", large && !legacy)}>导出 .xlsx</button>
      </div>
    </div>
  </TableModal></>;
}
