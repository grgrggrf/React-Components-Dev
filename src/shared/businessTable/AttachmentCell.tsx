import type { TableRecord } from './types'

export function AttachmentCell({ row, onOpen }: { row: TableRecord; onOpen: (row: TableRecord) => void }) {
  const files = row.attachments
  if (!files?.length) return <span aria-label="无附件">—</span>
  return <button type="button" className="bt-attachment-cell" aria-label={`查看 ${row.id} 的 ${files.length} 个附件`}
    onClick={event => { event.stopPropagation(); onOpen(row) }}>
    <span>{files[0].name}</span>{files.length > 1 && <small>+{files.length - 1}</small>}
  </button>
}
