import { ConfigProvider, Table, Tag, theme } from 'antd'
import type { TableColumnsType } from 'antd'
import { useRef, type ThHTMLAttributes } from 'react'
import { formatCurrency } from '../../utils/formatCurrency/formatCurrency'
import { fieldValue } from '../../shared/businessTable/model'
import { columnWidth, maxColumnWidth, minColumnWidth } from '../../shared/businessTable/preferences'
import { AttachmentCell } from '../../shared/businessTable/AttachmentCell'
import type { RendererProps, TableRecord } from '../../shared/businessTable/types'
import styles from './AntRows.module.css'

interface ResizeOptions {
  id: string
  label: string
  width: number
  values: () => string[]
  commit: (width: number) => void
}

function HeaderCell({ children, resize, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { resize?: ResizeOptions }) {
  const drag = useRef<{ x: number; width: number; pointer: number } | null>(null)
  function clearDrag(handle: HTMLSpanElement) {
    drag.current = null
    handle.style.transform = ''
    delete handle.dataset.width
  }
  return <th {...props}>{children}
    {resize && <span className={styles.resize} role="separator" aria-orientation="vertical"
      tabIndex={0} aria-label={resize.label + '列宽'} title="拖动调整列宽，双击适应内容，方向键微调"
      aria-valuemin={minColumnWidth(resize.id)} aria-valuemax={maxColumnWidth} aria-valuenow={resize.width}
      onClick={e => e.stopPropagation()}
      onKeyDown={e => {
        e.stopPropagation()
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        e.preventDefault()
        resize.commit((e.currentTarget.parentElement?.offsetWidth ?? resize.width) + (e.key === 'ArrowRight' ? 8 : -8))
      }}
      onDoubleClick={e => {
        e.stopPropagation()
        const ctx = document.createElement('canvas').getContext('2d')
        if (!ctx) return
        ctx.font = getComputedStyle(e.currentTarget.parentElement!).font
        const width = resize.values().reduce((n, text) => Math.max(n, ctx.measureText(text).width), ctx.measureText(resize.label).width)
        resize.commit(Math.ceil(width) + 62)
      }}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary) return
        e.stopPropagation()
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, width: e.currentTarget.parentElement!.offsetWidth, pointer: e.pointerId }
      }}
      onPointerMove={e => {
        const start = drag.current
        if (!start || start.pointer !== e.pointerId) return
        const width = columnWidth(resize.id, start.width + e.clientX - start.x)
        e.currentTarget.style.transform = 'translateX(' + (width - start.width) + 'px)'
        e.currentTarget.dataset.width = width + ' px'
      }}
      onPointerUp={e => {
        const start = drag.current
        if (!start || start.pointer !== e.pointerId) return
        clearDrag(e.currentTarget)
        if (Math.abs(e.clientX - start.x) >= 2) resize.commit(start.width + e.clientX - start.x)
      }}
      onLostPointerCapture={e => clearDrag(e.currentTarget)}
    />}
  </th>
}
const components = { header: { cell: HeaderCell } }

export default function AntRows({
  fields, rows, selected, onSelect, onDetail, renderActions, actionWidth, onSort, columnsView, virtualHeight, onReachEnd,
  sorts, expansion, cellFormat, appearance, busy, maskedKeys, revealCell, showAttachmentColumn, onAttachments,
}: RendererProps) {
  const { token } = theme.useToken()
  const visible = fields.filter(field => !field.hidden)
  const pageIds = new Set(rows.map(row => row.id))
  const headerAlign = appearance.headerAlign ?? 'left'
  const headerBackground = appearance.headerColor ?? token.colorBgLayout
  const { widths, pinned, resize, resizable } = columnsView
  const sortLabels = new Map(sorts.map((s, i) => [s.key, (s.direction === 'asc' ? ' ↑' : ' ↓') + (i + 1)]))
  function sizing(id: string, label: string, fallback: number, values: ResizeOptions['values']) {
    const width = widths[id] ?? fallback
    const options: ResizeOptions = { id, label, width, values, commit: value => resize({ [id]: columnWidth(id, value) }) }
    return {
      key: id, width, fixed: pinned[id] === 'left' ? 'start' as const : pinned[id] === 'right' ? 'end' as const : false,
      onHeaderCell: () => ({ style: { textAlign: headerAlign }, resize: resizable ? options : undefined }),
    }
  }
  const columns: TableColumnsType<TableRecord> = visible.map(field => ({
    ...sizing('field:' + field.key, field.label, field.type === 'text' ? 176 : 140, () =>
      rows.map(row => {
        const value = fieldValue(row, field)
        return field.type === 'money' && Number.isFinite(Number(value)) ? formatCurrency(value) : String(value)
      })),
    title: field.label + (sorts.length > 1 ? sortLabels.get(field.key) ?? '' : ''),
    ellipsis: true,
    align: appearance.bodyAlign ?? 'left',
    sorter: !maskedKeys.has(field.key),
    sortOrder: sorts.length === 1 && sorts[0].key === field.key ? (sorts[0].direction === 'asc' ? 'ascend' : 'descend') : null,
    onCell: row => ({ style: cellFormat?.(row, field.key) }),
    render: (_, row) => {
      const value = fieldValue(row, field)
      if (value == null || value === '') return '—'
      if (maskedKeys.has(field.key) && revealCell) return revealCell(row, field, value)
      if (field.key === 'id' && onDetail) {
        return <button type="button" className={styles.id} style={{ color: cellFormat?.(row, field.key)?.color }} onClick={() => onDetail(row)}>{value}</button>
      }
      if (field.type === 'select') return cellFormat?.(row, field.key) ? <strong>{value}</strong> : <Tag>{value}</Tag>
      if (field.type === 'money' && Number.isFinite(Number(value))) return formatCurrency(value)
      return value
    },
  }))
  if (showAttachmentColumn) columns.push({
    ...sizing('__attachments', '附件', 168, () => rows.map(row => row.attachments?.[0]?.name ?? '')),
    title: '附件', align: appearance.bodyAlign,
    render: (_, row) => <AttachmentCell row={row} onOpen={onAttachments} />,
  })
  columns.push({
    key: '__row_actions', title: '操作', width: actionWidth, align: 'center', fixed: pinned.__row_actions ? 'end' : false,
    render: (_, row) => renderActions(row),
  })
  const rank = (key: string) => key === 'field:id' && pinned[key] ? -2 :
    pinned[key] === 'left' ? -1 : pinned[key] === 'right' ? 1 : 0
  columns.sort((a, b) => rank(String(a.key)) - rank(String(b.key)))

  return (
    <ConfigProvider theme={{ token: appearance.accentColor ? { colorPrimary: appearance.accentColor, colorLink: appearance.accentColor } : undefined, components: { Table: {
      headerColor: appearance.headerTextColor ?? token.colorTextHeading,
      headerBg: headerBackground,
      headerSortActiveBg: headerBackground,
      headerSortHoverBg: headerBackground,
    } } }}>
      <Table<TableRecord>
        className={styles.table}
        size={appearance.density === 'compact' ? 'small' : appearance.density === 'loose' ? 'large' : 'medium'}
        rowKey="id"
        columns={columns}
        components={components}
        dataSource={rows}
        pagination={false}
        bordered={appearance.grid}
        rowClassName={(_, index) => appearance.striped && index % 2 === 1 ? styles.striped : ''}
        virtual={!!virtualHeight}
        scroll={{ x: columns.reduce((width, column) => width + Number(column.width), expansion ? 88 : 48), y: virtualHeight }}
        onScroll={onReachEnd ? event => {
          const view = event.currentTarget
          if (view.scrollTop + view.clientHeight >= view.scrollHeight - 90) onReachEnd()
        } : undefined}
        expandable={expansion ? {
          columnWidth: 40, fixed: Object.values(pinned).includes('left'),
          expandedRowKeys: expansion.keys, onExpand: (_, row) => expansion.toggle(row.id),
          expandedRowRender: row => <div className="bt-detail-wrap">{expansion.render(row)}</div>,
          expandIcon: ({ record, expanded }) => <button className="bt-expand" type="button"
            aria-expanded={expanded} aria-label={(expanded ? '收起 ' : '展开 ') + record.id}
            onClick={() => expansion.toggle(record.id)}>{expanded ? '−' : '+'}</button>,
        } : undefined}
        rowSelection={{
          fixed: Object.values(pinned).includes('left'),
          columnWidth: 48,
          selectedRowKeys: selected.filter(id => pageIds.has(id)),
          onChange: keys => onSelect(keys.map(String).filter(id => pageIds.has(id))),
          getTitleCheckboxProps: () => ({ 'aria-label': '选择本页所有记录', disabled: busy }),
          getCheckboxProps: row => ({ 'aria-label': `选择 ${row.id}`, disabled: busy }),
        }}
        showSorterTooltip={false}
        sortDirections={['ascend', 'descend', 'ascend']}
        onChange={(_, __, sorter, extra) => {
          if (extra.action !== 'sort' || Array.isArray(sorter) || !sorter.columnKey || busy) return
          onSort(String(sorter.columnKey).slice('field:'.length))
        }}
      />
    </ConfigProvider>
  )
}
