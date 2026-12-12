import { columnWidth, defaultPins, maxColumnWidth, minColumnWidth, type ViewColumn } from "./preferences";
import type { TableColumnLayout } from "./types";

interface Props {
  id: string;
  close: () => void;
  columns: ViewColumn[];
  layout: TableColumnLayout;
  pinning: boolean;
  resizable: boolean;
  visibility: boolean;
  limited: boolean;
  onChange: (next: TableColumnLayout) => void;
  onReset: () => void;
}

export function ColumnSettings({ id, close, columns, layout, pinning, resizable, visibility, limited, onChange, onReset }: Props) {
  const pins = layout.pinned ?? defaultPins;
  const shown = columns.filter(c => !c.hidden && c.id !== "__row_actions").length;
  const visibleFields = columns.filter(c => !c.hidden && c.id.startsWith("field:")).length;
  function setWidth(key: string, value: number) {
    const widths = { ...layout.widths };
    if (Number.isFinite(value)) widths[key] = columnWidth(key, value);
    else delete widths[key];
    onChange({ ...layout, widths });
  }
  return <section className="bt-columns" id={id} aria-label="列设置面板">
      <div className="bt-top">
        <strong>显示 {shown} / {columns.length - 1} 列</strong>
        <div className="bt-actions">
          {visibility && <button type="button" onClick={() => onChange({ ...layout, hidden: [] })}>全部显示</button>}
          <button type="button" onClick={onReset}>恢复默认布局</button>
          <button type="button" className="bt-primary" onClick={close}>完成</button>
        </div>
      </div>
      {resizable && <small>拖动表头分隔线调整列宽，双击适应当前内容。清空宽度可恢复自动布局。</small>}
      {limited && <small role="status">可用空间不足，部分固定列暂时随表格滚动。</small>}
      <div className="bt-column-list">
        {columns.map(col => <div key={col.id} className="bt-column-entry">
          <label>{visibility && <input type="checkbox" checked={!col.hidden}
            disabled={col.locked || (!col.hidden && col.id.startsWith("field:") && visibleFields <= 1)}
            onChange={e => {
              const hidden = new Set(layout.hidden);
              if (e.target.checked) hidden.delete(col.id);
              else hidden.add(col.id);
              onChange({ ...layout, hidden: [...hidden] });
            }} />} {col.label}</label>
          {pinning && <select aria-label={col.label + "固定位置"} value={pins[col.id] ?? ""} disabled={col.hidden}
            onChange={e => {
              const pinned = { ...pins };
              const side = e.target.value;
              if (side === "left" || side === "right") pinned[col.id] = side;
              else delete pinned[col.id];
              onChange({ ...layout, pinned });
            }}>
            <option value="">不固定</option>
            {col.id !== "__row_actions" && <option value="left">固定左侧</option>}
            {col.id !== "field:id" && <option value="right">固定右侧</option>}
          </select>}
          {resizable && (col.id === "__row_actions" ? <small>固定宽度</small> :
            <label className="bt-column-size">
              <input key={layout.widths?.[col.id] ?? "auto"} aria-label={col.label + "列宽"}
                type="number" inputMode="numeric" min={minColumnWidth(col.id)} max={maxColumnWidth}
                defaultValue={layout.widths?.[col.id] ?? ""} placeholder="自动" disabled={col.hidden}
                onKeyDown={e => {
                  if (e.key === "Escape") e.currentTarget.value = e.currentTarget.defaultValue;
                  if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.currentTarget.blur(); }
                }}
                onBlur={e => {
                  const input = e.currentTarget;
                  if (input.value === input.defaultValue) return;
                  const next = input.valueAsNumber;
                  input.value = Number.isFinite(next) ? String(columnWidth(col.id, next)) : "";
                  setWidth(col.id, next);
                }} /> px
            </label>)}
        </div>)}
      </div>
    </section>;
}
