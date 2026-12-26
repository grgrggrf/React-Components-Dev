import { createRecordId } from "../../shared/records/createRecordId";
import { DragDropProvider, useDraggable, useDroppable } from "@dnd-kit/react";
import { useState, type ReactNode } from "react";
import { moveTask } from "./move";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";
function Column({ name, children }: { name: string; children: ReactNode }) {
  const { ref, isDropTarget } = useDroppable({ id: "col:" + name });
  return (
    <div
      ref={ref}
      className="rc-stack rc-box"
      style={{ alignContent: "start", background: isDropTarget ? "var(--rc-tint)" : undefined }}
    >
      {children}
    </div>
  );
}
function Card({ row, children }: { row: KanbanBoardItem; children: ReactNode }) {
  const { ref: dragRef, handleRef } = useDraggable({ id: row.id });
  const { ref: dropRef, isDropTarget } = useDroppable({ id: "task:" + row.id });
  return (
    <article ref={dropRef} style={{ borderTop: isDropTarget ? "2px solid currentColor" : undefined }}>
      <div className="rc-stack rc-box" ref={dragRef}>
        <button type="button" ref={handleRef} style={{ touchAction: "none", cursor: "grab" }}>
          ⠿ {row.title}
        </button>
        {children}
      </div>
    </article>
  );
}
export interface KanbanBoardItem {
  id: string;
  title: string;
  column: string;
}
export interface KanbanBoardProps extends EditableProps<KanbanBoardItem> {
  columns?: string;
  add?: boolean;
}
export function KanbanBoard(props: KanbanBoardProps) {
  return <KanbanBoardView key={useRecordScopeKey(props)} {...props} />;
}

function KanbanBoardView(props: KanbanBoardProps) {
  const { columns = "待处理,进行中,已完成", add = true, emptyText = "暂无任务，创建第一个任务吧！" } = props;
  const [title, input] = useState("");
  return (
    <Panel<KanbanBoardItem>
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.title === "string" && typeof item.column === "string" && typeof item.id === "string"
      }
      allowEmpty
    >
      {({ rows, commit }) => {
        const names = [
          ...new Set([
            ...columns
              .split(/[,，]/)
              .map((v) => v.trim())
              .filter(Boolean),
            ...rows.map((r) => r.column),
          ]),
        ];
        function move(id: string, col: string, before?: string) {
          commit(moveTask(rows, id, col, before));
        }
        return (
          <>
            {add && (
              <div className="rc-row">
                <input placeholder="任务名称" value={title} onChange={(e) => input(e.target.value)} />
                <button
                  type="button"
                  className="rc-primary"
                  disabled={!title.trim() || !names.length}
                  onClick={() =>
                    commit(
                      [...rows, { id: createRecordId(), title: title.trim(), column: names[0] }],
                      () => input(""),
                    )
                  }
                >
                  新增任务
                </button>
              </div>
            )}
            <DragDropProvider
              onDragEnd={(e) => {
                if (e.canceled) return;
                const { source, target } = e.operation;
                if (!source || !target) return;
                const to = String(target.id);
                const before = rows.find((r) => "task:" + r.id === to);
                if (before) move(String(source.id), before.column, before.id);
                else if (to.startsWith("col:")) move(String(source.id), to.slice(4));
              }}
            >
              <div
                className="rc-grid"
                style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,180px),1fr))" }}
              >
                {names.map((name) => {
                  const list = rows.filter((r) => r.column === name);
                  return (
                    <Column key={name} name={name}>
                      <b>
                        {name} · {list.length}
                      </b>
                      {list.map((r, i) => (
                        <Card key={r.id} row={r}>
                          <div className="rc-row">
                            <button
                              type="button"
                              disabled={!i}
                              onClick={() => move(r.id, name, list[i - 1].id)}
                            >
                              上移
                            </button>
                            <button
                              type="button"
                              disabled={i === list.length - 1}
                              onClick={() => move(r.id, name, list[i + 2]?.id)}
                            >
                              下移
                            </button>
                            <select
                              aria-label={"移动 " + r.title}
                              value={name}
                              onChange={(e) => move(r.id, e.target.value)}
                            >
                              {names.map((v) => (
                                <option key={v}>{v}</option>
                              ))}
                            </select>
                          </div>
                        </Card>
                      ))}
                      {!list.length && <small>拖动任务至此</small>}
                    </Column>
                  );
                })}
              </div>
            </DragDropProvider>
          </>
        );
      }}
    </Panel>
  );
}
