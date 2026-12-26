import assert from "node:assert/strict";

// 在 studio-copy 的独立入口里复用同一个 React 根节点，调用方不传 React key。
export async function checkRecordSessions(page) {
  const form = page.locator("#record-session");
  const input = form.locator("input").first();
  const click = (name) => form.getByRole("button", { name, exact: true }).click();
  const visible = (text) => form.getByText(text, { exact: false }).first().waitFor();

  // 旧快照不能出现在新数据源的等待页或失败页。
  await page.evaluate(() => window.showForm({ load: async () => [{ id: "name", label: "客户甲" }] }));
  await visible("客户甲");
  await input.fill("甲的未保存输入");
  await page.evaluate(() => window.showForm({
    load: () => new Promise((_, reject) => { window.failRead = () => reject(new Error("客户乙读取失败")); }),
  }));
  await visible("加载中");
  assert.equal(await form.locator("input").count(), 0);
  await page.waitForFunction(() => !!window.failRead);
  await page.evaluate(() => window.failRead());
  await visible("客户乙读取失败");
  assert.equal(await form.locator("input").count(), 0);
  assert.equal(await form.getByText("客户甲").count(), 0);

  // 同一加载函数和相同字段 ID。切换时连同表单外层状态、草稿、写入与成功回调一起隔离。
  await page.evaluate(() => {
    window.account = "甲";
    window.readAccount = async () => [{ id: "name", label: "账号" + window.account }];
    window.showForm({
      scopeKey: "甲", load: window.readAccount,
      save: (_, { signal }) => new Promise((resolve) => {
        window.oldSignal = signal;
        window.finishSave = () => resolve([{ id: "name", label: "旧回执" }]);
      }),
    });
  });
  await visible("账号甲");
  await input.fill("甲的草稿");
  await click("保存草稿");
  await click("提交申请");
  await page.waitForFunction(() => !!window.oldSignal);
  await page.evaluate(() => {
    window.account = "乙";
    window.showForm({ scopeKey: "乙", load: window.readAccount });
  });
  await visible("账号乙");
  assert.equal(await page.evaluate(() => window.oldSignal.aborted), true);
  await click("恢复草稿");
  await visible("没有可用的草稿");
  assert.equal(await input.inputValue(), "");
  await input.fill("乙的输入");
  await page.evaluate(() => window.finishSave());
  await click("新增附加项");
  await visible("附加说明");
  assert.equal(await input.inputValue(), "乙的输入");
  assert.equal(await form.getByText("提交成功").count(), 0);
  assert.equal(await form.getByText("旧回执").count(), 0);

  // 内联数组仅重建引用时保留编辑，真正换对象时隔离输入和无标识的临时草稿。
  await page.evaluate(() => window.showForm({ items: [{ id: "name", label: "本地甲" }] }));
  await visible("本地甲");
  await input.fill("仅限本地甲");
  await click("保存草稿");
  await page.evaluate(() => window.showForm({ compact: true, items: [{ id: "name", label: "本地甲" }] }));
  await form.locator('[data-density="compact"]').waitFor();
  assert.equal(await input.inputValue(), "仅限本地甲");
  await page.evaluate(() => window.showForm({ items: [{ id: "name", label: "本地乙" }] }));
  await visible("本地乙");
  await click("恢复草稿");
  await visible("没有可用的草稿");
  assert.equal(await input.inputValue(), "");

  // 写入成功后断网，布尔核对成功但刷新又失败。恢复时只读，不能再执行写入。
  await page.evaluate(() => {
    window.writes = [];
    window.checks = [];
    let reads = 0;
    window.showForm({
      scopeKey: "同步",
      load: async () => {
        reads++;
        if (reads === 2) throw new Error("刷新断网");
        return [{ id: "name", label: "正式资料", value: reads === 1 ? "原值" : "服务端修正值" }];
      },
      save: async (_, { requestId }) => {
        window.writes.push(requestId);
        throw Object.assign(new Error(), { code: "ERR_NETWORK" });
      },
      check: async ({ requestId }) => { window.checks.push(requestId); return true; },
    });
  });
  await visible("正式资料");
  await input.fill("候选值");
  await click("提交申请");
  await click("核对结果");
  await visible("已提交");
  assert.equal(await form.getByRole("button", { name: "重试提交" }).count(), 0);
  assert.equal(await input.inputValue(), "候选值");
  await click("重新获取结果");
  await visible("提交成功");
  assert.equal(await input.inputValue(), "服务端修正值");
  const { writes, checks } = await page.evaluate(() => ({ writes: window.writes, checks: window.checks }));
  assert.equal(writes.length, 1);
  assert.deepEqual(checks, writes);

  // 错单和处理中都只能再核对，最终使用同一请求的正式记录。
  await page.evaluate(() => {
    let attempt = 0;
    window.showForm({
      scopeKey: "回执", items: [{ id: "name", label: "核对资料" }],
      save: async () => { throw Object.assign(new Error(), { code: "ECONNABORTED" }); },
      check: async ({ requestId }) => {
        attempt++;
        if (attempt === 1) return { requestId: "other", rows: [] };
        if (attempt === 2) return "pending";
        return { requestId, rows: [{ id: "name", label: "本次记录", value: "正式编号" }] };
      },
    });
  });
  await visible("核对资料");
  await click("提交申请");
  await click("核对结果");
  await visible("数据格式不正确");
  await click("核对结果");
  await visible("处理中");
  assert.equal(await form.getByRole("button", { name: "重试提交" }).count(), 0);
  await click("核对结果");
  await visible("本次记录");
  assert.equal(await input.inputValue(), "正式编号");

  // 明确未执行才开放原请求重试。
  await page.evaluate(() => {
    window.retries = [];
    window.showForm({
      scopeKey: "未执行", items: [{ id: "name", label: "待重试资料" }],
      save: async (rows, { requestId }) => {
        window.retries.push(requestId);
        if (window.retries.length === 1) throw Object.assign(new Error(), { code: "ERR_NETWORK" });
        return rows;
      },
      check: async () => "missing",
    });
  });
  await visible("待重试资料");
  await click("提交申请");
  await click("核对结果");
  await click("重试提交");
  await visible("提交成功");
  const retries = await page.evaluate(() => window.retries);
  assert.equal(retries.length, 2);
  assert.ok(retries[0]);
  assert.equal(retries[1], retries[0]);

  // 缺少核对接口时，由使用者在业务系统核实。已经提交的操作只重新读取。
  await page.evaluate(() => {
    window.manualWrites = 0;
    window.showForm({
      scopeKey: "手工核实",
      load: async () => [{ id: "name", label: "待核实资料", value: window.manualWrites ? "已生效的值" : "" }],
      save: async () => {
        window.manualWrites++;
        throw Object.assign(new Error(), { code: "ERR_NETWORK" });
      },
    });
  });
  await visible("待核实资料");
  await input.fill("手工核实前");
  await click("提交申请");
  await visible("请求编号");
  assert.equal(await form.getByRole("button", { name: "重试提交" }).count(), 0);
  await click("已核实提交，获取结果");
  await visible("提交成功");
  assert.equal(await input.inputValue(), "已生效的值");
  assert.equal(await page.evaluate(() => window.manualWrites), 1);

  // 核对过程中切换到其他账号，不得把迟到的正式记录写进新表单。
  await page.evaluate(() => window.showForm({
    scopeKey: "等核对", items: [{ id: "name", label: "原申请" }],
    save: async () => { throw Object.assign(new Error(), { code: "ETIMEDOUT" }); },
    check: ({ requestId, signal }) => new Promise((resolve) => {
      window.checkSignal = signal;
      window.finishCheck = () => resolve({ requestId, rows: [{ id: "name", label: "旧申请" }] });
    }),
  }));
  await visible("原申请");
  await click("提交申请");
  await click("核对结果");
  await page.waitForFunction(() => !!window.checkSignal);
  await page.evaluate(() => window.showForm({
    scopeKey: "另一账号", items: [{ id: "name", label: "新申请" }],
  }));
  await visible("新申请");
  assert.equal(await page.evaluate(() => window.checkSignal.aborted), true);
  await page.evaluate(() => window.finishCheck());
  await click("新增附加项");
  await visible("附加说明");
  assert.equal(await form.getByText("旧申请").count(), 0);
  assert.equal(await form.getByText("提交成功").count(), 0);

  // 后端只返回 true 且没有读取接口时，明确区分本地提交值和最终数据。
  await page.evaluate(() => window.showForm({
    scopeKey: "旧接口", items: [{ id: "name", label: "旧接口申请" }],
    save: async () => { throw Object.assign(new Error(), { code: "ERR_NETWORK" }); },
    check: async () => true,
  }));
  await visible("旧接口申请");
  await input.fill("本地提交值");
  await click("提交申请");
  await click("核对结果");
  await visible("仅显示提交时的内容");
  assert.equal(await input.inputValue(), "本地提交值");

  // 不同对象可能有相同的行编号。旧详情应收起，核对后采用后端状态而非客户端推算的状态。
  await page.evaluate(() => {
    window.order = { id: "01", goods: [{ name: "订单商品", quantity: 1, price: 10 }], status: "待付款" };
    window.showOrder({ scopeKey: "店铺甲", items: [window.order] });
  });
  await click("订单详情");
  await visible("暂无物流记录");
  await page.evaluate(() => window.showOrder({
    scopeKey: "店铺乙", items: [window.order],
    save: async () => { throw Object.assign(new Error(), { code: "ERR_NETWORK" }); },
    check: async ({ requestId }) => ({ requestId, rows: [{ ...window.order, status: "取消审核中" }] }),
  }));
  await form.getByText("暂无物流记录", { exact: false }).waitFor({ state: "detached" });
  await click("取消订单");
  await click("核对结果");
  await visible("取消审核中");
  assert.equal(await form.getByText("已取消", { exact: true }).count(), 0);

  // 切换上传对象时取消旧任务，并清掉本地文件。
  await page.evaluate(() => window.showFiles({
    scopeKey: "甲附件", compress: false, auto: true, accept: ".txt",
    upload: (_, { signal }) => new Promise((resolve) => {
      window.uploadSignal = signal;
      window.finishUpload = resolve;
    }),
  }));
  await form.locator('input[type="file"]').setInputFiles({
    name: "private.txt", mimeType: "text/plain", buffer: Buffer.from("private"),
  });
  await visible("private.txt");
  await page.waitForFunction(() => !!window.uploadSignal);
  await page.evaluate(() => window.showFiles({ scopeKey: "乙附件", emptyText: "新账号没有附件" }));
  await visible("新账号没有附件");
  await page.waitForFunction(() => window.uploadSignal.aborted);
  await page.evaluate(() => window.finishUpload());
  assert.equal(await form.getByText("private.txt").count(), 0);

  // 同一会签流程只切换模拟审批人，审批记录保留，草拟意见与转交对象隔离。
  await page.evaluate(() => {
    window.steps = [{ id: "1", name: "复核", people: ["甲", "乙"], mode: "会签", passed: [] }];
    window.showApproval({ actor: "甲", items: window.steps });
  });
  const reason = form.getByPlaceholder("审批意见");
  const target = form.getByPlaceholder("转交给");
  await reason.fill("甲的意见");
  await target.fill("丙");
  await page.evaluate(() => window.showApproval({ actor: "乙", items: window.steps, compact: true }));
  await form.locator('[data-density="compact"]').waitFor();
  assert.equal(await reason.inputValue(), "");
  assert.equal(await target.inputValue(), "");
  await click("通过");
  await visible("乙 · 通过");
  await page.evaluate(() => window.showApproval({ actor: "甲", items: window.steps }));
  await reason.waitFor();
  await visible("乙 · 通过");
}
