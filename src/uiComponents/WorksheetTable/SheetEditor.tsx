import { useContext, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { WorksheetEditorProps } from '../../shared/businessTable/TableWorkspace'
import { WorksheetLayout } from './columnLayout'
import { applyEdits, emptySheet, SheetContext, type Edit } from './sheetModel'
import styles from './GridRows.module.css'

export function SheetEditor({ children, records, fields, writable, busy, allowBatch, validate, save, onDraftsChange }: WorksheetEditorProps) {
  const { editing: options = {}, onPendingChange } = useContext(WorksheetLayout)
  const [state, setState] = useState(emptySheet)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)
  const history = options.undoRedo !== false
  const automatic = options.saveMode === 'auto'
  const delay = Math.max(200, Math.min(30000, options.delayMs ?? 1000))
  const pending = state.drafts.size > 0
  const blocked = useMemo(() => {
    if (!pending) return false
    const allowed = new Map(fields.filter(f => !f.readonly && !f.derive).map(f => [f.key, f]))
    return !writable || [...state.drafts].some(([id, d]) => [...d.keys].some(key => {
      const field = allowed.get(key)
      return !field || (field.editableRows && !field.editableRows.includes(id))
    }))
  }, [pending, state.drafts, fields, writable])
  const disabled = busy || saving || !writable || blocked
  const count = Array.from(state.drafts.values()).reduce((n, draft) => n + draft.keys.size, 0)
  const byId = useMemo(() => new Map(records.map(row => [row.id, row])), [records])

  function change(edits: Edit[], direction: 'edit' | 'undo' | 'redo' = 'edit') {
    if (disabled || submitting.current) return false
    try {
      const next = applyEdits(state, edits, direction, byId, fields, allowBatch, history, validate)
      if (next !== state) {
        setState(next)
        setFailed(false)
        setMessage(direction === 'edit' ? '' : direction === 'redo' ? '已重做' : '已撤销')
      }
      return true
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '修改失败')
      return false
    }
  }
  async function submit() {
    if (submitting.current || disabled || !pending) return
    submitting.current = true
    setSaving(true)
    setMessage('')
    try {
      const drafts = [...state.drafts.values()]
      const result = await save(drafts.map(d => d.row), Object.fromEntries(drafts.map(d => [d.row.id, [...d.keys]])))
      if (result.failed.length) {
        const remaining = new Map(state.drafts)
        for (const id of result.succeeded) remaining.delete(id)
        setState({ ...emptySheet(), drafts: remaining })
        setFailed(true)
        setMessage('已保存 ' + result.succeeded.length + ' 条，保留 ' + remaining.size + ' 条草稿 · ' + result.failed[0].message)
        return
      }
      setState(previous => ({ ...previous, drafts: new Map() }))
      setFailed(false)
      setMessage('已保存 ' + drafts.length + ' 条记录')
    } catch (err) {
      setFailed(true)
      setMessage(err instanceof Error ? err.message : '保存失败，请重试')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  const autoSave = useEffectEvent(submit)
  useEffect(() => {
    if (!automatic || disabled || editing || failed || !state.drafts.size) return
    const timer = window.setTimeout(() => void autoSave(), delay)
    return () => window.clearTimeout(timer)
  }, [automatic, disabled, editing, failed, state.drafts, delay])

  useLayoutEffect(() => {
    onDraftsChange(state.drafts)
  }, [state.drafts, onDraftsChange])

  useEffect(() => {
    onPendingChange?.(pending)
    if (!pending) return
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [pending, onPendingChange])

  return <SheetContext.Provider value={{ drafts: state.drafts, edit: change, allowBatch, setEditing, warn: setMessage }}>
    <div className={styles.sheet} onKeyDownCapture={event => {
      if (!writable || !history || !(event.ctrlKey || event.metaKey) || event.altKey || event.nativeEvent.isComposing) return
      if ((event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true],.ag-cell-inline-editing')) return
      const key = event.key.toLowerCase()
      if (key === 'z' || key === 'y') {
        event.preventDefault()
        event.stopPropagation()
        change([], key === 'y' || event.shiftKey ? 'redo' : 'undo')
      }
    }}>
      {(writable || pending) && <div className={'bt-actions ' + styles.sheetTools} role="group" aria-label="工作表编辑">
        {blocked && <span role="alert">权限已变化，已保留草稿并暂停保存。请重新申请权限或放弃修改。</span>}
        {history && <>
          <button type="button" title="Ctrl+Z" disabled={disabled || !state.undo.length} onClick={() => change([], 'undo')}>撤销</button>
          <button type="button" title="Ctrl+Y" disabled={disabled || !state.redo.length} onClick={() => change([], 'redo')}>重做</button>
        </>}
        <span>{automatic ? '自动保存 · ' + delay + ' ms' : '手动保存'}</span>
        {pending && <strong>{state.drafts.size} 行 · {count} 处未保存</strong>}
        <button type="button" className="bt-primary" disabled={disabled || !pending} onClick={() => void submit()}>
          {saving ? '保存中…' : failed ? '重试保存' : automatic ? '立即保存' : '保存全部'}
        </button>
        {pending && <button type="button" disabled={busy || saving} onClick={() => {
          setState(emptySheet()); setFailed(false); setMessage('已放弃未保存修改')
        }}>放弃修改</button>}
      </div>}
      {children}
      {message && <div className={styles.notice} role="status">{message}</div>}
    </div>
  </SheetContext.Provider>
}
