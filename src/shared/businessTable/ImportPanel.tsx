import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";
import { TableModal } from "./RecordDialog";
import { checkSheet, fileBase, issueBook, makeWorkbook, mappingError, matchHeaders, readWorkbook, withId } from "./spreadsheet";
import type { Preview, SheetData, Work } from "./spreadsheet";
import type { DuplicatePolicy, TableExcelOptions, TableField, TableRecord, TableSource } from "./types";

interface Props {
  title: string;
  fields: TableField[];
  options: TableExcelOptions;
  existing: TableRecord[];
  sample?: TableRecord;
  source?: TableSource;
  canEdit: boolean;
  validate?: (row: TableRecord) => string;
  close: () => void;
  commit: (preview: Preview, policy: DuplicatePolicy) => Promise<void>;
}

export default function ImportPanel({ title, fields, options, existing, sample, source, canEdit, validate, close, commit }: Props) {
  const schema = withId(fields).filter(f => f.key === "id" || (!f.derive && !f.readonly));
  const canReplace = canEdit && (!source || !!(source.inspectImport && source.importExcel));
  const [policy, setPolicy] = useState<DuplicatePolicy>(options.duplicatePolicy === "overwrite" && !canReplace ? "skip" : options.duplicatePolicy ?? "skip");
  const [fileName, setFileName] = useState("");
  const [sheet, setSheet] = useState<SheetData>();
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<Preview>();
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const active = useRef<AbortController | null>(null);
  const submitting = useRef(false);
  const limit = Math.max(1, Math.min(100000, Math.floor(options.maxImportRows ?? 5000)));
  const maxMB = Math.max(0.1, Math.min(50, options.maxImportMB ?? 5));
  const problem = sheet ? mappingError(schema, mapping) : "";
  const working = !!step || saving;
  useEffect(() => () => active.current?.abort(), []);

  async function run(label: string, task: (work: Work) => Promise<void>) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setError(""); setStep(label); setProgress(0);
    try {
      await task({ signal: controller.signal, progress: setProgress });
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "处理失败");
    } finally {
      if (active.current === controller) { setStep(""); active.current = null; }
    }
  }
  async function inspect(data: SheetData, map: Record<string, number>, strategy: DuplicatePolicy, work: Work) {
    setPreview(undefined);
    if (mappingError(schema, map)) return;
    setStep("校验数据"); setProgress(0);
    const result = await checkSheet(data, schema, map, strategy, existing, work, validate, source);
    if (!work.signal.aborted) setPreview(result);
  }
  function pick(file: File) {
    setFileName(file.name); setSheet(undefined); setPreview(undefined); setMapping({});
    void run("读取 Excel", async work => {
      const data = await readWorkbook(file, maxMB, limit, work);
      if (work.signal.aborted) return;
      const map = matchHeaders(schema, data.headers);
      setSheet(data); setMapping(map);
      await inspect(data, map, policy, work);
    });
  }
  function update(map: Record<string, number>, strategy: DuplicatePolicy) {
    setPolicy(strategy); setMapping(map);
    if (sheet) void run("校验数据", work => inspect(sheet, map, strategy, work));
  }
  async function save() {
    if (!preview || preview.blocked || submitting.current || working || !preview.valid.length) return;
    submitting.current = true; setSaving(true); setError("");
    try { await commit(preview, policy); }
    catch (e) { setError(e instanceof Error ? e.message : "写入失败，请重新校验"); }
    finally { submitting.current = false; setSaving(false); }
  }
  const sampleFields = schema.filter(f => f.key !== "id" && !f.hidden).slice(0, 2);
  return <TableModal title={title + " · 导入 Excel"} onClose={close} busy={saving}>
    <div className="bt-transfer">
      <div className="bt-file-tools">
        <label className="bt-file-picker">选择 Excel 文件<input type="file" accept=".xlsx" disabled={working}
          onChange={event => {
            const file = event.target.files?.[0]; event.target.value = "";
            if (file) pick(file);
          }} /></label>
        <span className="bt-selected-file">{fileName || "未选择文件"}</span>
        <button type="button" disabled={working} onClick={() => void run("生成模板", async work => {
          const blob = await makeWorkbook(schema, sample ? [sample] : [], work, { template: true });
          if (!work.signal.aborted) downloadBlob(blob, fileBase(title) + "-导入模板.xlsx");
        })}>下载导入模板</button>
      </div>
      <p className="bt-dialog-note">读取首个工作表，首行为列标题。最多 {maxMB} MB、{limit} 行，支持 .xlsx。</p>
      <label>重复编号处理
        <select value={policy} disabled={working} onChange={e => update(mapping, e.target.value as DuplicatePolicy)}>
          <option value="skip">跳过重复记录</option>
          <option value="overwrite" disabled={!canReplace}>覆盖已有记录</option>
          <option value="abort">终止整批导入</option>
        </select>
      </label>
      {policy === "overwrite" && <p className="bt-dialog-note">同编号保留最后一条有效记录。已映射列的空值也会写入，未映射列保持原值。</p>}
      {source && !source.inspectImport && <p className="bt-dialog-note">仅能预检已加载的编号，全库查重由服务端执行。</p>}
      {sheet && options.manualMapping !== false && <details key={fileName} open={!!problem || undefined}>
        <summary>字段映射 · {schema.filter(f => mapping[f.key] >= 0).length} / {schema.length}</summary>
        <div className="bt-map">{schema.map(f => <label key={f.key}>
          {f.label}{f.required || f.key === "id" ? " *" : ""}
          <select aria-label={"映射" + f.label} disabled={working} value={mapping[f.key] ?? -1}
            onChange={e => update({ ...mapping, [f.key]: Number(e.target.value) }, policy)}>
            <option value={-1}>不导入</option>
            {sheet.headers.map((header, index) => <option key={index} value={index}>{index + 1} · {header}</option>)}
          </select>
        </label>)}</div>
      </details>}
      {problem && <p role="alert" className="bt-dialog-error">{problem}{options.manualMapping === false && "，请使用当前模板"}</p>}
      {step && <div role="status">{step} · {progress}%<progress value={progress} max={100} /></div>}
      {preview && <section className="bt-excel-preview" aria-label="导入预览">
        <strong role="status">{sheet?.name} · 新增 {preview.valid.length - preview.overwriteIds.length} 条 · 覆盖 {preview.overwriteIds.length} 条 · 跳过 {preview.issues.length} 条</strong>
        {preview.blocked && <p className="bt-dialog-error" role="alert">发现重复编号，整批导入已终止。请修改文件或选择其他处理方式。</p>}
        {!!preview.valid.length && <div className="bt-preview-scroll"><table>
          <caption>有效行预览（前 {Math.min(5, preview.valid.length)} 条）</caption>
          <thead><tr><th>{schema.find(f => f.key === "id")?.label}</th>{sampleFields.map(f => <th key={f.key}>{f.label}</th>)}</tr></thead>
          <tbody>{preview.valid.slice(0, 5).map(row => <tr key={row.id}>
            <td>{row.id}</td>{sampleFields.map(f => <td key={f.key}>{row.values[f.key] ?? "—"}</td>)}
          </tr>)}</tbody>
        </table></div>}
        {!!preview.issues.length && <details open className="bt-excel-issues">
          <summary>跳过原因（{preview.issues.length} 条，显示前 50 条）</summary>
          <ol>{preview.issues.slice(0, 50).map(issue => <li key={issue.line}>第 {issue.line} 行 · {issue.message}</li>)}</ol>
          {sheet && options.failureReport !== false && <button type="button" disabled={working} onClick={() => void run("生成失败清单", async work => {
            const blob = await issueBook(sheet, preview.issues, work);
            if (!work.signal.aborted) downloadBlob(blob, fileBase(title) + "-导入失败.xlsx");
          })}>下载失败清单</button>}
        </details>}
      </section>}
      {saving && <p role="status">正在提交，写入期间请勿关闭</p>}
      {error && <p className="bt-dialog-error" role="alert">{error}</p>}
      <div className="bt-dialog-actions">
        {step && <button type="button" onClick={() => { active.current?.abort(); setStep(""); }}>取消处理</button>}
        {sheet && !working && <button type="button" onClick={() => update(mapping, policy)}>重新校验</button>}
        <button type="button" disabled={saving} onClick={close}>关闭</button>
        <button type="button" className="bt-dialog-primary" disabled={working || !preview?.valid.length || preview.blocked}
          onClick={() => void save()}>{preview?.overwriteIds.length ? "确认导入并覆盖" : "确认导入有效行"}</button>
      </div>
    </div>
  </TableModal>;
}
