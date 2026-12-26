import { useState } from "react";
import { stepDone, decide } from "./decision";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";

export interface ApprovalFlowItem {
  id: string;
  name: string;
  people: string[];
  mode: string;
  passed: string[];
  rejected?: string;
  history?: string[];
}
export interface ApprovalFlowProps extends EditableProps<ApprovalFlowItem> {
  actor?: string;
  transfer?: boolean;
}
export function ApprovalFlow(props: ApprovalFlowProps) {
  return <ApprovalFlowView key={useRecordScopeKey(props)} {...props} />;
}

function ApprovalFlowView(props: ApprovalFlowProps) {
  const { actor = "李静", transfer = true, emptyText = "暂无审批记录" } = props;
  const [target, set] = useState("");
  const [reason, write] = useState("");
  const [editingActor, setEditingActor] = useState(actor);
  // 演示会签时复用已完成的步骤，只清除上一个审批人的草拟内容。
  if (editingActor !== actor) {
    setEditingActor(actor);
    set("");
    write("");
  }
  return (
    <Panel<ApprovalFlowItem>
      key={props.save ? actor : undefined}
      {...props}
      emptyText={emptyText}
      validate={(item) =>
        typeof item.name === "string" &&
        Array.isArray(item.people) &&
        item.people.length > 0 &&
        item.people.every((v) => typeof v === "string") &&
        Array.isArray(item.passed) &&
        ["会签", "或签"].includes(item.mode) &&
        (!item.history || Array.isArray(item.history))
      }
    >
      {({ rows, commit }) => {
        const current = rows.find((r) => !stepDone(r));
        const allowed =
          current && !current.rejected && current.people.includes(actor) && !current.passed.includes(actor);
        function apply(action: "通过" | "驳回" | "转交") {
          commit(decide(rows, actor, action, target.trim(), reason), () => {
            set("");
            write("");
          });
        }
        return (
          <>
            <h2>{current?.rejected ? "已驳回" : current ? "等待审批" : "审批已完成"}</h2>
            {rows.map((r, i) => (
              <section key={r.id} className="rc-box rc-stack">
                <h3>
                  {i + 1}. {r.name} · {r.mode}{" "}
                  {stepDone(r) ? "已通过" : r.rejected ? "已驳回" : current === r ? "进行中" : "待处理"}
                </h3>
                <div className="rc-row">
                  {r.people.map((p) => (
                    <span key={p} className="rc-tag">
                      {p} {r.passed.includes(p) && "✓"}
                    </span>
                  ))}
                </div>
                {r.history?.map((v, j) => (
                  <small key={j}>{v}</small>
                ))}
                {current === r &&
                  !r.rejected &&
                  (allowed ? (
                    <>
                      <input placeholder="审批意见" value={reason} onChange={(e) => write(e.target.value)} />
                      <div className="rc-row">
                        <button type="button" className="rc-primary" onClick={() => apply("通过")}>
                          通过
                        </button>
                        <button type="button" disabled={!reason.trim()} onClick={() => apply("驳回")}>
                          驳回
                        </button>
                        {transfer && (
                          <>
                            <input
                              placeholder="转交给"
                              value={target}
                              onChange={(e) => set(e.target.value)}
                            />
                            <button
                              type="button"
                              disabled={!target.trim() || r.people.includes(target.trim())}
                              onClick={() => apply("转交")}
                            >
                              转交
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <small>当前用户没有待审批任务</small>
                  ))}
              </section>
            ))}
          </>
        );
      }}
    </Panel>
  );
}

