import test from "node:test";
import assert from "node:assert/strict";
import { defaultBandSize, episodeTabs, episodeWindowAt } from "../src/uiComponents/EpisodeDirectory/bands.ts";

test("750 集默认显示 15 个分集标签", () => {
  assert.equal(defaultBandSize, 50);
  const { tabs, previous, next } = episodeTabs(750, defaultBandSize, "asc", 0);
  assert.equal(tabs.length, 15);
  assert.deepEqual(tabs.slice(0, 2).map(tab => tab.label), ["1 - 50", "51 - 100"]);
  assert.equal(tabs.at(-1).label, "701 - 750");
  assert.equal(previous, undefined);
  assert.equal(next, undefined);
});

test("每组 20 集，尾组只显示实际集数，空目录与单组隐藏标签", () => {
  assert.deepEqual(episodeTabs(45, 20, "asc", 0).tabs.map(tab => tab.label), ["1 - 20", "21 - 40", "41 - 45"]);
  assert.deepEqual(episodeTabs(0, 20, "desc", 0).tabs, []);
  assert.deepEqual(episodeTabs(20, 20, "asc", 0).tabs, []);
  assert.deepEqual(episodeWindowAt(45, "asc", 100, 20, 20),
    { lower: 20, upper: 40, origin: 20, low: 20, high: 40, anchor: 20 });
  assert.equal(episodeWindowAt(45, "asc", 100, 44, 20).high, 45);
});

test("倒序先显示尾组，远端偏移仍基于整个目录的倒序", () => {
  assert.deepEqual(episodeTabs(103, 20, "desc", 5).tabs.slice(0, 2).map(tab => tab.label), ["101 - 103", "81 - 100"]);
  assert.deepEqual(episodeWindowAt(103, "desc", 100, 0, 20),
    { lower: 0, upper: 3, origin: 0, low: 0, high: 3, anchor: 0 });
  assert.deepEqual(episodeWindowAt(103, "desc", 100, 3, 20),
    { lower: 3, upper: 23, origin: 3, low: 3, high: 23, anchor: 3 });
});

test("跨组定位时按组内页对齐，关闭标签后按整目录分页", () => {
  const page = episodeWindowAt(240, "asc", 20, 98, 50);
  assert.deepEqual([page.lower, page.upper, page.origin, page.high], [50, 100, 90, 100]);
  const legacy = episodeWindowAt(240, "asc", 20, 98);
  assert.deepEqual([legacy.lower, legacy.upper, legacy.origin, legacy.high], [0, 240, 80, 100]);
});

test("超长目录只渲染一批标签，前后切换不遗漏相邻区间", () => {
  for (const order of ["asc", "desc"]) {
    const first = episodeTabs(50000, 1, order, order === "asc" ? 0 : 49999);
    assert.equal(first.tabs.length, 40);
    assert.equal(first.next, order === "asc" ? 40 : 49959);
    const second = episodeTabs(50000, 1, order, first.next);
    assert.equal(second.previous, first.tabs.at(-1).index);
    assert.equal(second.tabs[0].index, first.next);
  }
});
