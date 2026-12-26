import assert from "node:assert/strict";
import fs from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { exercise } from "./exercise.mjs";

const origin = "http://127.0.0.1:5187";
const types = { js: "text/javascript", css: "text/css", svg: "image/svg+xml", webp: "image/webp",
  jpg: "image/jpeg", png: "image/png", woff2: "font/woff2" };

export async function run(browser, assets) {
  const page = await browser.newPage();
  page.setDefaultTimeout(4200);
  const errors = [];
  const failures = [];
  let name, clip, badImage, slow, server;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async value => {
      if (window.denyCopy) throw new DOMException("测试剪贴板权限", "NotAllowedError");
      window.lastCopy = value;
    } } });
  });
  page.on("pageerror", error => errors.push([name, error.stack || error.message]));
  page.on("console", msg => {
    if (msg.type() !== "error") return;
    if (server && msg.location().url === origin + "/unavailable.m3u8" && msg.text().includes("503")) return;
    errors.push([name, msg.text().slice(0, 300)]);
  });
  // 浏览器只收到独立构建的产物。所有网络请求都在这里终止，不访问开发服务器或外部片源。
  await page.route("**/*", async route => {
    const request = route.request();
    const { pathname, origin: host } = new URL(request.url());
    if (host === origin && assets.has(pathname)) {
      return route.fulfill({ contentType: pathname === "/" ? "text/html" : types[pathname.split(".").pop()],
        body: Buffer.from(assets.get(pathname)) });
    }
    if (host === origin && /^\/carousel\/(coast|mountain|white-dragon)\.webp$/.test(pathname)) {
      return route.fulfill({ contentType: "image/webp", body: badImage ? Buffer.from("invalid") : fs.readFileSync("public" + pathname) });
    }
    if (server && host === origin && pathname === "/unavailable.m3u8") {
      return route.fulfill({ status: 503, body: "unavailable" });
    }
    if (clip && request.resourceType() === "media" && (pathname === "/media.webm" || name === "player" || name === "playerRestricted")) {
      if (slow) await delay(2000);
      const start = Number(request.headers().range?.match(/^bytes=(\d+)/)?.[1] ?? 0);
      return route.fulfill({ status: 206, contentType: "video/webm", body: clip.subarray(start), headers: {
        "Access-Control-Allow-Origin": "*", "Accept-Ranges": "bytes",
        "Content-Range": "bytes " + start + "-" + (clip.length - 1) + "/" + clip.length,
      } });
    }
    errors.push([name, "意外资源 " + request.url().slice(0, 200)]);
    return route.abort();
  });

  async function visit(key, options = {}) {
    name = key;
    badImage = options.badImage;
    slow = options.slow;
    server = options.hls;
    const query = new URLSearchParams({ case: key, ...options });
    await page.goto(origin + "/?" + query);
    // 弹窗可以通过 Portal 挂在 body，根元素此时没有子节点。
    await page.locator(key === "Confirm" ? '[role="dialog"]' : "#root > *").first().waitFor({ state: "attached" });
  }
  async function layout() {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(size[0] <= size[1] + 1, name + " 水平溢出 " + size.join("/"));
  }
  async function check(title, task) {
    try {
      await task();
      await layout();
      console.log("PASS", title);
    } catch (e) {
      failures.push(title);
      console.error("FAIL", title, e.message.slice(0, 680), (await page.locator("body").innerText()).slice(0, 260));
    }
  }

  try {
    await visit("Clip");
    await page.getByRole("button").click();
    await page.waitForFunction(() => document.documentElement.dataset.clip);
    clip = Buffer.from(await page.evaluate(() => document.documentElement.dataset.clip), "base64");
    await exercise({ page, visit, check, layout, recover: () => { badImage = false; slow = false; } });
  } finally {
    await page.close();
    if (errors.length) console.error("ERRORS", errors.length, errors.slice(0, 5));
  }
  assert.deepEqual(failures, []);
  assert.equal(errors.length, 0, "浏览器有非预期报错");
}
