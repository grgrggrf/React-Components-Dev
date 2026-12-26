import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  canWritePreset, defaultFolder, duplicateName, filterPresets, matchingPreset, presetSchema, presetVersion,
} from "../src/shared/presets/model.ts";

function icon(id, size, color, folder = defaultFolder) {
  return presetSchema.parse({
    version: presetVersion, updated: 1, id, stamp: id + "-1", name: id, folder,
    path: "/icons", group: "/icons:heart", label: "图标库 · 爱心", summary: size + " px · " + color,
    params: { selected: "heart", standardSize: size, color, strokeWidth: undefined },
    code: '  <CommonIcon name="heart" size={' + size + '} color="' + color + '" />\n',
  });
}

const red = icon("评论点赞", 32, "#ff0000");
const yellow = icon("会员专属", 42, "#ffff00", "社区互动");
const items = [red, yellow];

test("同一图标的两套方案分别命中，保留代码缩进和可选字段", () => {
  assert.deepEqual(filterPresets(items, "", "").get(red.group), items);
  assert.equal(matchingPreset(items, structuredClone(red)), red);
  assert.equal(matchingPreset(items, structuredClone(yellow)), yellow);
  assert.equal(matchingPreset(items, { ...red, params: yellow.params }), undefined);
  assert.equal(matchingPreset(items, { ...red, group: "/icons:star" }), undefined);
  assert.equal(matchingPreset(items, { ...red, path: "/search" }), undefined);
  assert.equal(red.code, '  <CommonIcon name="heart" size={32} color="#ff0000" />\n');
  assert.ok(Object.hasOwn(red.params, "strokeWidth"));
});

test("可按标签、方案名、颜色和收藏夹筛选，区分空库和筛选无匹配", () => {
  assert.equal(filterPresets([], "", "").size, 0);
  assert.deepEqual(filterPresets(items, "爱心 会员 #FFFF00", "社区互动").get(red.group), [yellow]);
  assert.equal(filterPresets(items, "会员", defaultFolder).size, 0);
  assert.equal(filterPresets(items, "星星", "").size, 0);
  assert.ok(duplicateName(items, defaultFolder, " 评论点赞 "));
  assert.equal(duplicateName(items, defaultFolder, red.name, red.id), false);
  assert.equal(duplicateName(items, "社区互动", red.name), false);
});

test("版本不兼容时保留原代码并允许管理，拒绝不可序列化或异常记录", () => {
  const newer = presetSchema.parse({ ...red, version: presetVersion + 1 });
  assert.equal(matchingPreset([newer], red), undefined);
  assert.equal(newer.code, red.code);
  for (const patch of [
    { name: " " }, { folder: "a".repeat(25) }, { code: "  " }, { path: "https://example.org/" },
    { params: { value: new Date() } }, { params: { action: () => {} } },
    { params: { deep: [{ value: Infinity }] } }, { params: { deep: { constructor: "bad" } } },
  ]) assert.equal(presetSchema.safeParse({ ...red, ...patch }).success, false);
});

test("跨标签页更新、移除和撤销必须与读到的原记录一致", () => {
  assert.equal(canWritePreset(undefined), true);
  assert.equal(canWritePreset(red), false);
  assert.equal(canWritePreset(red, red.stamp), true);
  assert.equal(canWritePreset({ ...red, stamp: "newer" }, red.stamp), false);
  assert.equal(canWritePreset(undefined, red.stamp), false);
});

test("当前目录注册的组件页均有独立或共享的复制与收藏入口", () => {
  const source = path => readFileSync(new URL("../src/" + path, import.meta.url), "utf8");
  const catalog = source("routes/showcaseCatalog.tsx");
  assert.match(source("components/Studio.tsx"), /<PresetButton\b/);
  assert.match(source("components/WorkbenchLanguage/LanguageStudio.tsx"), /<PresetButton\b/);
  const entries = [...catalog.matchAll(/file: "([^"]+)"/g)];
  assert.ok(entries.length > 0);
  for (const [, file] of entries) {
    const path = "pages/" + file + ".tsx";
    if (!existsSync(new URL("../src/" + path, import.meta.url))) continue;
    const page = source(path);
    if (!file.includes("/") && !page.includes("复制组件")) continue;
    assert.match(page, /<(?:PresetButton|Studio|LanguageStudio)\b/, file);
  }
  assert.match(source("pages/LayoutShowcase/LandingStudio.tsx"), /<PresetButton\b/);
  assert.doesNotMatch(source("uiComponents/index.ts"), /WorkbenchPresets|PresetLibrary/);
});
