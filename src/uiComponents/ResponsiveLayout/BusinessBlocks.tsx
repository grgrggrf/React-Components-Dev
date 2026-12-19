import { memo, Suspense, useId, useState, type CSSProperties } from "react";
import { Input, Progress, Table } from "antd";
import { AppstoreOutlined, ArrowDownOutlined, ArrowUpOutlined, BarChartOutlined, CheckCircleOutlined, TableOutlined } from "@ant-design/icons";
import type { LandingBlock, LandingPageProps, LandingRecord, LandingTable } from "./landing";
import s from "./BusinessBlocks.module.css";

interface BusinessProps extends Pick<LandingPageProps, "slots" | "onRowsChange"> {
  block: LandingBlock;
  brand: string;
  search?: { id: string; keyword: string; revision: number };
  active?: string;
  navigate: (index: number) => void;
}
const number = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });

function Chart({ chart, unit }: { chart: NonNullable<LandingBlock["chart"]>; unit: string }) {
  const gradient = useId();
  const [hover, setHover] = useState<number>();
  const { points, type } = chart;
  if (!points.length) return <div className={s.empty}>暂无数据</div>;
  const max = points.reduce((peak, p) => Math.max(peak, p.value), 0) || 1;
  const step = 100 / points.length;
  const coords = points.map(({ value }, i) => ({ x: (i + .5) * step, y: 100 - 100 * Math.max(0, value) / max }));
  const line = coords.map(({ x, y }) => x + "," + y).join(" ");
  const selected = points[hover ?? -1] ?? points.at(-1)!;
  return <>
    <div className={s.readout}>{selected.label}<b>{number.format(selected.value)} {unit}</b></div>
    <div className={s.graph}>
      <div className={s.scale}>{[1, .5, 0].map(n => <span key={n}>{number.format(n * max)}</span>)}</div>
      <div className={s.plot} style={{ minWidth: points.length * 28 }} onMouseLeave={() => setHover(undefined)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".25"/><stop offset="100%" stopColor="currentColor" stopOpacity=".01"/>
          </linearGradient></defs>
          {type === "bar" ? coords.map(({ x, y }, i) => <rect key={i} x={x - .27 * step} y={y}
            width={.54 * step} height={100 - y} rx=".7" fill="currentColor" opacity={hover === i ? 1 : .82} />) :
            <>
              <polygon points={coords[0].x + ",100 " + line + " " + coords.at(-1)!.x + ",100"} fill={"url(#" + gradient + ")"} />
              <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </>}
        </svg>
        {points.map((p, i) => <button type="button" key={i} aria-label={p.label + " " + p.value + unit}
          onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(undefined)} onClick={() => setHover(i)}>
          {type === "line" && <i style={{ top: coords[i].y + "%" }} />}
          <span title={p.label}>{p.label}</span>
        </button>)}
      </div>
    </div>
  </>;
}

/** 不提供业务表格插槽时保留基础只读列表、搜索和分页能力。 */
function SimpleTable({ table, title, keyword }: { table: LandingTable; title: string; keyword: string }) {
  const [filter, setFilter] = useState(keyword);
  const query = filter.trim().toLowerCase();
  const rows = table.rows.filter(row => table.fields.some(f => String(row.values[f.key] ?? "").toLowerCase().includes(query)));
  return <section className={s.panel}>
    <h2 data-landing-text="0">{title}</h2>
    <Input allowClear placeholder="搜索记录" aria-label="搜索记录" value={filter} onChange={e => setFilter(e.target.value)} />
    <Table<LandingRecord> rowKey="id" size="small" scroll={{ x: "max-content" }} dataSource={rows}
      locale={{ emptyText: table.rows.length ? "没有符合条件的记录" : "暂无记录" }}
      pagination={{ pageSize: table.pageSize, showSizeChanger: false, size: "small" }}
      columns={table.fields.map(f => ({ key: f.key, dataIndex: ["values", f.key], title: f.label }))} />
  </section>;
}

type TableProps = Omit<BusinessProps, "active" | "navigate"> & { table: LandingTable };
const DataTable = memo(function DataTable({ block, table, slots, brand, search, onRowsChange }: TableProps) {
  const [edit, setEdit] = useState<{ source: LandingRecord[]; rows: LandingRecord[] }>();
  const rows = edit?.source === table.rows ? edit.rows : table.rows;
  const TableSlot = slots?.table;
  const [title, noun] = block.texts;
  const query = search?.id === block.id ? search : undefined;
  const keyword = query?.keyword ?? "";
  const writable = table.editable;
  async function change(next: LandingRecord[]) {
    await onRowsChange?.(block.id, next);
    setEdit({ source: table.rows, rows: next });
  }
  return <div data-landing-widget="table" className={s.table}>
    {TableSlot ? <Suspense fallback={<div className={s.empty}>正在加载表格…</div>}><TableSlot key={query?.revision} title={title} noun={noun} rows={rows} fields={table.fields}
      defaultQuery={{ keyword }} onRowsChange={change} pageSize={table.pageSize} statusKey={table.statusKey}
      permissions={{ create: writable, edit: writable, delete: writable, batch: writable }}
      allowAttachments={false} allowExcel={false} allowColumnPinning={false} allowColumnResize={false} allowColumnVisibility={false}
      appearance={{ density: "compact", striped: table.striped, accentColor: block.fill ?? brand }} /></Suspense> :
      <SimpleTable key={query?.revision} table={table} title={title} keyword={keyword} />}
  </div>;
});

const icons = [AppstoreOutlined, TableOutlined, BarChartOutlined, CheckCircleOutlined];

export function BusinessBlock(props: BusinessProps) {
  const { block, brand, slots, active, navigate } = props;
  const { texts, kind, progress, chart, table, trend, fill } = block;
  const accent = fill ?? brand;
  const style = { "--tone": accent, "--value-size": block.size == null ? undefined : block.size + "px" } as CSSProperties;
  const text = (i: number) => <span data-landing-text={i}>{texts[i]}</span>;
  const Meter = slots?.progress;
  if (kind === "menu") return <nav className={s.menu} aria-label="快捷导航" style={style}>
    {texts.map((label, index) => {
      const Icon = icons[index % icons.length];
      const target = block.targets?.[index];
      return <button key={index} type="button" aria-current={target && (active ? active === target : index === 0) ? "location" : undefined}
        aria-disabled={!target} aria-label={label} onClick={() => { if (target) navigate(index); }}><Icon />{text(index)}</button>;
    })}
  </nav>;
  if (kind === "table" && table) return <DataTable block={block} table={table} slots={slots} brand={brand}
    search={props.search?.id === block.id ? props.search : undefined} onRowsChange={props.onRowsChange} />;
  return <section className={s.panel} data-panel={kind} style={style}>
    <div className={s.title}>{text(0)}{kind === "chart" && <small>{text(1)}</small>}</div>
    {kind === "metric" && <>
      <strong className={s.value}>{text(1)}</strong>
      <span className={s.trend} data-trend={trend}>
        {trend === "up" ? <ArrowUpOutlined /> : trend === "down" && <ArrowDownOutlined />}{text(2)}
      </span>
    </>}
    {kind === "chart" && chart && <Chart chart={chart} unit={texts[1] ?? ""} />}
    {kind === "progress" && progress && <>
      <div data-landing-widget="progress" className={s.meter}>
        {Meter ? <Meter {...progress} mode="measured" label={texts[0]} color={accent} showDetails={false} /> :
          <Progress percent={Math.min(100, Math.round(100 * progress.value / progress.total))} strokeColor={accent} size={["100%", progress.thickness]} />}
      </div>
      <div className={s.amount}>{number.format(progress.value)} / {number.format(progress.total)} {text(1)}</div>
    </>}
  </section>;
}
