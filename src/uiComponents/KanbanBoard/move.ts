import type { KanbanBoardItem } from "./index";
export function moveTask(rows: readonly KanbanBoardItem[], id: string, column: string, before?: string) {
  const task = rows.find((v) => v.id === id);
  if (!task || id === before) return [...rows];
  const result = rows.filter((v) => v.id !== id);
  const index = result.findIndex((v) => v.id === before && v.column === column);
  result.splice(index < 0 ? result.length : index, 0, { ...task, column });
  return result;
}
