import { useMemo } from 'react'
import type { CustomDragAndDropImageProps } from 'ag-grid-react'
import type { TableRecord } from '../../shared/businessTable/types'
import styles from './GridRows.module.css'

export function ColumnDragPreview({ api, dragSource, label }: CustomDragAndDropImageProps<TableRecord>) {
  // 只在拿起列时读取可见行。移动浮层的位置由表格自身处理。
  const preview = useMemo(() => {
    const column = dragSource.getDragItem().columns?.[0]
    if (!column) return undefined
    const viewport = api.getVerticalPixelRange()
    const rows = api.getRenderedNodes()
      .filter(node => !node.id?.startsWith('detail:') && node.rowTop != null && node.rowTop < viewport.bottom && node.rowTop + (node.rowHeight ?? 0) > viewport.top)
      .sort((a, b) => (a.rowTop ?? 0) - (b.rowTop ?? 0))
      .map(node => {
        const files = node.data?.attachments
        const text = column.getColId() === '__attachments'
          ? (files?.length ? files[0].name + (files.length > 1 ? ' +' + (files.length - 1) : '') : '—')
          : api.getCellValue({ rowNode: node, colKey: column, useFormatter: true })
        return { id: node.id, height: node.rowHeight ?? 40, text }
      })
    return { width: column.getActualWidth(), rows, title: column.getColDef().headerName }
  }, [api, dragSource])

  return <div aria-hidden="true" className={styles.dragPreview} style={{ width: preview?.width }}>
    <strong>{preview?.title ?? label}</strong>
    {preview?.rows.map(row => <span key={row.id} style={{ lineHeight: row.height + 'px' }}>{row.text}</span>)}
  </div>
}
