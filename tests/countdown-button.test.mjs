import test from "node:test";
import assert from "node:assert/strict";
import { createCountdownMock } from "../src/uiComponents/CountdownButton/mock.ts";
import { validateReply } from "../src/uiComponents/CountdownButton/protocol.ts";

const signal = new AbortController().signal;
const taskId = "ad-01";

function setup(options = {}) {
  let time = 0;
  const source = createCountdownMock({ taskId, seconds: 5, mode: "server", now: () => time, ...options });
  return {
    source,
    advance(ms) {
      time += ms;
    },
  };
}

test("页面显示的剩余时间不影响任务截止时间，重开沿用当前会话", async () => {
  const { source, advance } = setup();
  const opened = await source.open(taskId, signal);
  const input = { taskId, sessionId: opened.sessionId, remainingMs: 0 };
  advance(1000);
  const early = await source.claim(input, signal);
  assert.equal(early.status, "waiting");
  assert.equal(early.remainingMs, 4000);
  assert.deepEqual(await source.open(taskId, signal), early);
  advance(3999);
  assert.equal((await source.claim(input, signal)).remainingMs, 1);
  advance(1);
  const ready = await source.check(input, signal);
  assert.equal(ready.status, "waiting");
  assert.equal(ready.remainingMs, 0);
  assert.equal((await source.claim(input, signal)).status, "granted");
});

test("跨任务或旧会话被拒绝，即使本次已放行也不能取回回执", async () => {
  const { source, advance } = setup();
  const opened = await source.open(taskId, signal);
  advance(5000);
  const old = { taskId, sessionId: "old" };
  assert.equal((await source.claim(old, signal)).status, "denied");
  assert.equal((await source.claim({ ...opened, taskId: "other" }, signal)).status, "denied");
  assert.equal((await source.claim(opened, signal)).status, "granted");
  assert.equal((await source.check(old, signal)).status, "denied");
});

test("奖励需要独立的平台回执，丢失响应后可核对，重复申请只返回原回执", async () => {
  let verified = false;
  const { source, advance } = setup({ mode: "reward", hasReceipt: () => verified });
  const opened = await source.open(taskId, signal);
  const input = { taskId, sessionId: opened.sessionId, rewardVerified: true };
  advance(5000);
  assert.equal((await source.claim(input, signal)).status, "denied");
  verified = true;
  const first = await source.claim(input, signal);
  assert.equal(first.status, "granted");
  assert.equal(first.rewardVerified, true);
  assert.ok(first.receiptId);
  assert.deepEqual(await source.check(input, signal), first);
  const requests = await Promise.all([
    source.claim(input, signal),
    source.claim(input, signal),
    source.open(taskId, signal),
  ]);
  assert.deepEqual(requests, [first, first, first]);
});

test("响应校验拒绝缺少验签、会话不符、异常时间和非首次空结果", () => {
  const expected = { taskId, sessionId: "current" };
  const grant = { ...expected, status: "granted", receiptId: "receipt", rewardVerified: true };
  for (const input of [
    undefined,
    null,
    {},
    { ...grant, taskId: "wrong" },
    { ...grant, sessionId: "old" },
    { ...grant, receiptId: " " },
    { ...grant, rewardVerified: 1 },
    { ...grant, rewardVerified: undefined },
    { ...expected, status: "empty" },
    ...[-1, 1.1, NaN, Infinity, 86400001].map((remainingMs) => ({
      ...expected,
      status: "waiting",
      remainingMs,
    })),
  ])
    assert.throws(() => validateReply(input, expected, "reward"), { code: "invalid" });
  assert.equal(validateReply(grant, expected, "reward"), grant);
  assert.equal(validateReply({ ...expected, status: "pending" }, expected, "server").status, "pending");
});

test("暂无素材不创建会话，取消请求不会结算", async () => {
  const { source } = setup({ empty: true });
  assert.deepEqual(await source.open(taskId, signal), { status: "empty", taskId });
  assert.equal((await source.claim({ taskId, sessionId: "ad-hoc" }, signal)).status, "denied");
  const active = setup({ seconds: 0 }).source;
  const session = await active.open(taskId, signal);
  await assert.rejects(active.claim(session, AbortSignal.abort()), { name: "AbortError" });
  assert.equal((await active.check(session, signal)).status, "waiting");
});
