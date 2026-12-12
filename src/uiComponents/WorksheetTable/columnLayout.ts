import { createContext } from 'react'
import type { BusinessTableProps } from '../../shared/businessTable/types'

export interface WorksheetTableProps extends BusinessTableProps {
  /** 传入配置启用工作表编辑。省略时沿用原有的单元格即时提交。 */
  sheetEditing?: WorksheetEditing
  onSheetPendingChange?: (pending: boolean) => void
  onSelectionSumChange?: (enabled: boolean) => void
  allowColumnMove?: boolean
  animateColumnMove?: boolean
  columnMoveDuration?: number
  defaultColumnOrder?: string[]
  columnOrder?: string[]
  onColumnOrderChange?: (order: string[]) => void
}

export interface WorksheetEditing {
  saveMode?: 'manual' | 'auto'
  delayMs?: number
  undoRedo?: boolean
  rangeSelection?: boolean
  /** 传入布尔值显示选区求和开关，并设置初始状态。 */
  selectionSum?: boolean
  sumGroupBy?: string
  clipboard?: boolean
  fillHandle?: boolean
  batchEdit?: boolean
  continuousEdit?: boolean
  highlightChanges?: boolean
  dirtyColor?: string
  frozenRows?: number
  frozenColumns?: number
}

interface ColumnLayout {
  editing?: WorksheetEditing
  onPendingChange?: (pending: boolean) => void
  onSelectionSumChange?: (enabled: boolean) => void
  enabled: boolean
  animated: boolean
  duration: number
}

export const WorksheetLayout = createContext<ColumnLayout>({
  enabled: true, animated: true, duration: 180,
})
