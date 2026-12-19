import type { ApprovalFlowItem } from "./index";
export function stepDone(step: ApprovalFlowItem) {
  return (
    !step.rejected &&
    (step.mode === "会签"
      ? step.people.every((p) => step.passed.includes(p))
      : step.people.some((p) => step.passed.includes(p)))
  );
}
export function decide(
  rows: readonly ApprovalFlowItem[],
  actor: string,
  action: "通过" | "驳回" | "转交",
  target: string,
  reason: string,
) {
  const step = rows.find((r) => !stepDone(r));
  if (!step || step.rejected || !step.people.includes(actor) || step.passed.includes(actor)) return [...rows];
  if (action === "转交" && (!target || step.people.includes(target))) return [...rows];
  if (action === "驳回" && !reason.trim()) return [...rows];
  const log = [actor, action, action === "转交" ? target : "", reason].filter(Boolean).join(" · ");
  return rows.map((r) =>
    r !== step
      ? r
      : {
          ...r,
          history: [...(r.history ?? []), log],
          people: action === "转交" ? r.people.map((p) => (p === actor ? target : p)) : r.people,
          passed: action === "通过" ? [...r.passed, actor] : r.passed,
          rejected: action === "驳回" ? reason : undefined,
        },
  );
}
