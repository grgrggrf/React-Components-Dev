import { createContext } from 'react'
import { validateRecord } from '../../shared/businessTable/model'
import type { FieldValue, TableField, TableRecord } from '../../shared/businessTable/types'

export interface Edit {
  id: string
  key: string
  value: FieldValue
  snapshot?: TableRecord
}
type Change = Edit & { before: FieldValue }
interface Draft {
  base: TableRecord
  row: TableRecord
  keys: Set<string>
}
export interface SheetState {
  drafts: Map<string, Draft>
  undo: Change[][]
  redo: Change[][]
}
export function emptySheet(): SheetState {
  return { drafts: new Map(), undo: [], redo: [] }
}

export const SheetContext = createContext<{
  drafts: SheetState['drafts']
  allowBatch: boolean
  setEditing: (open: boolean) => void
  edit: (edits: Edit[]) => boolean
  warn: (message: string) => void
} | null>(null)

export function isWritable(field: TableField) {
  return field.key !== 'id' && !field.readonly && !field.derive
}

function parseValue(field: TableField, raw: FieldValue) {
  if (field.type === 'text') return String(raw)
  const text = String(raw).trim()
  if (!text) return ''
  if (field.type === 'date') {
    const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::00)?)?$/.exec(text)
    if (!match) return text
    const [, year, month, day, hour, minute] = match
    return year + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0') +
      (hour ? ' ' + hour.padStart(2, '0') + ':' + minute : '')
  }
  if (field.type === 'select') return text
  const numeric = text.replace(/^[¥￥]/, '')
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(numeric))
    throw new Error(field.label + '必须为有效数字')
  return Number(numeric.replaceAll(',', ''))
}

// 一次粘贴、填充或单格修改对应一个历史步骤。整组校验通过前不改变现有草稿。
export function applyEdits(state: SheetState, edits: Edit[], direction: 'edit' | 'undo' | 'redo',
  records: Map<string, TableRecord>, fields: TableField[], allowBatch: boolean, history: boolean,
  validate?: (row: TableRecord) => string): SheetState {
  const step = direction === 'edit' ? undefined : state[direction].at(-1)
  if (direction !== 'edit' && !step) return state
  const input = step ?? edits
  const schema = new Map(fields.map(field => [field.key, field]))
  const drafts = new Map(state.drafts)
  const touched = new Set<string>()
  const changes: Change[] = []
  for (const [index, edit] of input.entries()) {
    const { id, key } = edit
    const field = schema.get(key)
    if (!field || !isWritable(field) || (field.editableRows && !field.editableRows.includes(id)))
      throw new Error((field?.label ?? key) + '不可编辑，已取消本次操作')
    const old = drafts.get(id)
    const base = old?.base ?? edit.snapshot ?? records.get(id)
    if (!base) throw new Error('请先加载记录 ' + id + ' 再操作')
    const row = old?.row ?? base
    const before = row.values[key] ?? ''
    const stored = step?.[index]
    if (stored && before !== (direction === 'undo' ? stored.value : stored.before))
      throw new Error(id + ' 的' + field.label + '已发生变化，请核对后重试')
    const value = stored ? (direction === 'undo' ? stored.before : stored.value) : parseValue(field, edit.value)
    if (before === value) continue
    if (!touched.has(id)) {
      drafts.set(id, { base, row: { ...row, values: { ...row.values } }, keys: new Set(old?.keys) })
      touched.add(id)
    }
    const draft = drafts.get(id)!
    draft.row.values[key] = value
    if ((base.values[key] ?? '') === value) draft.keys.delete(key)
    else draft.keys.add(key)
    changes.push({ id, key, before, value })
  }
  if (!changes.length) return state
  for (const id of touched) {
    const draft = drafts.get(id)!
    if (!draft.keys.size) { drafts.delete(id); continue }
    const error = validateRecord(draft.row, fields) || validate?.(draft.row)
    if (error) throw new Error(id + ' · ' + error)
  }
  if (!allowBatch && (drafts.size > 1 || [...drafts.values()].some(d => d.keys.size > 1)))
    throw new Error('没有批量修改权限，请先保存当前单元格')
  if (!history) return { drafts, undo: [], redo: [] }
  if (direction === 'undo') return { drafts, undo: state.undo.slice(0, -1), redo: [...state.redo, step!] }
  return { drafts, undo: [...state.undo.slice(-49), step ?? changes], redo: direction === 'redo' ? state.redo.slice(0, -1) : [] }
}

export function toClipboard(rows: FieldValue[][]) {
  return rows.map(row => row.map(value => {
    const text = String(value)
    // 剪贴板粘到电子表格时，以文本写出可能被当作公式执行的字符串。
    const safe = typeof value === 'string' && /^\s*[=+@-]/.test(text) ? "'" + text : text
    return /[\t\n\r"]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe
  }).join('\t')).join('\r\n')
}

// Excel 的文本剪贴板用制表符分列，带换行的单元格可用双引号包裹。
export function fromClipboard(text: string) {
  const result: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  const data = text.replace(/\r\n?/g, '\n').replace(/\n$/, '')
  for (let i = 0; i < data.length; i++) {
    const ch = data[i]
    if (quoted) {
      if (ch !== '"') value += ch
      else if (data[i + 1] === '"') { value += '"'; i++ }
      else quoted = false
    } else if (ch === '"' && !value) quoted = true
    else if (ch === '\n' || ch === '\t') {
      row.push(value)
      value = ''
      if (ch === '\n') { result.push(row); row = [] }
    } else value += ch
  }
  if (quoted) throw new Error('粘贴内容的引号没有闭合')
  result.push([...row, value])
  if (result.some(r => r.length !== result[0].length)) throw new Error('粘贴的各行列数不一致')
  return result
}
