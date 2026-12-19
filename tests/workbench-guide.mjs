import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { base, browser, page } from "./studio-browser.mjs";

const errors = [];
const guide = page.getByRole("button", { name: "组件开发指南", exact: true });
const dismiss = page.getByRole("button", { name: "关闭组件开发指南" });
const breadcrumb = page.getByRole("navigation", { name: "当前位置" });
page.on("pageerror", error => errors.push(error.message));

async function open(path) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await guide.waitFor();
  await page.getByText(/^正在加载.+…$/).first().waitFor({ state: "hidden" });
  assert.equal(await guide.count(), 1, path);
}

async function checkBounds() {
  const nav = await breadcrumb.boundingBox();
  const { width, height } = page.viewportSize();
  for (const control of [guide, dismiss]) {
    const box = await control.boundingBox();
    assert.ok(box && box.y >= Math.max(0, nav.y + nav.height), "按钮或关闭标记进入了导航区");
    assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height);
  }
}

async function drag(x, y) {
  const box = await guide.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 8 });
  await page.mouse.up();
  await checkBounds();
}

async function layouts() {
  await page.setViewportSize({ width: 1912, height: 840 });
  await open("/search");
  // 浏览器的尺寸观察警告走 window.error，Playwright 不一定会把它作为 pageerror 上报。
  await page.evaluate(() => {
    window.addEventListener("error", event => {
      if (event.message.includes("ResizeObserver")) console.error(event.message);
    });
  });
  page.on("console", message => {
    if (message.text().includes("ResizeObserver")) errors.push(message.text());
  });
  await drag(3, 360);
  assert.ok((await guide.boundingBox()).x < 30, "无法移入左侧留白");
  await drag(1905, 2);
  const right = await guide.boundingBox();
  assert.ok(right.x + right.width > 1880, "无法移入右侧留白");
  await guide.press("ArrowUp");
  await checkBounds();
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForFunction(() => document.querySelector('button[aria-label="组件开发指南"]').getBoundingClientRect().top < 30);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => document.querySelector('button[aria-label="组件开发指南"]').getBoundingClientRect().top > 100);
  await checkBounds();

  const search = page.getByLabel("搜索所有分类中的组件");
  await search.fill("文件上传");
  await page.waitForTimeout(300); // 等待目录展开动画
  await checkBounds();
  await page.locator('#workbench-directory a[href="/file-uploader"]').click();
  await page.waitForURL(base + "/file-uploader");
  await page.waitForTimeout(300);
  await checkBounds();
  assert.equal(page.context().pages().length, 1, "拖动不应触发打开文档");

  for (const [width, height] of [[820, 1180], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await drag(1, 1);
    await drag(width - 1, height - 1);
  }
  const toggle = page.locator('button[aria-controls="workbench-directory"]');
  await toggle.click();
  await guide.waitFor({ state: "hidden" });
  await toggle.click();
  await guide.waitFor();
  await dismiss.click();
  await guide.waitFor({ state: "detached" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await guide.waitFor();
  await checkBounds();
  console.log("PASS gutters, header, scroll, directory, resize, dismissal and reload");
}

async function touch() {
  const mobile = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 375, height: 812 } });
  mobile.setDefaultTimeout(12000);
  mobile.on("pageerror", error => errors.push(error.message));
  await mobile.goto(base + "/schedule-calendar", { waitUntil: "domcontentloaded" });
  const book = mobile.getByRole("button", { name: "组件开发指南", exact: true });
  await mobile.getByText("项目晨会").first().waitFor();
  const box = await book.boundingBox();
  const session = await mobile.context().newCDPSession(mobile);
  const send = (type, touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]);
  await send("touchMove", [{ x: 8, y: 12 }]);
  // 模拟手指拖到目标后松开，避免单帧高速滑动被浏览器判定为惯性滚动。
  await mobile.waitForTimeout(150);
  await send("touchEnd", []);
  const moved = await book.boundingBox();
  const head = await mobile.getByRole("navigation", { name: "当前位置" }).boundingBox();
  assert.ok(moved.x < 30 && moved.y >= head.y + head.height);
  assert.equal(mobile.context().pages().length, 1);
  const [tab] = await Promise.all([mobile.context().waitForEvent("page"), book.tap()]);
  assert.equal(await tab.locator("#heading code").textContent(), "ScheduleCalendar");
  assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.context().close();
  console.log("PASS touch drag, tap and mobile guide");
}

// 所有链接都要实际打开，避免路由未收录时默默回到第一篇指南。
async function routes() {
  const html = readFileSync(new URL("../docs/ui-components/index.html", import.meta.url), "utf8");
  const catalog = JSON.parse(html.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const links = await page.locator("#workbench-directory a").evaluateAll(nodes => nodes.map(a => a.pathname));
  assert.deepEqual(new Set(links), new Set(catalog.map(item => item.route)));
  assert.equal(new Set(catalog.map(item => item.name)).size, catalog.length);
  for (const path of links) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(path);
    await checkBounds();
    const [tab] = await Promise.all([page.context().waitForEvent("page"), guide.click()]);
    tab.setDefaultTimeout(10000);
    tab.on("pageerror", error => errors.push(error.message));
    const entries = catalog.filter(item => item.route === path);
    await tab.locator("#heading code").waitFor();
    assert.equal(new URL(tab.url()).searchParams.get("route"), path);
    assert.equal(await tab.locator("#heading code").textContent(), entries[0].name, path);
    for (const item of entries) {
      if (item !== entries[0]) {
        await tab.locator('#related a[href="#' + item.name + '"]').click();
        await tab.waitForFunction(name => document.querySelector("#heading code").textContent === name, item.name);
      }
      assert.equal(await tab.locator("#directory [aria-current] code").textContent(), item.name);
      assert.equal(await tab.locator("#fields tbody tr").count(), item.props.length + (item.opts?.length || 0), item.name);
      assert.ok((await tab.locator("#api").textContent()).trim().length, item.name);
    }
    await tab.close();
    for (const [width, height] of [[375, 812], [820, 1180]]) {
      await page.setViewportSize({ width, height });
      await guide.click({ trial: true });
      await checkBounds();
    }
  }
  console.log("PASS", links.length, "routes at 3 widths and", catalog.length, "guide entries");
}

try {
  await layouts();
  await touch();
  await routes();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
