import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { useRequest } from "../../shared/network/context";
import { networkError, RequestError } from "../../utils/network/request";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { amount, analyze, defaultRevenueView, optionsFor, percent, rangeInfo, revenueMonths, validRecords } from "./model";
import { ExportDialog } from "./ExportDialog";
import { Metrics } from "./Metrics";
import { Trend } from "./Trend";
import type { RevenueAnalyticsProps, RevenueRecord, RevenueSource, RevenueView } from "./types";
import styles from "./revenue.module.css";

const empty: readonly RevenueRecord[] = [];
interface Snapshot {
  source: RevenueSource;
  attempt: number;
  rows?: readonly RevenueRecord[];
  error?: string;
}

function useRecords(source: RevenueSource | undefined, records: readonly RevenueRecord[], timeoutMs: number) {
  const request = useRequest();
  const [attempt, retry] = useState(0);
  const [result, set] = useState<Snapshot>();
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    const { signal } = controller;
    request("加载营收", source, { signal, read: true, timeoutMs }).then(rows => {
      if (signal.aborted) return;
      if (!validRecords(rows)) throw new RequestError("invalid");
      set({ source, attempt, rows });
    }).catch(e => {
      if (!signal.aborted) set({ source, attempt, error: networkError(e)?.message ?? "营收服务暂不可用，请稍后重试。" });
    });
    return () => controller.abort();
  }, [request, source, timeoutMs, attempt]);
  const localValid = useMemo(() => !!source || validRecords(records), [records, source]);
  const active = result?.source === source && result?.attempt === attempt ? result : undefined;
  return {
    rows: source ? active?.rows ?? empty : localValid ? records : empty,
    loading: !!source && !active,
    error: localValid ? active?.error : "营收记录格式错误或存在重复记录。",
    reload: () => retry(v => v + 1),
  };
}

function Group<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly [T, string][]; onChange: (next: T) => void;
}) {
  return <div role="group" aria-label={label} className={styles.group}>
    {options.map(([id, text]) => <button type="button" key={id} aria-pressed={value === id}
      onClick={() => onChange(id)}>{text}</button>)}
  </div>;
}

export function RevenueAnalytics({
  title = "营收分析", badge, records = empty, source, timeoutMs = 10000, defaultView, view, onViewChange,
  accent = "#2769ee", curve = "#f18728", theme = "auto", height = 260, radius = 18, metrics = true,
  composition = true, smooth = true, numbers = false, actions, emptyText = "暂无营收数据",
  formats, beforeExport, fileName, watermark,
}: RevenueAnalyticsProps) {
  const { rows, loading, error, reload } = useRecords(source, records, timeoutMs);
  const [local, set] = useState<RevenueView>(() => ({ ...defaultRevenueView, ...defaultView }));
  const options = useMemo(() => optionsFor(rows), [rows]);
  const current = view ?? local;
  const range = /^[1-9]\d{3}(?:H[12]|Q[1-4])?$/.test(current.range) ? current.range :
    options.ranges[0] ?? String(new Date().getFullYear());
  const { department, product, grain, comparison, chart, split } = current;
  const report = useMemo(() => analyze(rows, { range, department, product, grain, comparison, chart, split, point: "" }),
    [rows, range, department, product, grain, comparison, chart, split]);
  const appearance = useMemo(() => ({
    accent, curve, smooth, numbers, theme, height: clampFinite(height, 180, 700, 260),
  }), [accent, curve, smooth, numbers, theme, height]);
  const point = report.periods.find(p => p.key === current.point) ?? report.periods[report.periods.length - 1];
  const time = report.split === "time";
  const available: [RevenueView["split"], string][] = [];
  if (!department) available.push(["department", "按部门"]);
  if (!product) available.push(["product", "按产品"]);
  available.push(["time", "按时间"]);
  function change(patch: Partial<RevenueView>) {
    const next = { ...current, range, ...patch };
    if (!view) set(next);
    onViewChange?.(next);
  }
  function reset() {
    const months = new Set(revenueMonths(range));
    const keepRange = rows.some(row => months.has(row.month));
    change({ department: "", product: "", range: keepRange ? range : options.ranges[0], split: "department", point: "" });
  }
  function filter(key: "department" | "product", value: string) {
    change({ [key]: value, split: key === "department" ? "product" : "department" });
  }
  function inspect(key: string) { change({ point: key }); }
  const ready = !error && !loading && report.hasData;
  const palette = { "--ra-accent": accent, "--ra-radius": clampFinite(radius, 0, 36, 18) + "px" } as CSSProperties;
  const rateClass = (v: number | null) => v == null || v === 0 ? styles.neutral : v < 0 ? styles.loss : styles.gain;
  return <section className={styles.root} style={palette} data-theme={theme} aria-label={title}>
    <div className={styles.header}>
      <div className={styles.name}><span className={styles.logo}><IconGlyph name="trend" size={21} /></span>
        <h2>{title}</h2>{badge && <small>{badge}</small>}
      </div>
      <div className={styles.actions}>
        {!!rows.length && <select aria-label="统计周期" value={range} onChange={e => change({ range: e.target.value, point: "" })}>
          {!options.ranges.includes(range) && <option value={range}>{report.label}</option>}
          {options.ranges.map(key => <option key={key} value={key}>{rangeInfo(key).label}</option>)}
        </select>}
        {actions}
        {ready && <ExportDialog title={title} appearance={appearance} report={report} formats={formats} point={point.key}
          beforeExport={beforeExport} fileName={fileName} watermark={watermark} />}
      </div>
    </div>
    {!!rows.length && <div className={styles.filters}>
      <div className={styles.actions}>
        <select aria-label="筛选部门" value={department} onChange={e => filter("department", e.target.value)}>
          <option value="">全部部门</option>
          {department && !options.departments.includes(department) && <option value={department}>{department}</option>}
          {options.departments.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select aria-label="筛选产品" value={product} onChange={e => filter("product", e.target.value)}>
          <option value="">全部产品</option>
          {product && !options.products.includes(product) && <option value={product}>{product}</option>}
          {options.products.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        {(department || product) && <button type="button" className={styles.reset} onClick={reset}>全公司</button>}
      </div>
      <div className={styles.actions}>
        <Group label="统计粒度" value={grain} options={[["month","按月"],["quarter","按季"]]}
          onChange={grain => change({ grain, point: "" })} />
        <Group label="增长对比" value={comparison} options={[["yoy","同比"],["previous","环比"]]}
          onChange={comparison => change({ comparison })} />
      </div>
    </div>}
    {!ready ? <div className={styles.state} role={error ? "alert" : "status"}>
      {loading && <span className={styles.spinner} />}
      <strong>{loading ? "正在加载营收数据" : error || (rows.length ? "未找到匹配数据" : emptyText)}</strong>
      {rows.length > 0 && <button type="button" onClick={reset}>清除筛选</button>}
      {source && !loading && !rows.length && <button type="button" onClick={reload}>{error ? "重试" : "重新加载"}</button>}
    </div> : <>
      {metrics && <Metrics report={report} />}
      <div className={styles.heading}>
        <div><h3>营收趋势</h3><small>{report.scope}</small></div>
        <Group label="图表类型" value={chart} options={[["mix","组合"],["bars","柱状"],["lines","曲线"]]}
          onChange={chart => change({ chart })} />
      </div>
      <Trend report={report} appearance={appearance} point={point.key} select={inspect} />
      <div className={styles.readings} aria-live="polite">
        <select aria-label="选择查看时段" value={point.key} onChange={event => inspect(event.target.value)}>
          {report.periods.map(p => <option value={p.key} key={p.key}>{p.name}</option>)}
        </select>
        <span>营收<b>{amount(point.revenue)}{point.revenue != null && " 万"}</b></span>
        <span>{report.reference}<b>{amount(point.previous)}{point.previous != null && " 万"}</b></span>
        <span>{report.compare}<b className={rateClass(point.growth)}>{percent(point.growth, true)}</b></span>
      </div>
      {report.gap && <p role="status">部分月份缺报，相关合计和增长率显示为 —，不按零收入计算。</p>}
      {point.previous === 0 && <p>当前对比基数为 0，不计算增长率。</p>}
      {composition && <section className={styles.breakdown} aria-label="营收构成">
        <div className={styles.heading}>
          <div><h3>{time ? "分期明细" : "营收构成"}</h3><small>{report.breakdown.length} 项</small></div>
          <Group label="营收构成维度" value={report.split} options={available} onChange={split => change({ split })} />
        </div>
        <div className={styles.table}>
          <div className={styles.row}>
            <span>{time ? "时间" : report.split === "department" ? "部门" : "产品"}</span><span>营收（万）</span>
            <span>{time ? report.reference + "（万）" : "营收占比"}</span><span>{report.compare}增幅</span>
          </div>
          {report.breakdown.map((p, i) => <button type="button" key={p.key} className={styles.row}
            aria-pressed={time ? point.key === p.key : undefined}
            onClick={() => report.split === "time" ? inspect(p.key) : filter(report.split, p.key)}>
            <span>{!time && <i>{i+1}</i>}{p.name}</span><b>{amount(p.revenue)}</b>
            <span>{time ? amount(p.previous) : <>
              <i className={styles.share}><b style={{ width: (p.share ?? 0)*100 + "%" }} /></i>{percent(p.share)}
            </>}</span>
            <span className={rateClass(p.growth)}>{percent(p.growth, true)}</span>
          </button>)}
        </div>
      </section>}
    </>}
  </section>;
}
