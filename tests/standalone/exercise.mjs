import assert from "node:assert/strict";
import { interactions } from "./interactions.mjs";

export async function exercise({ page, visit, check, layout, recover }) {
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" });
  const dialog = page.getByRole("dialog");
  const samples = ["steps", "icons", "compact", "noSteps", "slides", "noSlides", "history", "noHistory",
    "overview", "picker", "detail", "library", "work", "noFavorites", "player", "playerRestricted", "noVideo",
    ...Array.from({ length: 13 }, (_, index) => "dialog" + index)];
  for (const [width, height] of [[320, 640], [768, 1024], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: width === 768 ? "dark" : "light", reducedMotion: "reduce" });
    for (const key of samples) {
      await check(key + " " + width, async () => {
        await visit(key);
        if (key === "history") {
          await page.getByText("查看足迹").click();
          await page.getByText("/article", { exact: true }).first().waitFor();
        }
        if (key === "history" || key === "noHistory") await page.getByLabel("浏览历史", { exact: true }).waitFor();
        if (key.startsWith("dialog")) {
          await page.locator("#root > button").click();
          await dialog.waitFor();
          await layout();
          await page.keyboard.press("Escape");
          await dialog.waitFor({ state: "hidden" });
        }
        if (["work", "library", "noFavorites"].includes(key)) {
          await page.locator('[data-favorite-demo][aria-busy="false"]').waitFor();
        }
        if (key === "player") {
          await page.waitForFunction(() => document.querySelector("video")?.readyState >= 1);
          await button("下载视频").click();
          await button("下载 1080P").waitFor();
          await button("下载 720P").waitFor();
          await layout();
          await page.keyboard.press("Escape");
        }
        if (key === "playerRestricted" || key === "noVideo") {
          const trigger = button("下载受限");
          await trigger.locator("svg").nth(1).waitFor();
          await trigger.click();
          await page.getByText(key === "noVideo" ? /片源不可用/ : /作者未开放本集下载/).first().waitFor();
          assert.equal(await button(/^下载 \d+P$/).count(), 0);
        }
        if (key === "slides") await page.locator("article img").first().waitFor({ state: "attached" });
        if (key === "work") {
          await button(/确认收藏/).waitFor();
          await layout();
          await button("取消").click();
          await button("选择收藏夹").click();
          await button(/确认收藏/).waitFor();
        }
        assert.ok((await page.locator("body").innerText()).trim(), "空白页面");
      });
    }
  }
  await interactions({ page, visit, check, layout, recover });
}
