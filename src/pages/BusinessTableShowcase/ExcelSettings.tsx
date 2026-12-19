import { Button, Checkbox, Input, InputNumber } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { DuplicatePolicy, TableExcelOptions, TableField, TableSummary, TableVirtualScroll } from "../../uiComponents/BusinessTable/types";

export interface TransferSettings {
  excel: TableExcelOptions;
  scroll?: TableVirtualScroll;
  sample?: boolean;
  empty?: boolean;
}

const box = "grid min-w-0 content-start gap-1.5 text-sm text-app-secondary";
const line = "flex flex-wrap items-center gap-x-5 gap-y-2";
const grid = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3";
const policies = [
  { value: "skip", label: "跳过重复记录" }, { value: "overwrite", label: "覆盖已有记录" }, { value: "abort", label: "终止整批导入" },
] as const;

export function ExcelSettings({ options, fields, enabled, summary, showSummary, change }: {
  options: TransferSettings;
  fields: TableField[];
  enabled: boolean;
  summary: TableSummary;
  showSummary: boolean;
  change: (value: TransferSettings) => void;
}) {
  const { excel, scroll, sample } = options;
  const update = (patch: TableExcelOptions) => change({ ...options, excel: { ...excel, ...patch } });
  const selected = excel.exportFields ?? fields.map(field => field.key);
  const metrics = fields.filter(f => f.key !== "id" && !f.redactOtherRows && (f.type === "number" || f.type === "money"));
  const includeTotals = excel.includeTotals ?? (showSummary && (!summary.allowToggle || summary.defaultEnabled !== false));
  const totals = excel.totalFields ?? summary.fields;
  return <section className="grid min-w-0 gap-3 rounded-lg border border-app-border p-3" aria-label="Excel 与大数据">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="text-sm text-app-heading">Excel 与大数据</strong>
      <Button type="link" size="small" onClick={() => change({ excel: {} })}>恢复默认设置</Button>
    </div>
    {enabled && <>
      <div className={line}>
        <Checkbox checked={excel.manualMapping !== false} onChange={e => update({ manualMapping: e.target.checked })}>手动映射字段</Checkbox>
        <Checkbox checked={excel.failureReport !== false} onChange={e => update({ failureReport: e.target.checked })}>下载失败清单</Checkbox>
        <Checkbox checked={excel.taskCenter !== false} onChange={e => update({ taskCenter: e.target.checked })}>下载任务中心</Checkbox>
        <Checkbox checked={excel.pdf !== false} onChange={e => update({ pdf: e.target.checked })}>PDF 与打印预览</Checkbox>
        <Checkbox checked={excel.allowInlinePreview !== false} onChange={e => update({ allowInlinePreview: e.target.checked })}>
          显示「预览 Excel」开关
        </Checkbox>
        {excel.allowInlinePreview !== false && <Checkbox checked={!!excel.defaultInlinePreview}
          onChange={e => update({ defaultInlinePreview: e.target.checked })}>默认展开表格下方预览</Checkbox>}
      </div>
      <div className={grid}>
        <div className={box}><span>默认重复处理</span>
          <DropdownSelect<DuplicatePolicy> appearance="theme" animation="none" aria-label="默认重复处理"
            options={[...policies]} value={excel.duplicatePolicy ?? "skip"} onChange={duplicatePolicy => update({ duplicatePolicy })} />
        </div>
        <label className={box}>导入上限（MB）<InputNumber min={0.1} max={50} value={excel.maxImportMB ?? 5}
          onChange={value => update({ maxImportMB: value ?? 5 })} /></label>
        <label className={box}>导入上限（行）<InputNumber min={1} max={100000} precision={0} value={excel.maxImportRows ?? 5000}
          onChange={value => update({ maxImportRows: value ?? 5000 })} /></label>
        {excel.taskCenter !== false && <label className={box}>后台导出阈值（条）<InputNumber min={1} max={1000000} precision={0}
          value={excel.backgroundThreshold ?? 1000} onChange={v => update({ backgroundThreshold: v ?? 1000 })} /></label>}
        <label className={box}>默认导出文件名<Input placeholder="自动使用表格标题" maxLength={120}
          value={excel.fileName ?? ""} onChange={e => update({ fileName: e.target.value })} /></label>
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-app-link">默认导出字段</summary>
        <div className={line + " mt-3"}>
          {fields.map(f => <Checkbox key={f.key} checked={selected.includes(f.key)} onChange={e => update({
            exportFields: e.target.checked ? [...selected, f.key] : selected.filter(key => key !== f.key),
          })}>{f.label}</Checkbox>)}
        </div>
      </details>
      <div className="grid gap-2 border-t border-app-divider pt-2">
        <div className={line}>
          <Checkbox checked={includeTotals} onChange={e => update({ includeTotals: e.target.checked })}>
            默认导出 Excel 合计行
          </Checkbox>
          <Checkbox checked={!!excel.styleTotals} onChange={e => update({ styleTotals: e.target.checked })}>
            默认启用合计行样式
          </Checkbox>
          <Button type="link" size="small" disabled={excel.includeTotals === undefined && excel.totalFields === undefined && !excel.styleTotals}
            onClick={() => update({ includeTotals: undefined, styleTotals: undefined, totalFields: undefined })}>恢复跟随表格合计</Button>
        </div>
        {includeTotals && <div className={line} role="group" aria-label="Excel 默认求和字段">
          <span className="text-sm text-app-secondary">记录条数</span>
          {metrics.map(field => <Checkbox key={field.key} disabled={!selected.includes(field.key)}
            checked={selected.includes(field.key) && totals.includes(field.key)}
            onChange={e => update({ totalFields: e.target.checked ? [...totals, field.key] : totals.filter(key => key !== field.key) })}>
            {field.totalLabel || field.label + "合计"}
          </Checkbox>)}
        </div>}
        <small className="text-app-secondary">只合计已导出的列。导出时可以重新选择，单次选择不改变默认设置。</small>
      </div>
    </>}
    <div className={line + " border-t border-app-divider pt-3"}>
      <Checkbox checked={!!scroll} onChange={e => change({ ...options, scroll: e.target.checked ? {} : undefined })}>虚拟滚动与分块加载</Checkbox>
      <Checkbox checked={!!sample} onChange={e => change({ ...options, empty: false, sample: e.target.checked,
        scroll: e.target.checked ? scroll ?? {} : scroll })}>体验 1000 条演示数据</Checkbox>
      <span className="text-xs text-app-secondary">演示数据与原记录分开保存，复制时使用当前数据集。</span>
    </div>
    {scroll && <div className={grid}>
      <label className={box}>滚动区高度（px）<InputNumber min={180} max={1200} precision={0} value={scroll.height ?? 420}
        onChange={v => change({ ...options, scroll: { ...scroll, height: v ?? 420 } })} /></label>
      <label className={box}>每批加载条数<InputNumber min={1} max={1000} precision={0} value={scroll.blockSize ?? 100}
        onChange={v => change({ ...options, scroll: { ...scroll, blockSize: v ?? 100 } })} /></label>
    </div>}
  </section>;
}
