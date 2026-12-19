import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  CellApiModule, CellStyleModule, ClientSideRowModelModule, ColumnApiModule, ColumnAutoSizeModule, DateEditorModule, LocaleModule, ScrollApiModule,
  NumberEditorModule, PinnedRowModule, RowApiModule, RowSelectionModule, SelectEditorModule,
  TextEditorModule, themeQuartz,
} from 'ag-grid-community'
import type { ColDef, GridApi, ICellRendererParams, RowSelectionOptions } from 'ag-grid-community'
import { AgGridReact } from 'ag-grid-react'
import { formatCurrency } from '../../utils/formatCurrency/formatCurrency'
import { fieldValue } from '../../shared/businessTable/model'
import { maxColumnWidth, minColumnWidth } from '../../shared/businessTable/preferences'
import type { RendererProps, TableField, TableRecord } from '../../shared/businessTable/types'
import styles from './GridRows.module.css'
import { AttachmentCell } from '../../shared/businessTable/AttachmentCell'
import { WorksheetLayout } from './columnLayout'
import { ColumnDragPreview } from './ColumnDragPreview'
import { SheetContext } from './sheetModel'
import { useRange } from './useRange'

const modules = [
  ClientSideRowModelModule, ColumnApiModule, ColumnAutoSizeModule, CellApiModule, CellStyleModule, ScrollApiModule, RowApiModule, RowSelectionModule, LocaleModule,
  TextEditorModule, NumberEditorModule, DateEditorModule, SelectEditorModule, PinnedRowModule,
]
// 工作表在当前页插入整行详情，仅用于展示，不进入勾选、编辑或业务行号。
const detail = Symbol('worksheetDetail')
type DetailRow = TableRecord & { [detail]: TableRecord }
function isDetail(row?: TableRecord): row is DetailRow {
  return !!row && detail in row
}
const Expansion = createContext<RendererProps['expansion']>(undefined)
function DetailCell({ data }: ICellRendererParams<TableRecord>) {
  const expansion = useContext(Expansion)
  return expansion && isDetail(data)
    ? <div className="bt-detail-wrap" tabIndex={0}>{expansion.render(data[detail])}</div> : null
}
function RowNumber({ data, value }: ICellRendererParams<TableRecord>) {
  const expansion = useContext(Expansion)
  if (!expansion || !data) return value
  const open = expansion.keys.includes(data.id)
  return <span className={styles.rowIndex}>
    <button type="button" className="bt-expand" aria-expanded={open}
      aria-label={(open ? '收起 ' : '展开 ') + data.id}
      onClick={event => { event.stopPropagation(); expansion.toggle(data.id) }}>{open ? '−' : '+'}</button>
    {value}
  </span>
}
const rowSelection: RowSelectionOptions<TableRecord> = {
  mode: 'multiRow', enableClickSelection: false, isRowSelectable: node => !isDetail(node.data),
}
// AG Grid 的 pinnedTopRowData 不参加内置勾选。冻结时用同一份受控选择处理全选和冻结行。
const FrozenChecks = createContext<Pick<RendererProps, 'rows' | 'selected' | 'onSelect' | 'busy'> | null>(null)
function FrozenCheckbox({ data }: { data?: TableRecord }) {
  const checks = useContext(FrozenChecks)
  if (!checks) return null
  const { selected, onSelect, rows, busy } = checks
  const checked = data ? selected.includes(data.id) : selected.length === rows.length
  return <input type="checkbox" aria-label={data ? '选择 ' + data.id : '选择全部已加载记录'} disabled={busy}
    className={styles.frozenCheck} checked={checked}
    ref={el => { if (el) el.indeterminate = !data && !!selected.length && !checked }}
    onChange={event => {
      if (!data) onSelect(event.target.checked ? rows.map(row => row.id) : [])
      else onSelect(event.target.checked ? [...selected, data.id] : selected.filter(id => id !== data.id))
    }} />
}
const frozenSelection: RowSelectionOptions<TableRecord> = { ...rowSelection, headerCheckbox: false }
const selectionColumn = { width: 42, minWidth: 42, maxWidth: 42, resizable: false, lockPosition: 'left' as const, suppressMovable: true, lockPinned: true }
const localeText = {
  loadingOoo: '加载中…', ariaRowSelect: '选择记录', ariaRowDeselect: '取消选择记录',
  ariaRowToggleSelection: '按空格切换选择', ariaRowSelectAll: '按空格切换本页所有记录的选择状态',
}

function editor(field: TableField): ColDef<TableRecord> {
  if (field.type === 'select') {
    const values = field.options ?? []
    return {
      cellDataType: 'text',
      cellEditor: 'agSelectCellEditor',
      cellEditorParams: { values: field.required || values.includes('') ? values : ['', ...values] },
    }
  }
  if (field.type === 'number' || field.type === 'money') {
    return {
      cellDataType: 'number', cellEditor: 'agNumberCellEditor',
      cellEditorParams: {
        min: field.min, max: field.max, precision: field.type === 'money' ? 2 : undefined,
        step: field.integer ? 1 : field.type === 'money' ? 0.01 : undefined,
      },
    }
  }
  if (field.type === 'date') return {
    cellDataType: 'dateTimeString', cellEditor: 'agDateStringCellEditor',
    valueParser: ({ oldValue, newValue }) => {
      const value = String(newValue ?? '').slice(0, 16).replace('T', ' ')
      const previous = String(oldValue ?? '').replace('T', ' ')
      return value === previous || (previous.length === 10 && previous + ' 00:00' === value) ? oldValue : value
    },
  }
  return { cellDataType: 'text', cellEditor: 'agTextCellEditor' }
}

export default function GridRows({
  fields, rows, selected, onSelect, renderActions, actionWidth, maskedKeys, revealCell, onCellEdit, onSort, columnsView,
  sorts, expansion, cellFormat, appearance, busy, readOnly, showAttachmentColumn, onAttachments, versionCheck, virtualHeight, onReachEnd,
}: RendererProps) {
  const layout = useContext(WorksheetLayout)
  const sheet = useContext(SheetContext)
  const gridRef = useRef<HTMLDivElement>(null)
  const range = useRange(gridRef, rows, fields, columnsView, busy || readOnly)
  const { pinned, widths, order, resizable } = columnsView
  const numberWidth = expansion ? 86 : 46
  const rowNumbers = useMemo(() => new Map(rows.map((row, index) => [row.id, index + 1])), [rows])
  const openKeys = expansion?.keys
  const gridRows = useMemo(() => {
    if (!openKeys?.length) return rows
    const open = new Set(openKeys)
    const result: TableRecord[] = []
    for (const row of rows) {
      result.push(row)
      if (open.has(row.id)) {
        const child: DetailRow = { id: row.id, values: {}, [detail]: row }
        result.push(child)
      }
    }
    return result
  }, [rows, openKeys])
  const pinStart = Object.values(pinned).includes('left')
  const apiRef = useRef<GridApi<TableRecord> | null>(null)
  const editing = useRef<{ id: string; column: string; version: TableRecord['version'] } | null>(null)
  const dragStartOrder = useRef<string[] | null>(null)
  const syncSelection = useCallback(() => {
    const api = apiRef.current
    if (!api || api.isDestroyed()) return
    const saved = new Set(selected)
    api.forEachNode(node => {
      if (!node.data || isDetail(node.data)) return
      const checked = saved.has(node.data.id)
      if (node.isSelected() !== checked) node.setSelected(checked, false, 'api')
    })
  }, [selected])
  useEffect(syncSelection, [syncSelection])

  const { grid = true, headerColor, headerTextColor, striped, density, bodyAlign, headerAlign, accentColor } = appearance
  const rowHeight = density === 'compact' ? 32 : density === 'loose' ? 52 : 40
  const requestedRows = Math.max(0, Math.trunc(layout.editing?.frozenRows ?? 0))
  const [gridHeight, setGridHeight] = useState(0)
  useEffect(() => {
    if (!requestedRows || !gridRef.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setGridHeight(Math.floor(entry.contentRect.height)))
    observer.observe(gridRef.current)
    return () => observer.disconnect()
  }, [requestedRows])
  // 保留表头、可滚动的业务行和横向滚动条，避免在矮屏设备上冻结整个内容区。
  const freeze = Math.max(0, Math.min(requestedRows, rows.length - 1,
    Math.floor(((gridHeight || virtualHeight || 480) - 20) / rowHeight) - 2))
  const frozen = useMemo(() => freeze ? rows.slice(0, freeze) : undefined, [rows, freeze])
  const selection = useMemo(() => ({ ...selectionColumn, pinned: pinStart ? 'left' as const : false as const,
    ...(freeze && { headerComponent: FrozenCheckbox,
      cellRendererSelector: ({ node }: ICellRendererParams<TableRecord>) => node.rowPinned ? { component: FrozenCheckbox } : undefined }),
  }), [pinStart, freeze])
  const body = useMemo(() => {
    if (!frozen) return gridRows
    const ids = new Set(frozen.map(row => row.id))
    return gridRows.filter(row => isDetail(row) || !ids.has(row.id))
  }, [frozen, gridRows])
  const gridTheme = useMemo(() => themeQuartz.withParams({
    fontFamily: 'inherit', accentColor: accentColor ?? 'var(--app-primary, #216651)',
    backgroundColor: 'var(--app-surface, #ffffff)', foregroundColor: 'var(--app-text, #27372f)',
    borderColor: 'var(--app-border, #d8e3dd)', headerBackgroundColor: headerColor ?? 'var(--app-elevated, #eff6f1)',
    headerTextColor: headerTextColor ?? 'var(--app-heading, #264637)',
    oddRowBackgroundColor: striped ? 'color-mix(in srgb, var(--app-text, #27372f) 4%, var(--app-surface, #ffffff))' : 'var(--app-surface, #ffffff)',
    columnBorder: grid, headerColumnBorder: grid, rowBorder: true,
    spacing: 5, wrapperBorderRadius: 6,
  }), [grid, headerColor, headerTextColor, striped, accentColor])

  const columns = useMemo<ColDef<TableRecord>[]>(() => {
    // AG Grid 37 把普通单元格的空格选行绑定到鼠标点击选行。保留单击定位、双击编辑的行为。
    const selectWithSpace: ColDef<TableRecord>['suppressKeyboardEvent'] = ({ api, node, event, editing }) => {
      if (event.key !== ' ' || editing || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        !(event.target instanceof HTMLElement) || !event.target.matches('[role="gridcell"]')) return false
      event.preventDefault()
      if (busy || event.repeat || node.rowPinned || !node.selectable || node.rowIndex == null) return true
      const anchor = event.shiftKey ? api.getSelectedNodes().at(-1)?.rowIndex : null
      if (anchor == null) {
        node.setSelected(!node.isSelected(), false, 'spaceKey')
      } else {
        const nodes = []
        const end = Math.max(anchor, node.rowIndex)
        for (let index = Math.min(anchor, node.rowIndex); index <= end; index++) {
          const row = api.getDisplayedRowAtIndex(index)
          if (row?.selectable) nodes.push(row)
        }
        api.setNodesSelected({ nodes, newValue: true, source: 'spaceKey' })
      }
      return true
    }

    function sizing(id: string, fallback: number, flex: number): ColDef<TableRecord> {
      const fixedWidth = widths[id] !== undefined || pinned[id] || !flex
      return {
        pinned: pinned[id] ?? null, lockPinned: true, resizable,
        minWidth: fixedWidth ? minColumnWidth(id) : fallback === 176 ? 146 : 122,
        maxWidth: maxColumnWidth, width: widths[id] ?? fallback, flex: fixedWidth ? null : flex,
        suppressMovable: id === 'field:id' || !!pinned[id],
      }
    }
    const definitions: ColDef<TableRecord>[] = fields.map(field => {
      const editable = !busy && !readOnly && field.key !== 'id' && !field.readonly && !field.derive
      const priority = sorts.findIndex(s => s.key === field.key)
      const arrow = priority < 0 ? '' : (sorts[priority].direction === 'asc' ? ' ↑' : ' ↓') + (sorts.length > 1 ? priority + 1 : '')
      return {
        ...editor(field),
        suppressKeyboardEvent: selectWithSpace,
        colId: 'field:' + field.key,
        hide: !!field.hidden,
        lockPosition: field.key === 'id' ? 'left' : false,
        ...sizing('field:' + field.key, field.type === 'text' ? 176 : 140, field.type === 'text' ? 1.4 : 1),
        headerName: field.label + arrow,
        headerClass: maskedKeys.has(field.key) ? undefined : styles.sortable,
        cellRenderer: maskedKeys.has(field.key) && revealCell
          ? ({ data, value }: ICellRendererParams<TableRecord>) => data && value ? revealCell(data, field, value) : '—'
          : undefined,
        editable: field.editableRows ? ({ data }) => !!data && editable && !!field.editableRows?.includes(data.id) : editable, sortable: false,
        valueGetter: ({ data }) => data ? fieldValue(data, field) : '',
        valueFormatter: ({ value }) => {
          if (value == null || value === '') return '—'
          if (field.type === 'money' && Number.isFinite(Number(value))) return formatCurrency(value)
          return String(value)
        },
        cellStyle: ({ data }) => {
          const format = data && cellFormat?.(data, field.key)
          return { textAlign: bodyAlign ?? 'left', color: format?.color ?? '', backgroundColor: format?.backgroundColor ?? '' }
        },
        suppressHeaderKeyboardEvent: ({ event }) => {
          if (event.key !== 'Enter' && event.key !== ' ') return false
          event.preventDefault()
          if (!busy) onSort(field.key)
          return true
        },
      }
    })
    definitions.push({
      colId: '__attachments', headerName: '附件', hide: !showAttachmentColumn, ...sizing('__attachments', 168, 0),
      suppressKeyboardEvent: selectWithSpace,
      sortable: false, editable: false, cellStyle: { textAlign: bodyAlign ?? 'left' },
      cellRenderer: ({ data }: ICellRendererParams<TableRecord>) => data && <AttachmentCell row={data} onOpen={onAttachments} />,
    })
    const rank = new Map(order.map((id, index) => [id, index]))
    definitions.sort((a, b) => (rank.get(a.colId!) ?? rank.size) - (rank.get(b.colId!) ?? rank.size))
    return [
      {
        colId: '__row_number', headerName: '#', width: numberWidth, minWidth: numberWidth, maxWidth: numberWidth, pinned: pinStart ? 'left' : null,
        sortable: false, resizable: false, suppressMovable: true, lockPosition: 'left', lockPinned: true, cellClass: styles.number,
        valueGetter: ({ data }) => data ? rowNumbers.get(data.id) : '',
        cellRenderer: RowNumber,
        suppressKeyboardEvent: ({ event, data }) => {
          if (!data || !expansion || event.key !== 'Enter' || isDetail(data)) return false
          event.preventDefault()
          expansion.toggle(data.id)
          return true
        },
      },
      ...definitions,
      {
        colId: '__row_actions', headerName: '操作', width: actionWidth, sortable: false, lockPosition: 'right', lockPinned: true, suppressMovable: true,
        pinned: pinned.__row_actions ?? null, resizable: false, suppressAutoSize: true,
        cellRenderer: ({ data }: ICellRendererParams<TableRecord>) => data && renderActions(data),
        suppressKeyboardEvent: ({ event }) => {
          if (event.key !== 'Tab' || !(event.target instanceof HTMLElement)) return false
          const cell = event.target.closest('[role="gridcell"]')
          if (!cell) return false
          const buttons = [...cell.querySelectorAll<HTMLButtonElement>('button:enabled')]
          const current = buttons.findIndex(button => button === event.target)
          const next = current < 0 && event.shiftKey ? buttons.length - 1 : current + (event.shiftKey ? -1 : 1)
          if (!buttons[next]) return false
          event.preventDefault()
          buttons[next].focus()
          return true
        },
      },
    ]
  }, [fields, sorts, numberWidth, rowNumbers, cellFormat, expansion, busy, readOnly, bodyAlign, onSort, renderActions, actionWidth, maskedKeys, revealCell, order, showAttachmentColumn, onAttachments, pinned, widths, resizable, pinStart])

  function commitVisibleOrder(api: GridApi<TableRecord>) {
    const movable = columns.filter(c => c.colId && !c.lockPosition)
    const visibleIds = new Set(movable.filter(c => !c.hide && !c.suppressMovable).map(c => c.colId!))
    const visibleOrder = api.getAllDisplayedColumns().map(c => c.getColId()).filter(id => visibleIds.has(id))
    if (visibleOrder.length !== visibleIds.size) return
    // 隐藏列保留原来的槽位，只重排当前可见列。
    let index = 0
    const next = movable.map(c => !visibleIds.has(c.colId!) ? c.colId! : visibleOrder[index++])
    if (next.some((id, i) => id !== movable[i].colId)) columnsView.move(next)
  }

  return <>
    {range.toolbar}
    <div className={styles.grid} ref={gridRef} {...range.bindings} data-header-align={headerAlign ?? 'left'} data-movable={layout.enabled}
      style={{ '--worksheet-move-duration': layout.animated ? layout.duration + 'ms' : '0ms',
        '--sheet-edited': layout.editing?.dirtyColor,
        height: `min(72vh, ${virtualHeight ?? ((rows.length + 1) * rowHeight + (gridRows.length - rows.length) * 168 + 20)}px)` } as CSSProperties}
      onKeyDownCapture={event => {
        range.bindings.onKeyDownCapture?.(event)
        if (!layout.enabled || !['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return
        const header = (event.target as HTMLElement).closest('[role="columnheader"]')
        const api = apiRef.current
        if (!header || !api) return
        const movable = api.getAllDisplayedColumns().filter(col => !col.getColDef().lockPosition && !col.getColDef().suppressMovable)
        const index = movable.findIndex(col => col.getColId() === header.getAttribute('col-id'))
        if (index < 0) return
        event.preventDefault()
        event.stopPropagation()
        const neighbor = movable[index + (event.key === 'ArrowLeft' ? -1 : 1)]
        if (neighbor) api.moveColumns([movable[index]], api.getAllGridColumns().indexOf(neighbor))
      }}>
      <Expansion.Provider value={expansion}>
      <FrozenChecks.Provider value={frozen ? { rows, selected, onSelect, busy } : null}>
      <AgGridReact<TableRecord>
        modules={modules}
        dragAndDropImageComponent={ColumnDragPreview}
        suppressMoveWhenColumnDragging={false}
        suppressMovableColumns={!layout.enabled}
        suppressColumnMoveAnimation={!layout.animated}
        suppressDragLeaveHidesColumns
        onDragStarted={({ target, api }) => {
          if (layout.enabled && target.closest('[role="columnheader"]')) {
            dragStartOrder.current = api.getAllGridColumns().map(c => c.getColId())
          }
        }}
        onDragStopped={({ api }) => {
          if (dragStartOrder.current) commitVisibleOrder(api)
          dragStartOrder.current = null
        }}
        onDragCancelled={({ api }) => {
          const original = dragStartOrder.current
          dragStartOrder.current = null
          if (original) api.applyColumnState({ state: original.map(colId => ({ colId })), applyOrder: true })
        }}
        onColumnMoved={({ api, finished, source }) => {
          if (finished && !dragStartOrder.current && layout.enabled && (source === 'uiColumnMoved' || source === 'api')) commitVisibleOrder(api)
        }}
        theme={gridTheme}
        rowHeight={rowHeight}
        headerHeight={rowHeight}
        localeText={localeText}
        loading={busy}
        rowData={body}
        pinnedTopRowData={frozen}
        isFullWidthRow={({ rowNode }) => isDetail(rowNode.data)}
        fullWidthCellRenderer={DetailCell}
        getRowHeight={({ data }) => isDetail(data) ? 168 : undefined}
        columnDefs={columns}
        getRowId={({ data }) => (isDetail(data) ? 'detail:' : 'row:') + data.id}
        rowSelection={frozen ? frozenSelection : rowSelection}
        selectionColumnDef={selection}
        onColumnResized={({ finished, source, columns, column }) => {
          if (!finished || !resizable || (source !== 'uiColumnResized' && source !== 'autosizeColumns')) return
          const changed: Record<string, number> = {}
          for (const item of columns ?? (column ? [column] : [])) {
            const id = item.getColId()
            if ((id.startsWith('field:') || id === '__attachments') && widths[id] !== item.getActualWidth())
              changed[id] = item.getActualWidth()
          }
          if (Object.keys(changed).length) columnsView.resize(changed)
        }}
        animateRows={false}
        readOnlyEdit
        enterNavigatesVerticallyAfterEdit={layout.editing?.continuousEdit !== false}
        stopEditingWhenCellsLoseFocus
        onGridReady={({ api }) => {
          apiRef.current = api
          syncSelection()
        }}
        onRowDataUpdated={syncSelection}
        onBodyScrollEnd={onReachEnd ? ({ api, direction }) => {
          if (direction === 'vertical' && api.getLastDisplayedRowIndex() >= body.length - 3) onReachEnd()
        } : undefined}
        onSelectionChanged={({ source, api }) => {
          if (busy || !['checkboxSelected', 'spaceKey', 'keyboardSelectAll', 'uiSelectAll'].includes(source)) return
          const ids = api.getSelectedRows().filter(row => !isDetail(row)).map(row => row.id)
          if (frozen) ids.push(...frozen.filter(row => selected.includes(row.id)).map(row => row.id))
          onSelect(ids)
        }}
        onColumnHeaderClicked={({ column }) => {
          const id = column.getId()
          if (!busy && id.startsWith('field:')) onSort(id.slice('field:'.length))
        }}
        onCellEditingStarted={({ data, column }) => {
          sheet?.setEditing(true)
          // 编辑器打开后若外部推送替换了行，提交仍要携带开始编辑时的版本。
          editing.current = versionCheck && data ? { id: data.id, column: column.getColId(), version: data.version } : null
        }}
        onCellEditingStopped={() => sheet?.setEditing(false)}
        onCellEditRequest={({ data, column, newValue, oldValue }) => {
          if (busy || readOnly || isDetail(data) || newValue === oldValue) return
          const key = column.getColId().slice('field:'.length)
          const field = fields.find(item => item.key === key)
          if (!field || field.key === 'id' || field.readonly || field.derive || (field.editableRows && !field.editableRows.includes(data.id))) return
          const value = newValue ?? ''
          const snapshot = editing.current
          editing.current = null
          const row = versionCheck && snapshot?.id === data.id && snapshot.column === column.getColId()
            ? { ...data, version: snapshot.version } : data
          if (typeof value !== 'string' && typeof value !== 'number') return
          if (sheet) sheet.edit([{ id: row.id, key, value, snapshot: row }])
          else onCellEdit(row, key, value)
        }}
      />
      </FrozenChecks.Provider>
      </Expansion.Provider>
    </div>
    {range.summary}
  </>
}
