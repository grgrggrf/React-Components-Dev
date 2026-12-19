import { base, browser, page } from "./studio-browser.mjs";
import assert from "node:assert/strict";
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const root = page.locator("[data-preview]");
async function open(path) {
  await page.goto(base + path, { waitUntil: "commit", timeout: 60000 });
  await root.locator(".rc-records[aria-busy=false]").waitFor({ timeout: 45000 });
}
try {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open("/kanban-board");
  const source = root.getByRole("button", { name: "⠿ 核对数据" });
  const target = root.getByRole("button", { name: "⠿ 制作样稿" });
  const a = await source.boundingBox(),
    b = await target.boundingBox();
  await page.mouse.move(a.x + 10, a.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x + 20, b.y + 10, { steps: 22 });
  await page.waitForTimeout(450);
  await page.mouse.up();
  await root.getByText("进行中 · 2").waitFor();
  console.log("PASS cross-column drag");

  await open("/file-uploader");
  const file = root.locator("input[type=file]");
  const choose = (name, bytes) =>
    file.setInputFiles({ name, mimeType: "text/plain", buffer: Buffer.alloc(bytes, 65) });
  await choose("a.exe", 20);
  await root.getByText(/格式不支持/).waitFor();
  await page.getByRole("spinbutton").first().fill("1");
  await page.getByRole("spinbutton").first().blur();
  await choose("big.txt", 1048577);
  await root.getByRole("button", { name: "上传", exact: true }).click();
  await root.getByText("文件超过大小限制").waitFor();
  await root.getByRole("button", { name: "移除" }).click();
  await page.setViewportSize({ width: 320, height: 568 });
  const longName = "工程资料".repeat(35) + ".txt";
  await choose(longName, 200);
  await choose(longName, 200);
  await root.getByText("文件已存在").waitFor();
  assert.ok(await root.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await root.getByRole("button", { name: "上传", exact: true }).click();
  await root.getByRole("button", { name: "取消", exact: true }).click();
  await root.getByText("已取消").waitFor();
  console.log("PASS file checks, cancel and long name");

  await open("/ranking-list");
  const lab = page.locator("details").filter({ hasText: "网络与异常模拟" }).first();
  await lab.locator("summary").click();
  await lab.locator("select").nth(1).selectOption("normal");
  await lab.locator("input").first().fill("1800");
  await lab.getByText("应用到后续请求").click();
  await page.getByText("重新加载示例", { exact: true }).click();
  await root.getByText("加载中…").waitFor();
  await root.getByText("华东区").waitFor();
  console.log("PASS slow response");

  await open("/statistic-card");
  await page.getByText("编辑示例数据", { exact: true }).click();
  const value = page.locator("fieldset").first().getByRole("spinbutton").first();
  await value.fill("0");
  await value.blur();
  await root.getByText(/0\.00/).first().waitFor();
  assert.equal(await root.locator(".rc-empty").count(), 0);
  await value.fill("-120");
  await value.blur();
  await root
    .getByText(/120\.00/)
    .first()
    .waitFor();
  console.log("PASS zero and negative values");

  const mobile = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 812 },
  });
  mobile.on("pageerror", (error) => errors.push(error.message));
  await mobile.goto(base + "/schedule-calendar", { waitUntil: "commit" });
  const mobileRoot = mobile.locator("[data-preview]");
  await mobileRoot.getByText("项目晨会").waitFor();
  await mobileRoot.getByRole("button", { name: "下月" }).tap();
  await mobileRoot.getByText("当天没有安排").waitFor();
  await mobile.locator("summary").filter({ hasText: "组件开发指南" }).tap();
  await mobile.locator("[data-studio] details div").filter({ hasText: "按浏览器当地日期" }).first().waitFor();
  await mobile.goto(base + "/image-viewer", { waitUntil: "commit" });
  await mobileRoot.getByRole("button", { name: "下一张" }).tap();
  await mobileRoot.getByText(/2 \/ 2 · 远山/).waitFor();
  console.log("PASS touch navigation and guide");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
