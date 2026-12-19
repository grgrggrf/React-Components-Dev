import { base, browser, page, routes } from "./studio-browser.mjs";
import assert from "node:assert/strict";
import { env } from "node:process";
try {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const root = page.locator("[data-preview]");
  const click = (name) => root.getByRole("button", { name, exact: true }).first().click();
  const see = (text) => root.getByText(text, { exact: false }).first().waitFor();
  const input = (name, value) => root.getByPlaceholder(name).fill(value);
  const file = (name, mimeType, content) =>
    root.locator("input[type=file]").setInputFiles({ name, mimeType, buffer: Buffer.from(content) });
  async function simulate(operation, fault) {
    const lab = page.locator("details").filter({ hasText: "网络与异常模拟" }).first();
    await lab.locator("summary").click();
    await lab.locator("select").first().selectOption({ label: operation });
    await lab.locator("select").nth(1).selectOption(fault);
    await lab.locator("input").first().fill("10");
    await lab.getByText("应用到后续请求").click();
  }
  const actions = [
    async () => {
      await file("empty.txt", "text/plain", "");
      await see("格式不支持");
      await file("ok.txt", "text/plain", "hello");
      await simulate("上传文件", "500");
      await click("上传");
      await see("服务器内部错误");
      await click("重试");
      await see("已完成");
    },
    async () => {
      await click("放大");
      await see("125%");
      await click("旋转");
      await click("下一张");
      await see("远山");
      await click("全屏");
      await click("退出全屏");
    },
    async () => {
      await file("bad.xlsx", "application/octet-stream", "bad");
      await see("预览失败");
      await file("ok.txt", "text/plain", "合同 123");
      await see("合同 123");
    },
    async () => {
      await root.getByLabel("申请人", { exact: false }).fill("王林");
      await root.locator("select").selectOption("企业");
      await root.getByLabel("企业名称", { exact: false }).fill("青禾");
      await root.locator("input[type=number]").fill("20");
      await click("保存草稿");
      await simulate("保存数据", "lost");
      await click("提交申请");
      await click("核对结果");
      await see("提交成功");
    },
    async () => {
      await input("条件值", "没有这个名字");
      await see("没有符合条件");
      await click("全部满足");
      await click("添加条件");
      assert.equal(await root.locator("tbody tr").count(), 0, "空白的或条件不能匹配所有记录");
      await click("清空筛选");
      await click("添加条件组");
      await see("条件组 2");
    },
    async () => {
      await root.getByRole("combobox").click();
      await page.getByText("销售部", { exact: true }).last().click();
      await page.keyboard.press("Escape");
      await see("已选择 1 项");
    },
    async () => {
      await see("••••");
      await page.locator('[aria-label="隐藏敏感字段"]').click();
      await see("13800001234");
    },
    async () => {
      await see("128,560");
      await page.locator('[aria-label="显示迷你趋势图"]').click();
      assert.equal(await root.locator("svg").count(), 0);
    },
    async () => {
      await root.locator("svg path").first().waitFor({ state: "attached" });
      for (const label of ["柱状图", "饼图", "雷达图", "面积图"]) {
        await page.locator('[aria-label="图表类型"]').first().click();
        await page.getByText(label, { exact: true }).last().click();
        await root.locator("svg path").first().waitFor({ state: "attached" });
      }
    },
    async () => {
      await click("下一页");
      await see("西南区");
      await click("上一页");
    },
    async () => {
      await click("全部已读");
      await see("未读 0");
      await click("业务");
      await click("删除");
      await see("没有匹配");
    },
    async () => {
      // 局域网预览时，浏览器可能只提供 getRandomValues。
      await page.evaluate(() => Object.defineProperty(crypto, "randomUUID", { value: undefined }));
      await page.locator('[aria-label="模拟空数据"]').click();
      await input("收藏名称", "我的资料");
      await click("添加收藏");
      await see("我的资料");
      await click("取消收藏");
      await see("还没有收藏");
    },
    async () => {
      await simulate("保存数据", "lost");
      await click("点赞 32");
      await click("核对结果");
      await see("点赞 33");
      await click("点踩 1");
      await see("点赞 32");
      await see("点踩 2");
    },
    async () => {
      await root.locator("textarea").fill("第一条动态");
      await simulate("保存数据", "503");
      await click("发布动态");
      await see("暂时不可用");
      assert.equal(await root.locator("textarea").inputValue(), "第一条动态");
      await click("重试提交");
      await see("已发布");
      assert.equal(await root.locator("textarea").inputValue(), "");
    },
    async () => {
      assert.ok(await root.getByRole("button", { name: "暂时缺货" }).isDisabled());
      await click("选择商品");
      await see("已选择");
    },
    async () => {
      await click("黑色");
      assert.ok(await root.getByRole("button", { name: "28 L" }).isDisabled());
      await click("16 L");
      await click("+");
      await click("确认规格");
      await see("× 2");
    },
    async () => {
      await click("+");
      await see("538.00");
      await click("移除");
      await see("0.00");
    },
    async () => {
      await click("确认收货");
      await see("已完成");
      await click("取消订单");
      await see("已取消");
    },
    async () => {
      await click("周");
      await click("日");
      await input("日程名称", "新任务");
      await root.locator("input[type=time]").fill("09:00");
      await see("已有日程");
      await root.locator("input[type=time]").fill("12:00");
      await click("新增日程");
      await see("新任务");
    },
    async () => {
      await click("下移");
      await root.locator("select").first().selectOption("已完成");
      await see("已完成 · 2");
      await input("任务名称", "审查代码");
      await click("新增任务");
      await see("审查代码");
    },
    async () => {
      await click("通过");
      await see("李静 · 通过");
      await see("没有待审批任务");
    },
    async () => {
      const frame = page.frameLocator('iframe[title="单据打印区域"]');
      await frame.locator("body").evaluate((el) => {
        el.ownerDocument.defaultView.print = () => {
          el.ownerDocument.documentElement.dataset.printed = "yes";
        };
      });
      await click("打印单据");
      await frame.locator("html[data-printed=yes]").waitFor({ state: "attached" });
      assert.equal(await frame.locator("article").count(), 2);
      assert.equal(await frame.locator("tbody tr").count(), 9);
    },
  ];
  for (const [i, path] of routes.entries()) {
    if (env.ONLY && !env.ONLY.split(",").includes(path)) continue;
    try {
      await page.goto(base + path, { waitUntil: "commit", timeout: 60000 });
      await root.locator("[aria-busy=false]").first().waitFor({ timeout: 45000 });
      await actions[i]();
      console.log("PASS", path);
    } catch (e) {
      errors.push(path + " " + e.message.slice(0, 300));
      console.error(errors.at(-1));
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
