import { Button, Checkbox, InputNumber } from "antd";
import { useId } from "react";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import type { WorksheetEditing } from "../../uiComponents/WorksheetTable";

const switches = [
  ["undoRedo", "撤销与重做"], ["rangeSelection", "区域选择"], ["clipboard", "复制粘贴"],
  ["fillHandle", "拖动填充"], ["batchEdit", "批量修改"], ["continuousEdit", "连续编辑"],
  ["highlightChanges", "修改痕迹"],
] as const;

export function SheetSettings({ value, change, simulate, fail }: {
  value?: WorksheetEditing;
  change: (editing?: WorksheetEditing) => void;
  simulate: () => void;
  fail: boolean;
}) {
  const id = useId();
  const update = (patch: WorksheetEditing) => change({ ...value, ...patch });
  return <section className="grid min-w-0 gap-3 rounded-lg border border-app-border p-3 text-sm" aria-label="工作表编辑设置">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Checkbox checked={!!value} onChange={e => change(e.target.checked ? { saveMode: "manual", selectionSum: false } : undefined)}>Excel 式编辑</Checkbox>
      {value && <Button size="small" type="link" onClick={() => change({ saveMode: "manual", selectionSum: false })}>恢复编辑默认设置</Button>}
    </div>
    {!value ? <span className="text-app-secondary">双击单元格编辑，完成后直接提交。</span> : <>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {switches.map(([key, title]) => <Checkbox key={key} checked={value[key] !== false}
          disabled={value.rangeSelection === false && (key === "fillHandle" || key === "batchEdit")}
          onChange={e => update({ [key]: e.target.checked })}>{title}</Checkbox>)}
        <Checkbox checked={!!value.selectionSum} onChange={e => update({ selectionSum: e.target.checked })}>默认开启选区求和</Checkbox>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span>保存方式</span>
        {(["manual", "auto"] as const).map(mode => <Button key={mode} type={(value.saveMode ?? "manual") === mode ? "primary" : "default"}
          aria-pressed={(value.saveMode ?? "manual") === mode} onClick={() => update({ saveMode: mode })}>
          {mode === "manual" ? "手动统一保存" : "延迟自动保存"}
        </Button>)}
        {value.saveMode === "auto" && <label>延迟（ms） <InputNumber aria-label="自动保存延迟" min={200} max={30000} step={100}
          precision={0} value={value.delayMs ?? 1000} onChange={v => update({ delayMs: v ?? 1000 })} /></label>}
        <Button onClick={simulate} aria-pressed={fail}>{fail ? "已启用失败模拟，点击取消" : "模拟下次保存失败"}</Button>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label>冻结前几行 <InputNumber aria-label="冻结行数" min={0} max={20} precision={0} value={value.frozenRows ?? 0}
          onChange={n => update({ frozenRows: n ?? 0 })} /></label>
        <label>冻结前几列 <InputNumber aria-label="冻结列数" min={0} max={20} precision={0} value={value.frozenColumns ?? 0}
          onChange={n => update({ frozenColumns: n ?? 0 })} /></label>
        {value.highlightChanges !== false && <label className="flex items-center gap-2">修改背景色
          <IconColorPicker id={id} value={value.dirtyColor ?? "#f6b431"} commitUnchanged={!value.dirtyColor} onCommit={dirtyColor => update({ dirtyColor })} />
          <span className="text-xs text-app-secondary">{value.dirtyColor ?? "跟随主题"}</span>
        </label>}
      </div>
      <small className="text-app-secondary">冻结按当前页或已加载的可见顺序计算，包含编号列。空间不足时减少冻结数量。保存后再复制配置。</small>
    </>}
  </section>;
}
