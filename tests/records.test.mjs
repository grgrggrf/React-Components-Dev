import test from "node:test";
import assert from "node:assert/strict";
import { cartSummary } from "../src/uiComponents/ShoppingCart/cart.ts";
import { calendarDays, shiftDay } from "../src/uiComponents/ScheduleCalendar/dates.ts";
import { stepDone, decide } from "../src/uiComponents/ApprovalFlow/decision.ts";
import { moveTask } from "../src/uiComponents/KanbanBoard/move.ts";
import { createSimulator } from "../src/shared/network/simulator.ts";

test("购物车逐件以分汇总，失效、超库存、缺货、未勾选和空车不收费", () => {
  const item = { selected: true, stock: 3, quantity: 3, price: 0.1 };
  assert.equal(cartSummary([]).cents, 0);
  const result = cartSummary([
    item,
    { ...item, price: 0.2 },
    { ...item, offline: true },
    { ...item, quantity: 4 },
    { ...item, stock: 0 },
    { ...item, selected: false },
  ]);
  assert.equal(result.cents, 90);
  assert.equal(result.selected.length, 2);
});
test("跨年周、闰日、月末切换", () => {
  assert.equal(shiftDay("2024-01-31", "月", 1), "2024-02-01");
  assert.ok(calendarDays("2024-02-01", "月").includes("2024-02-29"));
  assert.equal(calendarDays("2025-01-01", "周")[0], "2024-12-30");
});
test("禁止越级审批、重复通过和无理由驳回，会签全员通过后推进，或签只需一人", () => {
  const steps = [
    { people: ["A", "B"], passed: [], mode: "会签" },
    { people: ["C", "D"], passed: [], mode: "或签" },
  ];
  const act = (rows, actor, op = "通过", target = "", reason = "") => decide(rows, actor, op, target, reason);
  assert.deepEqual(act(steps, "C"), steps);
  assert.deepEqual(act(steps, "A", "驳回"), steps);
  const one = act(steps, "A");
  assert.deepEqual(act(one, "A"), one);
  assert.equal(stepDone(one[0]), false);
  const next = act(act(one, "B", "转交", "E"), "E");
  assert.equal(stepDone(next[0]), true);
  assert.equal(stepDone(act(next, "C")[1]), true);
  const rejected = act(next, "D", "驳回", "", "资料不完整");
  assert.deepEqual(act(rejected, "C"), rejected);
});
test("看板按目标位置插入、拖到空列与无效移动", () => {
  const rows = ["1", "2", "3"].map((id) => ({ id, column: "A" }));
  assert.deepEqual(
    moveTask(rows, "3", "A", "1").map((t) => t.id),
    ["3", "1", "2"],
  );
  assert.equal(moveTask(rows, "1", "B").at(-1).column, "B");
  assert.deepEqual(moveTask(rows, "3", "A", "3"), rows);
  assert.equal(rows[0].column, "A");
});
for (const fault of [
  "timeout",
  "network",
  "offline",
  "invalid",
  "interrupt",
  "lost",
  400,
  401,
  403,
  404,
  409,
  413,
  429,
  500,
  502,
  503,
  504,
]) {
  test("单次故障和恢复 " + fault, async () => {
    const lab = createSimulator();
    lab.configure({ target: "加载数据", fault, latency: 1, timeout: 100, retries: 0, times: 1, chance: 100 });
    let calls = 0;
    const read = () =>
      lab.run(
        "加载数据",
        () => {
          calls++;
          return [];
        },
        { read: true },
      );
    await assert.rejects(read(), { code: fault === "interrupt" ? "lost" : fault });
    assert.equal(calls, fault === "interrupt" || fault === "lost" ? 1 : 0);
    assert.deepEqual(await read(), []);
  });
}
