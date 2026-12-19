import { base, browser, page, routes } from "./studio-browser.mjs";

import { env } from "node:process";
try {
  const widths = [
    [320, 568],
    [375, 812],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 1024],
    [820, 1180],
    [1024, 1366],
    [1180, 820],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ];
  const devices = [widths[2], widths[6], widths[11]];
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.setDefaultTimeout(18000);
  const preview = page.locator("[data-preview]");
  const panel = preview.locator(".rc-records[aria-busy=false]");
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function layout(sizes, label) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const result = await preview.evaluate(async (el) => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const rect = el.getBoundingClientRect();
        const extra = [
          ...el.querySelectorAll("button,input,textarea,select,.rc-row,.rc-grid,.rc-box"),
        ].filter((node) => {
          const b = node.getBoundingClientRect();
          return (
            b.width > 0 && !node.closest(".rc-scroll") && (b.left < rect.left - 2 || b.right > rect.right + 2)
          );
        });
        return [
          document.documentElement.scrollWidth - window.innerWidth,
          el.scrollWidth - el.clientWidth,
          extra.map((node) => node.outerHTML.slice(0, 80)),
        ];
      });
      if (result[0] > 1 || result[1] > 1 || result[2].length) failures.push([path, label, width, result]);
    }
  }
  let path;
  for (path of routes) {
    if (env.ONLY && !env.ONLY.split(",").includes(path)) continue;
    const started = Date.now();
    try {
      await page.goto(base + path, { waitUntil: "commit", timeout: 60000 });
      await panel.waitFor({ timeout: 45000 });
      if (await preview.getByRole("alert").count()) throw Error("initial error");
      const light = await page.locator("html").getAttribute("data-app-theme");
      await layout(widths, "normal");
      await page.locator('[aria-label="黑夜模式"],button[aria-label*="切换到"]').first().click();
      await page.waitForFunction((theme) => document.documentElement.dataset.appTheme !== theme, light);
      await layout(devices, "theme");
      const toggle = page.locator('[aria-label="模拟空数据"]');
      await toggle.click();
      await preview.locator(".rc-empty").waitFor();
      await layout(devices, "empty");
      await toggle.click();
      await panel.waitFor();
      const lab = page.locator("details").filter({ hasText: "网络与异常模拟" }).first();
      await lab.locator("summary").click();
      await lab.locator("input").nth(0).fill("5");
      await lab.locator("input").nth(1).fill("150");
      for (const [code, hint] of [
        ["timeout", "超时"],
        ["500", "内部错误"],
        ["offline", "网络不可用"],
        ["network", "无法连接"],
        ["interrupt", "连接中断"],
        ["invalid", "格式不正确"],
        ["503", "不可用"],
      ]) {
        await lab.locator("select").nth(1).selectOption(code);
        await button("应用到后续请求").click();
        await button("重新加载示例").click();
        await preview.getByRole("alert").filter({ hasText: hint }).waitFor();
        await layout(devices, code);
        await preview.getByRole("button", { name: "重试", exact: true }).click();
        await preview.getByRole("alert").waitFor({ state: "detached" });
        await panel.waitFor();
      }
      await button("恢复网络").click();
      const snippet = await page.locator("[data-studio] pre").last().textContent();
      if (!snippet.includes("export default")) throw Error("snippet");
      console.log("PASS", path, Date.now() - started);
    } catch (e) {
      failures.push([path, e.message.slice(0, 180)]);
      console.log("FAIL", failures.at(-1));
    }
  }
  console.log("FAILURES", failures.length, JSON.stringify(failures.slice(0, 6)));
  if (failures.length) globalThis.process.exitCode = 1;
} finally {
  await browser.close();
}
