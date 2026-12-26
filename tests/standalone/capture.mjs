import assert from "node:assert/strict";

// 只在工作台浏览器页截获复制内容，不读取或改写系统剪贴板。
export async function capture(page, base) {
  const copies = new Map();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async text => { window.copiedExample = text; } },
    });
  });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === base || url.protocol === "blob:" ? route.continue() : route.abort();
  });
  const copy = page.getByRole("button", { name: "复制组件", exact: true });
  async function open(path) {
    await page.goto(base + path, { waitUntil: "commit", timeout: 60000 });
    await copy.waitFor({ timeout: 60000 });
  }
  async function save(name, expected) {
    await page.evaluate(() => { window.copiedExample = ""; });
    await copy.click();
    await page.waitForFunction(() => window.copiedExample);
    const text = await page.evaluate(() => window.copiedExample);
    assert.match(text, /export default/);
    assert.ok(text.includes(expected), name + " 未保留配置 " + expected);
    copies.set(name, text);
    console.log("COPY", name, text.length);
  }
  const toggle = name => page.getByRole("switch", { name, exact: true }).click();
  const label = text => page.getByText(text, { exact: true }).first().click();

  await open("/steps");
  await save("steps", "创建项目");
  await page.locator("label").filter({ hasText: "自定义图标" }).getByRole("switch").click();
  await page.locator("input[maxlength='18']").fill("准备验收");
  await save("icons", "准备验收");
  await label("紧凑移动端");
  await save("compact", 'mode="compact"');
  await toggle("模拟暂无步骤");
  await save("noSteps", "items={[");

  await open("/carousel");
  await save("slides", "海岸来信");
  await page.getByRole("checkbox", { name: "模拟暂无轮播内容" }).check();
  await save("noSlides", '"items": []');

  await open("/browsing-history");
  await save("history", "SiteLayout");
  await label("暂无记录");
  await save("noHistory", "empty-example");

  await open("/colors");
  await save("overview", "overview");
  await label("色阶详情");
  await save("detail", "detail");
  await label("组件内取色");
  await page.getByLabel("自定义 HEX 色值").fill("#3af");
  await page.getByLabel("自定义 HEX 色值").press("Enter");
  await label("夜间");
  await save("picker", "#33AAFF");

  await open("/confirm-dialog");
  const scenes = page.getByRole("navigation", { name: "真实业务场景" }).getByRole("button");
  assert.equal(await scenes.count(), 13);
  for (let i = 0; i < 13; i++) {
    await scenes.nth(i).click();
    await save("dialog" + i, "SceneDialog");
  }

  await open("/favorites");
  await save("library", 'view="library"');
  await label("作品详情 · 收藏到");
  await label("爱心");
  await save("work", '"heart"');
  await toggle("模拟空数据");
  await save("noFavorites", '"entries": []');

  await open("/video-player");
  await toggle("显示关联选集");
  await save("player", "VideoPlayerExample");
  assert.doesNotMatch(copies.get("player"), /EpisodeDirectory/);
  await label("不开放下载");
  await save("playerRestricted", '"authorAllowsDownload": false');
  await label("可下载");
  await page.getByRole("button", { name: "下载视频", exact: true }).waitFor();
  await toggle("模拟暂无片源");
  await save("noVideo", "emptySource={index");
  return copies;
}
