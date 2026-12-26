import test from "node:test";
import assert from "node:assert/strict";
import { changeFavorites, emptyFavorites, favoriteFolderStats, findFavorites, maxFavoriteFolders,
  validFavorites, FavoriteInputError } from "../src/shared/favorites/model.ts";
import { createFavoriteMock } from "../src/shared/favorites/mock.ts";

const work = { id: "coast", type: "视频", name: "海岸来信", author: "南岸影像", count: 328 };
const save = { type: "set", work, folderIds: ["default"], note: "  重温  " };
const create = id => ({ type: "create", folder: { id, name: id, color: "#518ef1", public: false } });
const signal = new AbortController().signal;

test("首次使用仅有默认私密夹，创建空夹不会生成作品", () => {
  const initial = emptyFavorites();
  const next = changeFavorites(initial, create("周末"));
  assert.equal(initial.folders.length, 1);
  assert.equal(initial.folders[0].public, false);
  assert.equal(next.folders.length, 2);
  assert.deepEqual(next.entries, []);
  assert.equal(validFavorites(next), true);
  assert.throws(() => changeFavorites(next, create(" 周末 ")), FavoriteInputError);
  assert.throws(() => changeFavorites(next, { type: "delete", folderId: "default" }), FavoriteInputError);
  let full = next;
  while (full.folders.length < maxFavoriteFolders) full = changeFavorites(full, create("夹" + full.folders.length));
  assert.throws(() => changeFavorites(full, create("超出")), FavoriteInputError);
});

test("多夹共用同一条收藏，重复加入不增加人数，隐藏备注后不可通过备注匹配", () => {
  const initial = changeFavorites(emptyFavorites(), create("旅行"));
  const saved = changeFavorites(initial, { ...save, folderIds: ["default", "旅行", "旅行"] });
  const next = changeFavorites(saved, { type: "add", ids: ["coast"], folderIds: ["旅行"] });
  assert.equal(next.entries.length, 1);
  assert.equal(next.entries[0].work.count, 328);
  assert.equal(next.entries[0].note, "重温");
  assert.deepEqual(next.entries[0].folderIds, ["default", "旅行"]);
  assert.equal(favoriteFolderStats(next).get("旅行").count, 1);
  assert.equal(findFavorites(next, "旅行", false, "视频", "南岸").length, 1);
  assert.equal(findFavorites(next, "旅行", false, "", "重温").length, 1);
  assert.equal(findFavorites(next, "旅行", false, "", "重温", false).length, 0);
  assert.equal(findFavorites(next, "旅行", true, "", "").length, 0);
});

test("从单夹移动保留其他归属，从全部移动替换归属，删除最后一个夹自动回到默认夹", () => {
  const initial = changeFavorites(changeFavorites(emptyFavorites(), create("A")), create("B"));
  const saved = changeFavorites(initial, { ...save, folderIds: ["default", "A"] });
  const move = { type: "move", ids: ["coast"], to: "B" };
  const moved = changeFavorites(saved, { ...move, from: "A" });
  assert.deepEqual(moved.entries[0].folderIds, ["default", "B"]);
  const replaced = changeFavorites(saved, move);
  assert.deepEqual(replaced.entries[0].folderIds, ["B"]);
  for (const action of [{ type: "delete", folderId: "B" }, { type: "detach", from: "B", ids: ["coast"] }]) {
    const entry = changeFavorites(replaced, action).entries[0];
    assert.deepEqual(entry.folderIds, ["default"]);
    assert.equal(entry.note, "重温");
  }
  assert.equal(changeFavorites(moved, { type: "remove", ids: ["coast"] }).entries.length, 0);
  assert.throws(() => changeFavorites(moved, { type: "remove", ids: ["coast", "unknown"] }), FavoriteInputError);
});

test("失效作品仅允许管理历史记录，拒绝错误归属、重复作品和不合法回包", () => {
  const initial = emptyFavorites();
  const expired = { ...work, unavailable: "已下架" };
  assert.throws(() => changeFavorites(initial, { ...save, work: expired }), FavoriteInputError);
  assert.throws(() => changeFavorites(initial, { ...save, folderIds: [] }), FavoriteInputError);
  const entry = { work: expired, folderIds: ["default"], note: "" };
  const data = { ...initial, entries: [entry] };
  assert.equal(findFavorites(data, undefined, true, "", "").length, 1);
  assert.equal(validFavorites({ ...data, entries: [entry, entry] }), false);
  assert.equal(validFavorites({ ...data, folders: [] }), false);
  assert.equal(validFavorites({ ...data, entries: [{ ...entry, folderIds: ["missing"] }] }), false);
  assert.equal(validFavorites({ ...data, revision: NaN }), false);
});

test("回执丢失后按原标识核对，重复提交只生效一次，旧版本不能覆盖新数据", async () => {
  const api = createFavoriteMock(emptyFavorites(), { fault: "lost" });
  const cmd = { requestId: "one", revision: 0, action: save };
  await assert.rejects(api.save(cmd, signal), { code: "lost" });
  const receipt = await api.check("one", signal);
  assert.equal(receipt.data.entries.length, 1);
  assert.deepEqual(await api.save(cmd, signal), receipt);
  assert.equal(await api.check("two", signal), "missing");
  await assert.rejects(api.save({ ...cmd, requestId: "two" }, signal), { code: 409 });
  const undo = { type: "undo", previousRequestId: "one" };
  const result = await api.save({ requestId: "three", revision: 1, action: undo }, signal);
  assert.equal(result.data.revision, 2);
  assert.deepEqual(result.data.entries, []);
  await assert.rejects(api.save({ requestId: "four", revision: 2, action: undo }, signal), FavoriteInputError);
});

test("一次性故障恢复后正常读取，保存失败没有写入", async () => {
  for (const fault of ["offline", "network", "timeout", "server"]) {
    const api = createFavoriteMock(emptyFavorites(), { fault });
    await assert.rejects(api.load(signal), { code: fault === "server" ? 500 : fault });
    assert.deepEqual(await api.load(signal), emptyFavorites());
  }
  const api = createFavoriteMock(emptyFavorites(), { fault: "save" });
  await assert.rejects(api.save({ requestId: "one", revision: 0, action: save }, signal), { code: 500 });
  assert.equal(await api.check("one", signal), "missing");
  assert.deepEqual(await api.load(signal), emptyFavorites());
});
