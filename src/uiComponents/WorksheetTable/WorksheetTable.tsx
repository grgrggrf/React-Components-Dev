import { lazy, Suspense } from "react";
import { TableWorkspace } from "../../shared/businessTable/TableWorkspace";
import { useTableToggle } from "../../shared/businessTable/preferences";
import { WorksheetLayout, type WorksheetTableProps } from "./columnLayout";
import { SheetEditor } from "./SheetEditor";

const GridRows = lazy(() => import("./GridRows"));

export function WorksheetTable({ allowColumnMove = true, animateColumnMove = true, columnMoveDuration = 180,
  columnOrder, defaultColumnOrder, onColumnOrderChange, sheetEditing, onSheetPendingChange, onSelectionSumChange, ...props }: WorksheetTableProps) {
  const [selectionSum, toggleSelectionSum] = useTableToggle(!!sheetEditing?.selectionSum, onSelectionSumChange);
  const editing = sheetEditing?.selectionSum === undefined ? sheetEditing
    : { ...sheetEditing, selectionSum, sumGroupBy: sheetEditing.sumGroupBy ?? props.summary?.groupBy };
  return <WorksheetLayout.Provider value={{ enabled: allowColumnMove, animated: animateColumnMove,
    editing, onPendingChange: onSheetPendingChange, onSelectionSumChange: toggleSelectionSum,
    duration: Number.isFinite(columnMoveDuration) ? Math.max(0, columnMoveDuration) : 180 }}>
    <Suspense fallback={<p role="status">正在加载数据编辑表…</p>}>
      <TableWorkspace {...props} Renderer={GridRows} worksheet={{ columnOrder, defaultColumnOrder, onColumnOrderChange,
        Editor: sheetEditing ? SheetEditor : undefined, frozenColumns: Math.max(0, Math.trunc(sheetEditing?.frozenColumns ?? 0)) }} />
    </Suspense>
  </WorksheetLayout.Provider>;
}
