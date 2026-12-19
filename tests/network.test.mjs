import test from "node:test";
import assert from "node:assert/strict";
import { runRequest } from "../src/utils/network/request.ts";
import { createSimulator } from "../src/shared/network/simulator.ts";
import { createRatingMock, validateRating } from "../src/uiComponents/Rating/source.ts";

test("请求中途断网通知数据源取消，已落库的快速请求仍需核对", async () => {
  const lab = createSimulator();
  lab.configure({
    target: "发布",
    fault: "interrupt",
    latency: 20,
    timeout: 1000,
    retries: 0,
    times: 2,
    chance: 100,
  });
  let cancelled = false;
  await assert.rejects(
    lab.run(
      "发布",
      (signal) =>
        new Promise((resolve) => {
          signal.addEventListener("abort", () => {
            cancelled = true;
            resolve();
          });
        }),
    ),
    { code: "lost" },
  );
  assert.equal(cancelled, true);
  const api = createRatingMock();
  await assert.rejects(
    lab.run("发布", (signal) => api.publish({ requestId: "1", score: 5 }, signal)),
    { code: "lost" },
  );
  assert.equal((await lab.run("读取", api.load)).mine, 5);
});
test("持续故障恢复只作用于新请求，不能让未发送的写入突然成功", async () => {
  let writes = 0;
  const lab = createSimulator();
  lab.configure({
    target: "发布",
    fault: "offline",
    latency: 20,
    timeout: 500,
    retries: 0,
    times: 0,
    chance: 100,
  });
  const pending = lab.run("发布", () => ++writes);
  lab.configure();
  await assert.rejects(pending, { code: "offline" });
  assert.equal(writes, 0);
  assert.equal(await lab.run("发布", () => ++writes), 1);
});
test("客户端错误不自动重试，Axios 超时转换为统一分类", async () => {
  let calls = 0;
  await assert.rejects(
    runRequest(
      "读取",
      () => {
        calls++;
        throw { response: { status: 403 } };
      },
      { read: true, retries: 3 },
    ),
    { code: 403 },
  );
  assert.equal(calls, 1);
  await assert.rejects(
    runRequest("发布", () => {
      throw { code: "ECONNABORTED" };
    }),
    { code: "timeout" },
  );
});
test("请求上限、取消及禁止自动重发写入", async () => {
  let calls = 0;
  await assert.rejects(
    runRequest(
      "保存",
      () => {
        calls++;
        return new Promise(() => {});
      },
      { timeoutMs: 15, retries: 3 },
    ),
    { code: "timeout" },
  );
  assert.equal(calls, 1);
  const c = new AbortController();
  const p = runRequest("读取", () => new Promise(() => {}), { signal: c.signal });
  c.abort();
  await assert.rejects(p, { name: "AbortError" });
});
test("模拟回执丢失后核对并重放，不重复计数", async () => {
  const lab = createSimulator(),
    source = createRatingMock();
  lab.configure({
    target: "发布评分",
    fault: "lost",
    latency: 0,
    timeout: 500,
    retries: 3,
    times: 1,
    chance: 100,
  });
  const submit = () => lab.run("发布评分", (s) => source.publish({ score: 4, requestId: "a" }, s));
  await assert.rejects(submit(), { code: "lost" });
  assert.equal((await lab.run("读取评分", source.load)).lastRequestId, "a");
  assert.equal((await submit()).ratingCount, 5620);
  assert.equal(
    (await source.publish({ score: 5, requestId: "b" }, new AbortController().signal)).ratingCount,
    5620,
  );
  assert.throws(() => validateRating({ mine: 12 }, 5), { code: "invalid" });
});
test("仅指定读取遇到临时错误时自动重试", async () => {
  const lab = createSimulator();
  lab.configure({ target: "读", fault: 503, latency: 0, timeout: 500, retries: 1, times: 1, chance: 100 });
  assert.equal(await lab.run("其它", () => 42), 42);
  assert.equal(await lab.run("读", () => 12, { read: true }), 12);
});
