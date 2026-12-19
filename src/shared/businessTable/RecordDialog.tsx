import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, MouseEvent, ReactNode } from 'react'
import { downloadBlob } from '../../utils/downloadBlob/downloadBlob'
import { prepareAttachmentForUpload } from '../../utils/prepareAttachmentForUpload/prepareAttachmentForUpload'
import { resolveHttpUrl } from '../../utils/resolveHttpUrl/resolveHttpUrl'
import type { PreparedAttachment } from '../../utils/prepareAttachmentForUpload/prepareAttachmentForUpload'
import { fieldValue } from './model'
import type { TableAttachment, TableField, TableRecord } from './types'
import './dialogs.css'

interface ModalProps {
  title: string
  onClose: () => void
  busy?: boolean
  children: ReactNode
}

// 原生 dialog 的遮罩与弹窗内边距都会以 dialog 本身作为事件目标。
function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false
  const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom
}

/** 原生模态框负责焦点圈定、Escape 和关闭后的焦点恢复。 */
export function TableModal({ title, onClose, busy, children }: ModalProps) {
  const element = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()
  useEffect(() => {
    const dialog = element.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={element} className="bt-dialog" aria-labelledby={titleId}
      onPointerDown={event => {
        pressedBackdrop.current = !busy && event.isPrimary && event.button === 0 && isBackdrop(event)
      }}
      onPointerCancel={() => { pressedBackdrop.current = false }}
      onClick={event => {
        const dismiss = pressedBackdrop.current && !busy && event.button === 0 && isBackdrop(event)
        pressedBackdrop.current = false
        if (dismiss) {
          event.stopPropagation()
          onClose()
        }
      }}
      onCancel={event => {
        event.preventDefault()
        event.stopPropagation()
        if (!busy) onClose()
      }}>
      <div className="bt-dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="bt-dialog-close" aria-label={'关闭' + title} disabled={busy} onClick={onClose}>×</button>
      </div>
      {children}
    </dialog>
  )
}

const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp']
const videoExtensions = ['mp4', 'm4v', 'mov', 'webm', 'ogv', 'avi', 'mkv']
const supportedExtensions = new Set([
  ...imageExtensions, ...videoExtensions, 'doc', 'docx', 'ppt', 'pptx',
  'xls', 'xlsx', 'pdf', 'csv', 'txt', 'odt', 'ods', 'odp',
])
const accept = Array.from(supportedExtensions, ext => '.' + ext).join(',')

function extension(name: string) {
  return /\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? ''
}

function sizeLabel(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return Math.ceil(bytes / 1024) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

type Preview = { attachment: TableAttachment; src: string }

function AttachmentPreview({ attachment, src, onClose }: Preview & { onClose: () => void }) {
  const [failed, setFailed] = useState(false)
  return (
    <TableModal title={attachment.name} onClose={onClose}>
      {src && !failed && (videoExtensions.includes(extension(attachment.name))
        ? <video controls playsInline preload="metadata" className="bt-media" src={src} onError={() => setFailed(true)} />
        : <img className="bt-media" alt={attachment.name} src={src} onError={() => setFailed(true)} />)}
      {failed && <p role="status">当前浏览器无法预览此文件，可以下载后查看。</p>}
      <div className="bt-dialog-actions">
        {src && <a href={src} download={attachment.name} target="_blank" rel="noopener noreferrer">下载原件</a>}
        <button type="button" onClick={onClose}>关闭预览</button>
      </div>
    </TableModal>
  )
}

const originalKeys = new WeakMap<File, string>()
function fileKey(file: File) {
  return originalKeys.get(file) ?? JSON.stringify([file.name, file.size, file.lastModified])
}

const preparationNotes: Partial<Record<PreparedAttachment['reason'], string>> = {
  unsupported: '当前浏览器或媒体格式不支持转码',
  failed: '本机未能完成压缩',
  'budget-too-low': '目标体积过小',
  'no-gain': '压缩后未变小',
  gif: '保留 GIF', animated: '保留动画', vector: '保留矢量图',
}
type PendingFile = { file: File; controller: AbortController }
interface AttachmentListProps {
  files: TableAttachment[]
  limitMB?: number
  onChange?: (files: TableAttachment[]) => void
  onProcessingChange?: (busy: boolean) => void
}

/** 先串行处理所选文件，再一次性加入草稿。关闭弹窗会终止整个队列。 */
function AttachmentList({ files, limitMB, onChange, onProcessingChange }: AttachmentListProps) {
  const [preview, setPreview] = useState<Preview>()
  useEffect(() => {
    if (preview?.attachment.file) return () => URL.revokeObjectURL(preview.src)
  }, [preview])
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<PendingFile[]>([])
  const [active, setActive] = useState<{ file: File; percent?: number }>()
  const batch = useRef<PendingFile[] | null>(null)
  useEffect(() => () => {
    const jobs = batch.current
    if (!jobs) return
    batch.current = null
    for (const job of jobs) job.controller.abort()
    onProcessingChange?.(false)
  }, [onProcessingChange])

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (batch.current || !onChange || !selected.length) return
    const known = new Set(files.flatMap(item => item.file ? [fileKey(item.file)] : []))
    const notes: string[] = []
    const jobs: PendingFile[] = []
    for (const file of selected) {
      const key = fileKey(file)
      if (!supportedExtensions.has(extension(file.name))) notes.push(file.name + ' 格式不支持')
      else if (known.has(key)) notes.push(file.name + ' 已添加')
      else { known.add(key); jobs.push({ file, controller: new AbortController() }) }
    }
    if (!jobs.length) { setNotice(notes.join('；')); return }
    batch.current = jobs
    setNotice('')
    setPending(jobs)
    onProcessingChange?.(true)
    const next = [...files]
    try {
      for (const { file, controller } of jobs) {
        if (batch.current !== jobs) return
        const { signal } = controller
        if (signal.aborted) continue
        setActive({ file })
        try {
          const prepared = await prepareAttachmentForUpload(file, {
            maxBytes: limitMB === undefined ? undefined : Math.min(Number.MAX_SAFE_INTEGER, Math.floor(limitMB * 1024 * 1024)),
            signal, onProgress: fraction => { if (!signal.aborted) setActive({ file, percent: Math.round(fraction * 100) }) },
          })
          if (signal.aborted) continue
          const note = preparationNotes[prepared.reason]
          if (!prepared.metLimit) {
            notes.push(file.name + ' 未添加（' + (note ? note + '，' : '') + sizeLabel(prepared.finalBytes) + ' 超过 ' + limitMB + ' MB）')
            continue
          }
          const output = prepared.file
          originalKeys.set(output, fileKey(file))
          next.push({ name: output.name, size: output.size, file: output })
          if (prepared.reason === 'compressed') notes.push(file.name + ' 从 ' + sizeLabel(file.size) + ' 压至 ' + sizeLabel(output.size))
          else if (note) notes.push(file.name + '（' + note + '，已添加原件）')
        } catch {
          if (!signal.aborted) notes.push(file.name + ' 处理失败，未添加')
        } finally {
          if (batch.current === jobs) setPending(previous => previous.filter(job => job.file !== file))
        }
      }
      if (batch.current === jobs) {
        if (next.length > files.length) onChange(next)
        setNotice(['共 ' + next.length + ' 个附件', ...notes].join('；'))
      }
    } finally {
      if (batch.current === jobs) {
        batch.current = null
        setActive(undefined)
        setPending([])
        onProcessingChange?.(false)
      }
    }
  }
  return (
    <fieldset className="bt-attachments">
      <legend>附件{onChange && '（选填）'}</legend>
      {onChange && <div className="bt-file-tools">
        <label className="bt-file-picker">添加附件<input type="file" multiple accept={accept} disabled={!!active || pending.length > 0} onChange={pick} /></label>
        <small>图片、视频、Word、PPT、Excel、PDF 等{limitMB !== undefined && ` · 每个文件最多 ${limitMB} MB`}</small>
      </div>}
      {pending.length > 0 && <ul className="bt-file-list">{pending.map(job =>
        <li key={fileKey(job.file)}>
          <span>{job.file.name} <small>{active?.file === job.file ? '处理中' + (active.percent === undefined ? '…' : ' ' + active.percent + '%') : '等待处理'}</small></span>
          <button type="button" aria-label={'取消处理 ' + job.file.name} onClick={() => {
            job.controller.abort()
            setPending(previous => previous.filter(item => item !== job))
          }}>取消处理</button>
        </li>)}</ul>}
      {files.length === 0 && !onChange && <span>暂无附件</span>}
      {files.length > 0 && <ul className="bt-file-list">{files.map((file, index) => {
        const local = file.file
        const url = resolveHttpUrl(file.url, { baseUrl: globalThis.document?.baseURI }) ?? ''
        const downloadable = !!(local || url)
        const ext = extension(file.name)
        const size = file.size ?? file.file?.size
        return <li key={index}>
          <span>{file.name}{size !== undefined && <small> · {sizeLabel(size)}</small>}</span>
          <div className="bt-file-actions">
            {downloadable && (imageExtensions.includes(ext) || videoExtensions.includes(ext)) &&
              <button type="button" aria-label={'预览 ' + file.name}
                onClick={() => setPreview({ attachment: file, src: local ? URL.createObjectURL(local) : url })}>预览</button>}
            {local ? <button type="button" aria-label={'下载 ' + file.name} onClick={() => downloadBlob(local, file.name)}>下载</button>
              : url && <a href={url} download={file.name} rel="noopener noreferrer" target="_blank" aria-label={'下载 ' + file.name}>下载</a>}
            {onChange && <button type="button" disabled={!!active || pending.length > 0} aria-label={'移除 ' + file.name} onClick={() => {
              onChange(files.filter((_, i) => i !== index))
              setNotice('已移除 ' + file.name)
            }}>移除</button>}
          </div>
        </li>
      })}</ul>}
      {notice && <small role="status">{notice}</small>}
      {preview && <AttachmentPreview {...preview} onClose={() => setPreview(undefined)} />}
    </fieldset>
  )
}

export function RecordAttachments({ row, onClose }: { row: TableRecord; onClose: () => void }) {
  return <TableModal title={row.id + ' · 附件'} onClose={onClose}>
    <AttachmentList files={row.attachments ?? []} />
  </TableModal>
}

interface RecordDialogProps {
  policyKey?: string
  initialError?: string
  mode: 'create' | 'edit' | 'detail'
  row: TableRecord
  fields: TableField[]
  onClose: () => void
  onSave: (row: TableRecord) => Promise<void>
  allowAttachments: boolean
  maxAttachmentSizeMB?: number
  noun: string
}

export default function RecordDialog({ mode, row, fields, onClose, onSave, allowAttachments, maxAttachmentSizeMB, noun, policyKey, initialError = '' }: RecordDialogProps) {
  const [initialPolicy] = useState(policyKey)
  const limitMB = maxAttachmentSizeMB !== undefined && Number.isFinite(maxAttachmentSizeMB) && maxAttachmentSizeMB > 0 ? maxAttachmentSizeMB : undefined
  const [draft, setDraft] = useState<TableRecord>(() => ({ ...row, values: { ...row.values }, attachments: row.attachments?.slice() }))
  const [error, setError] = useState(initialError)
  const [saving, setSaving] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const savingRef = useRef(false)
  const viewOnly = mode === 'detail'
  const formFields: TableField[] = fields.some(field => field.key === 'id')
    ? fields : [{ key: 'id', type: 'text', label: '编号', required: true }, ...fields]
  const title = mode === 'detail' ? noun + '详情' : (mode === 'create' ? '新增' : '编辑') + noun

  function setValue(key: string, value: string) {
    setError('')
    setDraft(previous => key === 'id' ? { ...previous, id: value } : {
      ...previous, values: { ...previous.values, [key]: value },
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (viewOnly || preparing || savingRef.current) return
    // 编辑期间上限可能变更，只重新核对本次新增的本地文件。
    if (limitMB !== undefined) {
      const oversized = draft.attachments?.find(item => item.file && item.file.size > limitMB * 1024 * 1024 && !row.attachments?.includes(item))
      if (oversized) { setError(oversized.name + ' 超过 ' + limitMB + ' MB，请移除后保存。'); return }
    }
    const record: TableRecord = { ...draft, id: draft.id.trim(), values: { ...draft.values } }
    for (const field of formFields) {
      if (field.key === 'id' || field.readonly || field.derive || (field.editableRows && !field.editableRows.includes(row.id))) continue
      const raw = record.values[field.key]
      if (typeof raw !== 'string') continue
      const value = raw.trim()
      if (field.type === 'number' || field.type === 'money') record.values[field.key] = value ? Number(value) : ''
      else if (field.type === 'date' && value) record.values[field.key] = value.length === 10 ? value + ' 00:00' : value.replace('T', ' ')
      else record.values[field.key] = value
    }
    savingRef.current = true
    try {
      // 所有写入入口统一在工作区校验，本地编辑会先合并受保护字段的原值。
      setSaving(true)
      setError('')
      await onSave(record)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存失败，请重试。')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  if (initialPolicy !== policyKey) return <TableModal title={title} onClose={onClose} busy={saving}>
    <p role="alert">权限已变化。{viewOnly ? '请关闭后重新查看。' : '已暂停提交，当前草稿保留至关闭窗口或切换账号。'}</p>
    <div className="bt-dialog-actions"><button type="button" onClick={onClose}>{viewOnly ? '关闭' : '放弃草稿并关闭'}</button></div>
  </TableModal>
  return (
    <TableModal title={title} onClose={onClose} busy={saving}>
      <form onSubmit={submit}>
        <fieldset disabled={saving} className="bt-record-fields">
          {formFields.filter(field => !field.derive || viewOnly).map(field => {
            const value = fieldValue(draft, field) ?? ''
            const readOnly = field.key === 'id' ? mode === 'edit' : field.readonly || (field.editableRows && !field.editableRows.includes(row.id))
            const date = String(value).replace(' ', 'T')
            const step = field.integer ? 1 : field.type === 'money' ? '0.01' : field.type === 'number' ? 'any' : undefined
            return <label key={field.key} className="bt-dialog-field">
              <span>{field.label}{field.required && !viewOnly && <b aria-hidden="true"> *</b>}</span>
              {viewOnly ? <span className="bt-readonly">{String(value) || '—'}</span>
                : field.type === 'select' ? <select value={value} onChange={e => setValue(field.key, e.target.value)}
                  required={field.required} disabled={readOnly}>
                  <option value="">请选择</option>
                  {(field.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
                </select>
                  : <input name={field.key} required={field.required} readOnly={readOnly}
                    type={field.type === 'date' ? 'datetime-local' : ['money', 'number'].includes(field.type) ? 'number' : 'text'}
                    min={field.min} max={field.max} step={step}
                    value={field.type === 'date' && date.length === 10 ? date + 'T00:00' : field.type === 'date' ? date : value}
                    onChange={e => setValue(field.key, e.target.value)} />}
            </label>
          })}
        </fieldset>
        {allowAttachments && <fieldset disabled={saving} className="bt-attachment-wrap"><AttachmentList files={draft.attachments ?? []} limitMB={limitMB} onProcessingChange={setPreparing}
          onChange={viewOnly ? undefined : files => setDraft(current => ({ ...current, attachments: files }))} /></fieldset>}
        {error && <p className="bt-dialog-error" role="alert">{error}</p>}
        <div className="bt-dialog-actions">
          <button type="button" disabled={saving} onClick={onClose}>{viewOnly ? '关闭' : '取消'}</button>
          {!viewOnly && <button type="submit" className="bt-dialog-primary" disabled={saving || preparing}>
            {preparing ? '正在处理附件…' : saving ? '正在保存…' : mode === 'edit' ? '保存修改' : '确认新增'}
          </button>}
        </div>
      </form>
    </TableModal>
  )
}
