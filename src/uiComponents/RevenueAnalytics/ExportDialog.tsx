import { useEffect, useRef, useState } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { useRequest } from "../../shared/network/context";
import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";
import { networkError, RequestError } from "../../utils/network/request";
import type { RevenueAnalyticsProps, RevenueAppearance, RevenueFormat } from "./types";
import type { RevenueReport } from "./model";
import styles from "./revenue.module.css";

const formats: Record<RevenueFormat, [string, string]> = {
  xlsx: ["Excel", "区间汇总和分期明细，保留金额及百分比数值。"],
  pdf: ["PDF", "A4 横向图片报表，含图表和明细。文字不可搜索。"],
  png: ["PNG", "高清趋势图，含标题、统计周期与筛选范围。"],
  csv: ["CSV", "UTF-8 明细文件，适合在表格软件中打开。"],
};

export function ExportDialog({ report, appearance, title, point, formats: allowed = ["xlsx","pdf","png","csv"],
  beforeExport, fileName, watermark }: Pick<RevenueAnalyticsProps, "beforeExport" | "fileName" | "formats" | "watermark"> & {
    title: string; report: RevenueReport; appearance: RevenueAppearance; point: string;
  }) {
  const run = useRequest();
  const dialog = useRef<HTMLDialogElement>(null);
  const operation = useRef<AbortController | null>(null);
  const [format, choose] = useState<RevenueFormat>(allowed[0]);
  const [name, rename] = useState("");
  const [breakdown, include] = useState(true);
  const [busy, working] = useState(false);
  const [error, fail] = useState("");
  useEffect(() => () => operation.current?.abort(), []);
  if (!allowed.length) return null;
  function open() {
    rename(fileName || [title, report.view.range, report.scope].join("-"));
    choose(allowed[0]);
    include(allowed[0] !== "csv");
    fail("");
    dialog.current?.showModal();
  }
  async function save() {
    if (operation.current || !allowed.includes(format)) return;
    const base = name.replace(/[<>:"/\\|?*\p{Cc}]/gu, "_").trim().replace(/\.(csv|xlsx|pdf|png)$/i, "").slice(0, 90);
    if (!base) return fail("请填写文件名");
    const controller = new AbortController();
    operation.current = controller;
    working(true);
    fail("");
    try {
      const file = await run("导出报表", async signal => {
        await beforeExport?.(format, { ...report.view, split: report.split, point }, signal);
        signal.throwIfAborted();
        const { makeRevenueFile } = await import("./export");
        signal.throwIfAborted();
        return makeRevenueFile(report, { title, appearance, format, watermark, breakdown });
      }, { signal: controller.signal, timeoutMs: 60000 });
      if (controller.signal.aborted) return;
      if (!(file instanceof Blob) || !file.size) throw new RequestError("invalid");
      downloadBlob(file, base + "." + format);
      dialog.current?.close();
    } catch (e) {
      if (!controller.signal.aborted) fail(networkError(e)?.message ?? "未能生成报表，请检查导出权限后重试。");
    } finally {
      operation.current = null;
      working(false);
    }
  }
  const dimension = report.split === "department" ? "部门" : "产品";
  return <>
    <button type="button" className={styles.primary} onClick={open}><IconGlyph name="download" size={16} />导出</button>
    <dialog ref={dialog} className={styles.dialog} aria-label="导出报表" onCancel={() => operation.current?.abort()}>
      <form onSubmit={event => { event.preventDefault(); void save(); }}>
        <h3>导出报表</h3>
        <p>{report.label} · {report.scope} · {report.view.grain === "month" ? "按月" : "按季"}{report.compare}</p>
        <fieldset disabled={busy}>
          <div className={styles.formats}>
            {allowed.map(f => <button type="button" key={f} aria-pressed={f === format}
              onClick={() => { choose(f); include(f !== "csv"); fail(""); }}>{formats[f][0]}</button>)}
          </div>
          <small>{formats[format][1]}</small>
          {report.split !== "time" && format !== "png" && <label>
            <input type="checkbox" checked={breakdown} onChange={e => include(e.target.checked)} />
            {format === "csv" ? "改为仅导出" : "同时导出"}{dimension}构成
          </label>}
          <label>文件名<input type="text" maxLength={90} value={name} onChange={e => rename(e.target.value)} /></label>
        </fieldset>
        {report.gap && <small>存在缺报，相应的合计与增长率将留空或标为 —。</small>}
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="button" onClick={() => { operation.current?.abort(); dialog.current?.close(); }}>取消</button>
          <button type="submit" disabled={busy} className={styles.primary}>{busy ? "生成中…" : "下载文件"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
