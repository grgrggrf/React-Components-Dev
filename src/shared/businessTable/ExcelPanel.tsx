import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";
import { printTable, makePdf } from "./tableDocument";
import { TableModal } from "./RecordDialog";
import { fileBase, makeWorkbook, withId, type Preview } from "./spreadsheet";
import type { DuplicatePolicy, TableExcelOptions, TableField, TablePermissions, TableQuery, TableRecord, TableSource } from "./types";
import ImportPanel from "./ImportPanel";
import "./transfer.css";

type Mode = "import" | "export" | "tasks" | "closed";
interface Props {
  mode: Mode;
  setMode: (mode: Mode) => void;
  fields: TableField[];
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

export default function ExcelPanel({ mode, setMode, fields, rows, filtered, selected, title, options = {}, canEdit,
  onImport, source, query, permissions, filteredCount, validate }: Props) {
  const [scope, setScope] = useState<"filtered" | "selected">("filtered");
  const [draftName, setName] = useState<string>();
  const name = draftName ?? (options.fileName || title + "-记录");
  const schema = withId(fields);
  const [draftFields, setChosen] = useState<Set<string>>();
  const chosen = draftFields ?? new Set(options.exportFields ?? schema.map(f => f.key));
  const columns = schema.filter(field => chosen.has(field.key));
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notice, setNotice] = useState("");
  const [running, setRunning] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const center = options.taskCenter !== false;
  const legacy = !!source && !source.exportFile;
  const count = scope === "selected" ? selected.length : filteredCount;
  const records = scope === "selected" ? selected : filtered;
  const filename = fileBase(name || title);
  const invalid = !count || (!legacy && !columns.length) || (!source && records.length !== count);
  const large = center && count >= (options.backgroundThreshold ?? 1000);
  function close() {
    setMode("closed");
    setName(undefined); setChosen(undefined); setScope("filtered"); setNotice("");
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
      let blob: Blob | undefined;
      if (source) {
        const { keyword, status, scope: category, filters, sort, thenBy } = query;
        const conditions = { keyword, status, scope: category, filters, sort, thenBy };
        const ids = scope === "selected" ? selected.map(r => r.id) : undefined;
        if (source.exportFile) {
          blob = await source.exportFile(conditions, ids, {
            format, fileName, fields: columns.map(f => f.key), signal, onProgress: progress,
          });
        } else if (source.exportExcel) await source.exportExcel(conditions, ids, permissions);
        else throw new Error("未配置导出接口");
      } else if (format === "pdf") {
        blob = await makePdf(filename, columns, records, { signal, progress });
      } else blob = await makeWorkbook(columns, records, { signal, progress });
      signal.throwIfAborted();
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
  if (mode === "closed") return null;
  if (mode === "import") return <ImportPanel title={title} fields={fields} options={options}
    existing={rows} sample={filtered[0]} source={source} canEdit={canEdit} validate={validate} close={close} commit={onImport} />;

  if (mode === "tasks") return <TableModal title="下载任务" onClose={close}>
    <div className="bt-transfer">
      <p className="bt-dialog-note">{jobs.length ? "保留本次会话最近 5 个任务，关闭此窗口不会中断生成。" : "暂无下载任务"}</p>
      {jobs.map((job, i) => <article className="bt-job" key={i}>
        <strong>{job.name}</strong>
        <span>{job.count} 条 · {job.cancelled ? "已取消" : job.error || (job.percent === 100 ? "已完成" : "生成中 " + job.percent + "%")}</span>
        {i === 0 && running && <><progress value={job.percent} max={100} />
          <button type="button" onClick={cancel}>取消任务</button></>}
        {job.blob && <button type="button" onClick={() => downloadBlob(job.blob!, job.name)}>下载文件</button>}
      </article>)}
      <div className="bt-dialog-actions">
        {!!jobs.length && <button type="button" onClick={() => setJobs(running ? jobs.slice(0, 1) : [])}>清理已结束任务</button>}
        <button type="button" className="bt-dialog-primary" onClick={close}>关闭</button>
      </div>
    </div>
  </TableModal>;

  return <TableModal title={title + " · 导出 Excel"} onClose={() => { if (!center && running && !legacy) cancel(); close(); }} busy={running && legacy}>
    <div className="bt-transfer">
      <fieldset className="bt-export-scope" disabled={running}>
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
      </> : <p className="bt-dialog-note">文件名称、字段和进度由原有导出接口管理。</p>}
      {large && !legacy && <p className="bt-dialog-note">达到后台导出阈值，将转入下载任务。</p>}
      {running && !legacy && <div role="status">正在生成 · {jobs[0]?.percent}%<progress value={jobs[0]?.percent ?? 0} max={100} /></div>}
      {notice && <p className="bt-dialog-note" role="status">{notice}</p>}
      <div className="bt-dialog-actions">
        <button type="button" disabled={running && (legacy || !center)} onClick={close}>关闭</button>
        {running && !legacy && <button type="button" onClick={cancel}>取消导出</button>}
        {center && !legacy && !large && <button type="button" disabled={invalid || running} onClick={() => void start("xlsx", true)}>后台导出</button>}
        {options.pdf !== false && !legacy && <>
          {records.length === count && <button type="button" disabled={invalid || running} onClick={() => {
            try { printTable(filename, columns, records); } catch (e) { setNotice(e instanceof Error ? e.message : "打开预览失败"); }
          }}>打印预览</button>}
          <button type="button" disabled={invalid || running} onClick={() => void start("pdf", large)}>导出 PDF</button>
        </>}
        <button type="button" className="bt-dialog-primary" disabled={invalid || running} onClick={() => void start("xlsx", large && !legacy)}>导出 .xlsx</button>
      </div>
    </div>
  </TableModal>;
}
