import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog } from "../src/uiComponents/ContentTagSystem/catalog.ts";
import { createContentTagMock } from "../src/uiComponents/ContentTagSystem/mock.ts";
import { parseContentTags } from "../src/uiComponents/ContentTagSystem/schema.ts";

const { signal } = new AbortController();
const filter = { keyword: "", kind: "全部", rule: "any", include: [], exclude: [], sort: "综合排序" };

test("作品标签支持别名、拼音、上级命中、跨组组合及排除", async () => {
  const data = await createContentTagMock().load(signal);
  const catalog = buildCatalog(data);
  const find = (changes) => catalog.filter({ ...filter, ...changes }).map((w) => w.id);
  assert.deepEqual(find({ keyword: "hzw" }), ["voyage", "route", "wind"]);
  assert.deepEqual(find({ keyword: "航海王" }), find({ keyword: "One Piece" }));
  assert.deepEqual(find({ include: ["fruit", "bear"] }), ["survival"]);
  assert.deepEqual(find({ include: ["fruit"], exclude: ["glass"] }), ["survival", "citrus"]);
  assert.deepEqual(find({ include: ["fruit", "glass"], rule: "all" }), ["jam"]);
  assert.deepEqual(find({ include: ["fruit", "glass"], kind: "漫画" }), ["citrus"]);
  assert.deepEqual(find({ include: ["bear", "one"] }), []);
  assert.equal(catalog.byId.has("sea"), false);
});

test("重试同一编号只保存一次，核对不重复写入，旧版本拒绝覆盖", async () => {
  const source = createContentTagMock();
  const command = {
    requestId: "one",
    revision: 0,
    action: { type: "assign", workId: "survival", tagIds: ["fruit", "fruit"] },
  };
  const saved = await source.commit(command, signal);
  assert.deepEqual(saved.data.works[0].tagIds, ["fruit"]);
  assert.deepEqual(await source.commit(command, signal), saved);
  assert.deepEqual(await source.check("one", signal), saved);
  assert.equal(await source.check("unknown", signal), "missing");
  await assert.rejects(source.commit({ ...command, requestId: "other" }, signal), { code: 409 });
  assert.equal((await source.load(signal)).log.length, 1);
});

test("合并保留别名与关联，防止循环层级，停用后编辑不丢失关联", async () => {
  const source = createContentTagMock();
  let revision = 0;
  async function run(action) {
    const receipt = await source.commit({ requestId: String(revision), revision, action }, signal);
    revision++;
    return receipt.data;
  }
  await assert.rejects(run({ type: "merge", id: "fruit", targetId: "orange" }), /下级/);
  const merged = await run({ type: "merge", id: "orange", targetId: "fruit" });
  assert.equal(merged.tags.find((t) => t.id === "fruit").aliases.includes("橘子"), true);
  assert.ok(merged.works.find((w) => w.id === "citrus").tagIds.includes("fruit"));
  await run({ type: "status", id: "fruit", status: "disabled" });
  await run({ type: "assign", workId: "survival", tagIds: [] });
  const back = await run({ type: "status", id: "fruit", status: "active" });
  assert.deepEqual(back.works[0].tagIds, ["fruit"]);
});

test("申请校验、角色隔离、空库与无效数据", async () => {
  const creator = createContentTagMock({ role: "creator" });
  const apply = (name) =>
    creator.commit(
      {
        requestId: name,
        revision: 0,
        action: {
          type: "suggest",
          fields: { name, group: "题材", aliases: [] },
        },
      },
      signal,
    );
  await assert.rejects(apply("one piece"), /重复/);
  await assert.rejects(apply("违规示例"), /限制词/);
  const draft = await apply("海岛");
  assert.ok(draft.data.tags.every((t) => t.status === "active"));
  assert.deepEqual(draft.data.log, []);
  const guest = createContentTagMock({ role: "guest" });
  await assert.rejects(
    guest.commit({ requestId: "x", revision: 0, action: { type: "status", id: "sea", status: "active" } }, signal),
    { code: 403 },
  );
  assert.deepEqual((await createContentTagMock({ empty: true }).load(signal)).works, []);
  const bad = await creator.load(signal);
  bad.tags[0].parentId = bad.tags[0].id;
  assert.throws(() => parseContentTags(bad), { code: "invalid" });
});
