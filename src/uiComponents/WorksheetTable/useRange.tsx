import { useContext, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ClipboardEvent, FocusEvent, KeyboardEvent, MouseEvent, PointerEvent, RefObject } from 'react'
import type { FieldValue, RendererProps, TableField, TableRecord } from '../../shared/businessTable/types'
import { fieldValue } from '../../shared/businessTable/model'
import { displayValue, summarize } from '../../shared/businessTable/analysis'
import { WorksheetLayout } from './columnLayout'
import { fromClipboard, isWritable, SheetContext, toClipboard, type Edit } from './sheetModel'
import styles from './GridRows.module.css'

interface Point { id: string; key: string }
interface Range { start: Point; end: Point }
interface Box { top: number; left: number; bottom: number; right: number }
const cellSelector = '.ag-cell[col-id^="field:"]'
const controls = 'input,button,textarea,select,[contenteditable=true],.ag-cell-inline-editing'
const same = (a: Point, b: Point) => a.id === b.id && a.key === b.key
const pointAt = (cell: Element): Point | undefined => {
  const id = cell.closest('[row-id]')?.getAttribute('row-id')
  const column = cell.getAttribute('col-id')
  if (id?.startsWith('row:') && column?.startsWith('field:')) return { id: id.slice(4), key: column.slice(6) }
}
function targetCell(node: EventTarget | null) {
  return node instanceof Element && !node.closest(controls) ? node.closest(cellSelector) : null
}
function contains(box: Box, r: number, c: number) {
  return r >= box.top && r <= box.bottom && c >= box.left && c <= box.right
}

function useSelectionTotals(rows: TableRecord[], fields: TableField[], columns: TableField[],
  enabled: boolean | undefined, groupBy: string | undefined, top?: number, bottom?: number, left?: number, right?: number) {
  return useMemo(() => {
    if (!enabled || top === undefined || bottom === undefined || left === undefined || right === undefined) return
    const metrics = columns.slice(left, right + 1).filter(field =>
      field.key !== 'id' && (field.type === 'number' || field.type === 'money'))
    if (!metrics.length) return <span>选区内没有数字列</span>
    const groups = summarize(rows.slice(top, bottom + 1), fields, {
      fields: metrics.map(field => field.key), scope: 'page', groupBy,
    })
    if (!groups.length) return <span>分组字段不可用</span>
    return groups.map(group => <span key={group.group ?? ''}>
      {group.group && <b>{group.group}</b>}
      {metrics.map(field => <span key={field.key}>{field.label} <strong>{displayValue(field, group.sums[field.key])}</strong></span>)}
    </span>)
  }, [enabled, groupBy, rows, fields, columns, top, bottom, left, right])
}

export function useRange(grid: RefObject<HTMLDivElement | null>, rows: TableRecord[], fields: TableField[], view: RendererProps['columnsView'], disabled: boolean) {
  const sheet = useContext(SheetContext)
  const { editing, onSelectionSumChange } = useContext(WorksheetLayout)
  const [area, setArea] = useState<Range>()
  const [fill, setFill] = useState<Point>()
  const drag = useRef<'select' | 'fill' | null>(null)
  const shiftAnchor = useRef<Point | undefined>(undefined)
  const [batchValue, setBatchValue] = useState('')
  const multi = editing?.rangeSelection !== false
  const batch = !disabled && sheet?.allowBatch
  const canFill = batch && multi && editing?.fillHandle !== false
  const columns = useMemo(() => {
    // 与当前显示顺序对齐，固定在两侧的列优先按所在区域排列。
    const rank = new Map(view.order.map((id, i) => [id, i + 1]))
    const index = (f: TableField) => {
      const id = 'field:' + f.key
      const offset = view.pinned[id] === 'left' ? -1 : view.pinned[id] === 'right' ? 1 : 0
      return offset * (rank.size + 2) + (f.key === 'id' ? 0 : rank.get(id) ?? rank.size + 1)
    }
    return fields.filter(f => !f.hidden).sort((a, b) => index(a) - index(b))
  }, [fields, view.order, view.pinned])
  const enabled = !!sheet
  const rowIndex = useMemo(() => new Map(enabled ? rows.map((r, i) => [r.id, i]) : []), [rows, enabled])
  const colIndex = useMemo(() => new Map(columns.map((c, i) => [c.key, i])), [columns])
  const point = (row: number, col: number) => ({ id: rows[row].id, key: columns[col].key })
  function bounds(range?: Range): Box | undefined {
    if (!range) return
    const r = rowIndex.get(range.start.id), s = rowIndex.get(range.end.id)
    const c = colIndex.get(range.start.key), d = colIndex.get(range.end.key)
    if (r === undefined || s === undefined || c === undefined || d === undefined) return
    return { top: Math.min(r, s), bottom: Math.max(r, s), left: Math.min(c, d), right: Math.max(c, d) }
  }
  const box = bounds(area)
  const totals = useSelectionTotals(rows, fields, columns, editing?.selectionSum, editing?.sumGroupBy,
    box?.top, box?.bottom, box?.left, box?.right)
  const height = box ? box.bottom - box.top + 1 : 0
  const width = box ? box.right - box.left + 1 : 0
  const handle = box && canFill && columns.slice(box.left, box.right + 1).every(isWritable)
  function fillBox(origin: Box, to: Point): Box {
    const r = rowIndex.get(to.id) ?? origin.bottom, c = colIndex.get(to.key) ?? origin.right
    const vertical = Math.max(r - origin.bottom, origin.top - r, 0)
    const horizontal = Math.max(c - origin.right, origin.left - c, 0)
    return vertical >= horizontal
      ? { ...origin, top: Math.min(origin.top, r), bottom: Math.max(origin.bottom, r) }
      : { ...origin, left: Math.min(origin.left, c), right: Math.max(origin.right, c) }
  }
  const preview = fill && box ? fillBox(box, fill) : undefined

  // AG Grid 会复用可见的行列。只给已挂载的单元格添加选区标记，避免为鼠标移动重建列定义。
  const paint = useEffectEvent(() => {
    grid.current?.querySelectorAll(cellSelector).forEach(cell => {
      const p = pointAt(cell)
      const r = p ? rowIndex.get(p.id) ?? -1 : -1, c = p ? colIndex.get(p.key) ?? -1 : -1
      const selected = !!box && contains(box, r, c)
      cell.toggleAttribute('data-sheet-active', selected)
      cell.toggleAttribute('data-sheet-fill', !!preview && !selected && contains(preview, r, c))
      cell.toggleAttribute('data-sheet-handle', !!handle && r === box?.bottom && c === box?.right)
      cell.toggleAttribute('data-sheet-dirty', editing?.highlightChanges !== false && !!p && !!sheet?.drafts.get(p.id)?.keys.has(p.key))
    })
  })
  useLayoutEffect(() => { if (sheet) paint() })
  useEffect(() => {
    if (!enabled || !grid.current) return
    const observer = new MutationObserver(() => paint())
    observer.observe(grid.current, { childList: true, subtree: true, attributes: true, attributeFilter: ['row-id', 'col-id'] })
    return () => observer.disconnect()
  }, [enabled, grid])

  function apply(target: Box, get: (r: number, c: number) => FieldValue, skip?: Box) {
    if (!sheet || disabled) return
    if (target.bottom >= rows.length || target.right >= columns.length) {
      sheet.warn('目标超出已加载的行或可见列，请先加载更多记录或缩小区域')
      return
    }
    const changes: Edit[] = []
    for (let r = target.top; r <= target.bottom; r++) {
      for (let c = target.left; c <= target.right; c++) {
        if (skip && contains(skip, r, c)) continue
        if (changes.length && !sheet.allowBatch) {
          sheet.warn('没有批量修改权限，请只修改一个单元格')
          return
        }
        changes.push({ ...point(r, c), value: get(r, c) })
      }
    }
    if (sheet.edit(changes)) setArea({ start: point(target.top, target.left), end: point(target.bottom, target.right) })
  }
  const finish = useEffectEvent((cancel: boolean) => {
    if (!drag.current) return
    if (!cancel && drag.current === 'fill' && box && preview && handle) {
      apply(preview, (r, c) => {
        const sourceRow = box.top + ((r - box.top) % height + height) % height
        const sourceCol = box.left + ((c - box.left) % width + width) % width
        return fieldValue(rows[sourceRow], columns[sourceCol])
      }, box)
    }
    drag.current = null
    shiftAnchor.current = undefined
    setFill(undefined)
  })
  useEffect(() => {
    if (!enabled) return
    const up = () => finish(false)
    const cancel = () => finish(true)
    window.addEventListener('mouseup', up)
    window.addEventListener('blur', cancel)
    return () => { window.removeEventListener('mouseup', up); window.removeEventListener('blur', cancel) }
  }, [enabled])

  function onPointerDownCapture(e: PointerEvent) {
    // AG Grid 可在 mousedown 前先把焦点移到终点，提前保留 Shift 选区的起点。
    shiftAnchor.current = multi && e.button === 0 && e.shiftKey && box && targetCell(e.target) ? area?.start : undefined
  }
  function onMouseDownCapture(e: MouseEvent) {
    if (e.button !== 0) return
    const cell = targetCell(e.target)
    const p = cell && pointAt(cell)
    if (!cell || !p) return
    const rect = cell.getBoundingClientRect()
    if (handle && cell.hasAttribute('data-sheet-handle') && rect.right - e.clientX <= 13 && rect.bottom - e.clientY <= 13) {
      e.preventDefault(); e.stopPropagation()
      drag.current = 'fill'
      return
    }
    drag.current = 'select'
    setArea({ start: multi && e.shiftKey && area && box ? shiftAnchor.current ?? area.start : p, end: p })
  }
  function onMouseMoveCapture(e: MouseEvent) {
    if (!multi || !drag.current || !(e.buttons & 1)) return
    const cell = targetCell(e.target)
    const p = cell && pointAt(cell)
    if (!p) return
    if (drag.current === 'fill') {
      if (!fill || !same(fill, p)) setFill(p)
    } else if (area && !same(area.end, p)) setArea({ start: area.start, end: p })
  }
  function onFocusCapture(e: FocusEvent) {
    if (drag.current) return
    const cell = targetCell(e.target)
    const p = cell && pointAt(cell)
    if (p && (!area || !same(p, area.start))) setArea({ start: p, end: p })
  }
  function onKeyDownCapture(e: KeyboardEvent) {
    if (e.key === 'Escape' && targetCell(e.target)) {
      drag.current = null; setFill(undefined); setArea(undefined)
    }
  }
  function onCopyCapture(e: ClipboardEvent) {
    if (!box || editing?.clipboard === false || !targetCell(e.target)) return
    const data = rows.slice(box.top, box.bottom + 1).map(row =>
      columns.slice(box.left, box.right + 1).map(field => fieldValue(row, field)))
    e.preventDefault(); e.stopPropagation()
    e.clipboardData.setData('text/plain', toClipboard(data))
    sheet?.warn('已复制 ' + height + ' 行 × ' + width + ' 列')
  }
  function onPasteCapture(e: ClipboardEvent) {
    if (!box || disabled || editing?.clipboard === false || !targetCell(e.target)) return
    e.preventDefault(); e.stopPropagation()
    try {
      if (!e.clipboardData.types.includes('text/plain')) throw new Error('请粘贴 Excel 或纯文本数据')
      const data = fromClipboard(e.clipboardData.getData('text/plain'))
      if (data.length === 1 && data[0].length === 1) apply(box, () => data[0][0])
      else apply({ ...box, bottom: box.top + data.length - 1, right: box.left + data[0].length - 1 },
        (r, c) => data[r - box.top][c - box.left])
    } catch (error) { sheet?.warn(error instanceof Error ? error.message : '粘贴失败') }
  }
  const toolbar = sheet && <div className={'bt-actions ' + styles.selectionBar}>
    <span>{box ? '选中 ' + height + ' 行 × ' + width + ' 列' : multi ? '拖选单元格' : '点击单元格'}</span>
    {editing?.selectionSum !== undefined && <label><input type="checkbox" checked={editing.selectionSum}
      onChange={event => onSelectionSumChange?.(event.target.checked)} /> 选区求和</label>}
    {batch && editing?.batchEdit !== false && multi && <>
      <input aria-label="批量修改值" placeholder="输入统一值" value={batchValue} onChange={e => setBatchValue(e.target.value)} />
      <button type="button" disabled={!box} onClick={() => box && apply(box, () => batchValue)}>批量修改</button>
    </>}
    <small>{disabled ? '只读' : '双击编辑'}{editing?.clipboard !== false && (disabled ? ' · Ctrl+C' : ' · Ctrl+C / V')}{canFill && ' · 拖动右下角填充'}</small>
  </div>
  const summary = totals && <div className={styles.selectionSum} role="status"><b>选区合计</b>{totals}</div>
  return { toolbar, summary, bindings: sheet ? { onPointerDownCapture, onMouseDownCapture, onMouseMoveCapture, onFocusCapture, onCopyCapture, onPasteCapture, onKeyDownCapture } : {} }
}
