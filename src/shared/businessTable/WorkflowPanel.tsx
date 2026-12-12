import { useEffect, useState } from "react";
import { TableModal } from "./RecordDialog";
import type { TableAuditEntry, TableField, TableRecord, TableSource } from "./types";
import type { BatchReport } from "./workflow";
import "./workflow.css";

interface CommonProps {
  close: () => void;
  busy: boolean;
}
interface HistoryProps extends CommonProps {
  kind: "audit" | "trash";
  source?: TableSource;
  entries: TableAuditEntry[];
  deleted: TableRecord[];
  fields: TableField[];
  attachments: boolean;
  restore: (row: TableRecord) => Promise<void>;
}

function time(value?: string) {
  return value ? new Date(value).toLocaleString("zh-CN", { hour12: false }) : "—";
}

export function HistoryPanel({ kind, source, entries, deleted, fields, attachments, restore, busy, close }: HistoryProps) {
  const audit = kind === "audit";
  const [remote, setRemote] = useState<{ entries?: TableAuditEntry[]; deleted?: TableRecord[]; error?: string }>();
  const [revision, reload] = useState(0);
  const [filter, search] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const data = audit ? { entries: await source!.audit!(signal) } : { deleted: await source!.trash!(signal) };
        if (!signal.aborted) setRemote(data);
      } catch {
        if (!signal.aborted) setRemote({ error: "加载失败，请重试" });
      }
    }
    void load();
    return () => controller.abort();
  }, [source, audit, revision]);
  function retry() { setRemote(undefined); reload(n => n + 1); }
  const names = new Map(fields.map(f => [f.key, f.label]));
  if (attachments) names.set("__attachments", "附件数量");
  const data = audit ? (source ? remote?.entries ?? [] : entries) : (source ? remote?.deleted ?? [] : deleted);
  const matched = data.filter(item => item.id.toLowerCase().includes(filter.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(matched.length / 10));
  const current = Math.min(page, pages);
  const visible = matched.slice((current - 1) * 10, current * 10);
  return <TableModal title={audit ? "操作日志" : "回收站"} onClose={close} busy={busy}>
    <div className="bt-history">
      <input type="search" aria-label="按记录编号搜索" placeholder="按记录编号搜索" value={filter}
        onChange={event => { search(event.target.value); setPage(1); }} />
      {source && !remote ? <p role="status">正在加载…</p> :
        remote?.error ? <p role="alert">{remote.error} <button type="button" onClick={retry}>重试</button></p> :
        !matched.length ? <p>{filter ? "没有匹配的记录" : audit ? "暂无操作日志" : "回收站为空"}</p> :
        visible.map((item, i) => {
          if ("changes" in item) {
            const changes = item.changes.filter(c => names.has(c.field));
            return <article key={i}>
              <strong>{item.action} · {item.id}</strong>
              <small>{item.operator} · {time(item.at)}</small>
              {changes.map(change => <div key={change.field}>{names.get(change.field)} · {change.before ?? "—"} → {change.after ?? "—"}</div>)}
              {item.changes.length > changes.length && <span>已省略受限字段</span>}
            </article>;
          }
          return <article key={item.id}>
            <strong>{item.id}</strong>
            <small>{item.deletedBy || "未知操作人"} · {time(item.deletedAt)}</small>
            <button type="button" disabled={busy} aria-label={"恢复 " + item.id} onClick={async () => {
              setError("");
              try { await restore(item); if (source) retry(); }
              catch (e) { setError(e instanceof Error ? e.message : "恢复失败"); }
            }}>恢复记录</button>
          </article>;
        })}
      {error && <p role="alert">{error}</p>}
      <div className="bt-dialog-actions">
        <span>共 {matched.length} 条</span>
        {pages > 1 && <>
          <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)}>上一页</button>
          <span>{current} / {pages}</span>
          <button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)}>下一页</button>
        </>}
        <button type="button" disabled={busy} onClick={close}>关闭</button>
      </div>
    </div>
  </TableModal>;
}

export function BatchPanel({ report, retry, close, busy }: CommonProps & { report: BatchReport; retry: () => void }) {
  const count = report.failed.filter(item => item.retryable !== false).length;
  return <TableModal title="批量操作结果" onClose={close} busy={busy}>
    <div className="bt-history">
      <strong>{report.request.label} · 成功 {report.succeeded.length} 条 · 失败 {report.failed.length} 条 · 跳过 {report.skipped} 条</strong>
      {report.skipped > 0 && <small>已跳过不符合操作条件的记录。</small>}
      {report.failed.map(item => <article key={item.id}>
        <strong>{item.id}</strong><span>{item.message}</span>
        {item.retryable === false && <small>请刷新核对后重新选择。</small>}
      </article>)}
      {report.succeeded.length > 0 && <details><summary>查看成功编号</summary>{report.succeeded.join("、")}</details>}
      <div className="bt-dialog-actions">
        <button type="button" disabled={busy} onClick={close}>关闭</button>
        {count > 0 && <button type="button" disabled={busy} className="bt-dialog-primary" onClick={retry}>
          {busy ? "正在重试…" : "仅重试失败项（" + count + "）"}
        </button>}
      </div>
    </div>
  </TableModal>;
}

export function ConflictPanel({ close, refresh }: { close: () => void; refresh: () => void }) {
  return <TableModal title="记录已更新" onClose={close}>
    <p>其他人已修改或删除这条记录，本次操作未覆盖最新数据。重新加载将放弃当前草稿，请先保留需要的内容。</p>
    <div className="bt-dialog-actions">
      <button type="button" onClick={close}>返回查看</button>
      <button type="button" className="bt-dialog-primary" onClick={refresh}>重新加载</button>
    </div>
  </TableModal>;
}
