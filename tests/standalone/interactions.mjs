import assert from "node:assert/strict";

export async function interactions({ page, visit, check, layout, recover }) {
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" });
  const click = name => button(name).click();
  const see = text => page.getByText(text).first().waitFor();
  const input = name => page.getByLabel(name, { exact: true });
  const videoReady = () => page.waitForFunction(() => document.querySelector("video")?.duration >= 7.9);

  await check("StepFlow 改标题、图标、边界、空数据", async () => {
    await visit("icons");
    await see("准备验收");
    assert.ok(await page.locator('[data-name="users"]').count());
    await visit("compact");
    await click("上一步");
    await see("1 / 4");
    assert.ok(await button("上一步").isDisabled());
    for (let i = 0; i < 3; i++) await click("下一步");
    await see("4 / 4");
    assert.ok(await button("下一步").isDisabled());
    await visit("noSteps");
    await see("暂无步骤");
  });
  await check("StepFlow 越界索引、禁用、解除限制", async () => {
    await visit("Steps");
    await see("1 / 3");
    assert.ok(await button("下一步").isDisabled());
    await click("解除限制");
    await click("下一步");
    await see("待处理");
  });
  await check("MediaCarousel 单张缺图、运行中清空和还原", async () => {
    await visit("Slides");
    await see("图片暂不可用");
    await click("切换数据");
    await see("图片列表已清空");
    await click("切换数据");
    await see("待补图片");
  });
  await check("MediaCarousel 空数据、切换和键盘", async () => {
    await visit("noSlides");
    await see("暂无轮播内容");
    await visit("slides");
    await click("下一条");
    await page.locator('button[aria-current="true"][aria-label*="白龙绘集"]').first().waitFor();
    await input("图片轮播").press("ArrowLeft");
    await page.locator('button[aria-current="true"][aria-label*="海岸来信"]').first().waitFor();
  });
  await check("MediaCarousel 图片损坏后重试", async () => {
    await visit("slides", { badImage: true });
    const retry = button("图片加载失败，点击重试");
    await retry.first().waitFor();
    recover();
    await retry.first().click();
    await page.waitForFunction(() => [...document.querySelectorAll("article img")].some(img => img.naturalWidth > 0));
  });
  await check("BrowsingHistory 独立路由、搜索、删除", async () => {
    await visit("noHistory");
    await see("这段时间还没有访问记录");
    await visit("history");
    await page.getByText("查看足迹").click();
    await see("/article");
    // 三端检查在同一浏览器上下文访问过此路由，IndexedDB 中可能有多条同名记录。
    const remove = button(/删除.*独立访问/);
    await remove.first().waitFor();
    const before = await remove.count();
    const search = input("搜索页面标题或访问路径");
    await search.fill("不存在的页面");
    await see("没有匹配的记录");
    await search.clear();
    await remove.first().click();
    await see("已删除这条浏览记录");
    if (before > 1) {
      await see("共 " + (before - 1) + " 条");
      await click(/清空全部/);
      await click("确认清空");
    }
    await see("这段时间还没有访问记录");
  });
  await check("BrowsingHistory 超时重试、动态布局和删除失败", async () => {
    await visit("History");
    await click("重新加载");
    await see("恢复后的浏览记录");
    await click("改为网格");
    await page.locator('section[data-layout="grid"]').waitFor();
    await click(/删除.*恢复后的浏览记录/);
    await see("服务暂时不可用");
    await see("恢复后的浏览记录");
  });
  await check("ColorPalette 点击复制、关闭自动复制、整组 CSS", async () => {
    await visit("overview");
    await click("RGB");
    await click("蓝色 5 #339AF0");
    assert.equal(await page.evaluate(() => window.lastCopy), "rgb(51, 154, 240)");
    await input("点击色块直接复制").uncheck();
    await click("蓝色 6 #228BE6");
    assert.equal(await page.evaluate(() => window.lastCopy), "rgb(51, 154, 240)");
    await click("复制色值");
    assert.equal(await page.evaluate(() => window.lastCopy), "rgb(34, 139, 230)");
    await visit("detail");
    await click("复制整组 CSS");
    const css = await page.evaluate(() => window.lastCopy);
    assert.equal(css.match(/--oc-violet-/g).length, 10);
  });
  await check("ColorPalette 非法输入、完全透明、应用、拒绝剪贴板", async () => {
    await visit("picker");
    const hex = input("自定义 HEX 色值");
    assert.equal(await hex.inputValue(), "#33AAFF");
    await hex.fill("#xx");
    assert.ok(await button("复制色值").isDisabled() && await button("应用颜色").isDisabled());
    await hex.fill("F00");
    await hex.press("Enter");
    await page.getByRole("slider").press("Home");
    await see("#FF000000");
    await click("应用颜色");
    await see("#FF0000 · 0%");
    await page.evaluate(() => { window.denyCopy = true; });
    await click("复制色值");
    assert.equal(await input("待复制内容").inputValue(), "#FF000000");
    await layout();
    await page.keyboard.press("Escape");
  });
  await check("ConfirmDialog 复制示例提交", async () => {
    await visit("dialog0");
    await click("发布视频");
    await click("确认发布");
    await see("操作已完成");
  });
  for (const fault of ["server", "timeout"]) {
    await check("ConfirmDialog 校验及恢复 " + fault, async () => {
      await visit("Confirm", { fault });
      const confirm = button("提交变更");
      await page.getByRole("textbox").fill("不一致");
      assert.ok(await confirm.isDisabled());
      await page.getByRole("textbox").fill("确认变更");
      await confirm.click();
      if (fault === "server") {
        await see("暂时无法保存");
        await click("重新提交");
        await see("写入次数 2");
      } else {
        await see("请求超时");
        await click("核对结果");
        await see("写入次数 1");
      }
    });
  }

  await check("Favorites 作品收藏、搜索备注、无匹配和空库", async () => {
    await visit("noFavorites");
    await see("还没有收藏任何内容");
    await visit("work");
    await click(/添加私密备注/);
    await input("私密备注").fill("独立验收备注");
    await click(/确认收藏/);
    await button(/已收藏.*329/).waitFor();
    await click(/我的收藏/);
    const search = input("搜索作品、作者或备注");
    await search.fill("找不到的作品");
    await see("没有找到匹配的作品");
    await search.fill("独立验收备注");
    await see("海岸来信 04");
  });
  for (const fault of ["offline", "network", "server", "timeout"]) {
    await check("Favorites 请求恢复 " + fault, async () => {
      await visit("Library", { fault });
      await see({ offline: "当前网络不可用", network: "无法连接服务", server: "服务器内部错误", timeout: "请求超时" }[fault]);
      await click("重试");
      await see("独立收藏夹为空");
    });
  }
  await check("Favorites 新建收藏夹、重名保护", async () => {
    await visit("Library");
    await see("独立收藏夹为空");
    await click("新建收藏夹");
    const field = page.getByPlaceholder("例如，想看的纪录片");
    await field.fill("默认收藏夹");
    await see("已有同名收藏夹");
    assert.ok(await button("创建").isDisabled());
    await field.fill("待阅读");
    await click("创建");
    await see("待阅读");
  });
  await check("FavoriteButton 保存失败重试、取消收藏", async () => {
    await visit("Button", { fault: "save" });
    await click(/收藏.*0/);
    await click("重试");
    await click(/已收藏.*1/);
    await button(/收藏.*0/).waitFor();
  });
  await check("FavoriteButton 丢失回执、核对、撤销", async () => {
    await visit("Button", { fault: "lost" });
    await click(/收藏.*0/);
    await click("核对结果");
    await button(/已收藏.*1/).waitFor();
    await click("撤销");
    await button(/收藏.*0/).waitFor();
  });
  await check("FavoritePicker 丢失回执后核对并保留备注", async () => {
    await visit("Picker", { fault: "lost" });
    await click(/添加私密备注/);
    await input("私密备注").fill("保留私密草稿");
    await click(/确认收藏/);
    await click("核对结果");
    await see("保留私密草稿");
  });
  await check("VideoPlayer 播放、跳转、暂停和无片源", async () => {
    await visit("noVideo");
    await see("暂无可播放的视频");
    assert.equal(await button("下载视频").count(), 0);
    await visit("player");
    await videoReady();
    await click("播放视频");
    await page.waitForFunction(() => document.querySelector("video").currentTime > 0.1);
    await click("暂停");
    const bar = input("播放进度");
    const rect = await bar.boundingBox();
    await bar.click({ position: { x: rect.width * .67, y: rect.height / 2 } });
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return v.paused && !v.seeking && v.currentTime > 4 && v.currentTime < 7;
    });
  });
  await check("VideoPlayer 作者关闭本集下载不影响下一集", async () => {
    await visit("playerRestricted");
    await videoReady();
    await click("下载受限");
    await see("作者未开放本集下载");
    assert.equal(await button("下载 1080P").count(), 0);
    await click("下一集");
    await click("下载视频");
    await button("下载 原画").waitFor();
  });
  await check("VideoPlayer 跨档下载、无效响应后重试，保留播放档位和进度", async () => {
    await visit("player");
    await videoReady();
    const video = page.locator("video");
    await video.evaluate(v => { v.currentTime = 2; });
    await page.waitForFunction(() => !document.querySelector("video").seeking);
    const before = await video.evaluate(v => [v.currentSrc, v.currentTime]);
    assert.match(before[0], /-720p\.mp4$/);
    const cdn = /^https:\/\/cdn\.plyr\.io\/static\/demo\/View_From_A_Blue_Moon_Trailer-\d+p\.mp4$/;
    const requests = [];
    const respond = route => {
      if (route.request().resourceType() === "media") return route.fallback();
      requests.push(route.request().url());
      return route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" },
        contentType: requests.length === 1 ? "text/html" : "video/mp4", body: "mock" });
    };
    await page.route(cdn, respond);
    try {
      await click("下载视频");
      await click("下载 1080P");
      await see("未获取到视频文件");
      for (const height of [1080, 720]) {
        if (height === 720) await click("下载视频");
        const [file] = await Promise.all([page.waitForEvent("download"), click("下载 " + height + "P")]);
        assert.ok(file.suggestedFilename().endsWith("-" + height + "P.mp4"));
        assert.equal(await file.failure(), null);
      }
      assert.deepEqual(requests.map(url => url.split("-").at(-1)), ["1080p.mp4", "1080p.mp4", "720p.mp4"]);
      assert.deepEqual(await video.evaluate(v => [v.currentSrc, v.currentTime]), before);
    } finally {
      await page.unroute(cdn, respond);
    }
  });
  await check("VideoPlayer 慢加载、超时、重试", async () => {
    await visit("Video", { slow: true });
    await see("正在缓冲测试片源");
    await see("视频加载失败");
    recover();
    await click("重新加载");
    await videoReady();
  });
  await check("VideoPlayer 片源损坏、缺失、下架及恢复", async () => {
    await visit("Video");
    await videoReady();
    await click("damaged");
    await see("视频文件已损坏");
    await click("missing");
    await see("这集丢失了");
    await click("联系作者");
    await see("已打开修复申请");
    await click("removed");
    await see("视频已下架");
    assert.equal(await page.locator("video").count(), 0);
    await click("available");
    await videoReady();
  });
  await check("VideoPlayer HLS 503", async () => {
    await visit("Video", { hls: true });
    await see("视频服务暂时不可用");
    assert.equal(await button("下载视频").count(), 0);
    await click("下载受限");
    await see("暂未提供可下载的完整视频文件");
  });
}
