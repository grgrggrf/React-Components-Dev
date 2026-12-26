import assert from "node:assert/strict";
import test from "node:test";
import { gateReady, normalizeResult, waitSeconds } from "../src/uiComponents/ConfirmDialog/model.ts";
import { makeScene, scenes } from "../src/pages/ConfirmDialogShowcase/scenes.ts";
import { createMock } from "../src/pages/ConfirmDialogShowcase/mock.ts";
import { runRequest } from "../src/utils/network/request.ts";

test("确认条件只解锁提交，不接受空确认词和空白理由", () => {
  const ready = (gate, input = "", checked = false, left = 0) => gateReady(gate, input, checked, left);
  assert.equal(ready({ type: "none" }), true);
  assert.equal(ready({ type: "check", label: "核对成员" }), false);
  assert.equal(ready({ type: "check", label: "核对成员" }, "", true), true);
  assert.equal(ready({ type: "phrase", phrase: "旧版图标" }, " 旧版图标 "), true);
  assert.equal(ready({ type: "phrase", phrase: "旧版图标" }, "旧版"), false);
  assert.equal(ready({ type: "phrase", phrase: " " }, " "), false);
  assert.equal(ready({ type: "reason", minimum: 4 }, " 缺发票 "), false);
  assert.equal(ready({ type: "reason", minimum: 4 }, "缺少发票"), true);
  assert.equal(ready({ type: "reason" }, "字".repeat(121)), false);
  const gate = { type: "wait", seconds: 2.2 };
  assert.equal(waitSeconds(gate), 3);
  assert.equal(ready(gate, "", false, 1), false);
  assert.equal(ready(gate), true);
  assert.equal(ready({ type: "wait", seconds: NaN }), false);
});

test("缺少回执、格式错误和处理中一律待核对", () => {
  for (const value of [null, undefined, false, "ok", { status: "pending" }, { code: 500 }]) {
    assert.equal(normalizeResult(value).status, "unknown");
  }
  assert.deepEqual(normalizeResult({ status: "success" }), { status: "success" });
  assert.deepEqual(normalizeResult({ status: "failed", message: "拒绝" }), { status: "failed", message: "拒绝" });
});

test("13 个场景各自保存文案与图标，锁定项不计入下架数量，金额按分相加", () => {
  assert.equal(new Set(scenes.map(item => item.value)).size, 13);
  for (const { value } of scenes) {
    const scene = makeScene(value);
    assert.ok(scene.words.title && scene.words.yes && scene.words.no && scene.art.symbol.name);
    scene.words.title = "新标题";
    scene.art.symbol.name = "none";
    assert.notEqual(makeScene(value).words.title, "新标题");
    assert.notEqual(makeScene(value).art.symbol.name, "none");
  }
  assert.equal(makeScene("unlist").choices.filter(x => !x.locked && x.selected).length, 3);
  assert.equal(makeScene("refund").choices.reduce((sum, item) => sum + item.cents, 0), 11850);
});

test("断网或明确拒绝后仅首次失败", async () => {
  for (const flow of ["offline", "server"]) {
    const mock = createMock(flow, 1);
    const request = { operationId: "first", signal: new AbortController().signal };
    assert.equal((await mock.submit(request)).status, "failed");
    assert.equal((await mock.submit({ ...request, operationId: "next" })).status, "success");
  }
});

test("响应丢失后按操作编号只读核对，不会把另一笔操作当成成功", async () => {
  for (const flow of ["written", "absent"]) {
    const mock = createMock(flow, 5);
    await assert.rejects(runRequest("提交确认操作", signal => mock.submit({ signal, operationId: "same" }),
      { timeoutMs: mock.timeoutMs }), error => error.code === "timeout");
    const check = id => mock.check({ operationId: id, signal: new AbortController().signal });
    assert.equal((await check("same")).status, flow === "written" ? "success" : "failed");
    assert.equal((await check("another")).status, "failed");
  }
});
