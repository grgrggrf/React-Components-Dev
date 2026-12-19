import assert from "node:assert/strict";
import { base, browser, page } from "./studio-browser.mjs";

const errors = [];
page.on("pageerror", error => errors.push(error.message));

try {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(base + "/business-table", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /可编辑工作表/ }).click();
  const rows = page.locator('.ag-row[row-id^="row:"]');
  const title = index => rows.nth(index).locator('[col-id="field:title"]');
  const checked = rows.locator('input[type="checkbox"]:checked');
  const first = title(0);

  await first.click();
  assert.equal(await checked.count(), 0, "普通单击只定位单元格");
  await first.press("Space");
  await checked.first().waitFor({ state: "attached" });
  await first.press("Space");
  await checked.first().waitFor({ state: "detached" });

  await first.press("Space");
  await title(2).press("Shift+Space");
  await checked.nth(2).waitFor({ state: "attached" });
  assert.equal(await checked.count(), 3, "Shift + 空格连续选择三行");

  await first.dblclick();
  const editor = first.locator("input");
  await editor.fill("测试");
  await editor.press("End");
  await editor.press("Space");
  assert.equal(await editor.inputValue(), "测试 ", "编辑时空格仍用于输入");
  await editor.press("Escape");
  assert.equal(await checked.count(), 3);

  const checkboxCell = rows.first().locator('[col-id="ag-Grid-SelectionColumn"]');
  await checkboxCell.press("Space");
  await checked.nth(2).waitFor({ state: "detached" });
  assert.equal(await checked.count(), 2, "原生复选框只切换一次");
  assert.deepEqual(errors, []);
  console.log("PASS worksheet click, Space, Shift+Space, editor and checkbox");
} finally {
  await browser.close();
}
