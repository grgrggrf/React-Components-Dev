import { build } from "vite";
import path from "node:path";
import { cwd } from "node:process";
import { base, browser, page, routes } from "./studio-browser.mjs";
import { checkRecordSessions } from "./record-sessions.mjs";
import assert from "node:assert/strict";

try {
  const root = path.resolve(cwd(), "src").replaceAll("\\", "/");
  const modules = new Map();
  const entry = root + "/standalone-entry.tsx";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          document.documentElement.dataset.copied = text;
        },
      },
    }),
  );
  for (const [i, route] of routes.entries()) {
    await page.goto(base + route, { waitUntil: "commit", timeout: 60000 });
    await page.locator("[data-preview] [aria-busy=false]").first().waitFor({ timeout: 45000 });
    await page.getByRole("button", { name: "复制组件", exact: true }).click();
    await page.getByText("已复制", { exact: true }).waitFor();
    const text = await page.locator("html").getAttribute("data-copied");
    assert.equal(text, await page.locator("[data-studio] pre").last().textContent());
    modules.set(root + "/standalone-" + i + ".tsx", text);
  }
  // 另放一份含历史附加项的表单，防止只显示当前实例中新建的字段。
  const prefilledForm =
    '<DynamicForm items={[{id:"memo",label:"历史附加项",value:"保留的内容",extra:true}]} />';
  modules.set(
    entry,
    [
      'import {createRoot} from "react-dom/client"',
      'import {DynamicForm} from "./uiComponents/DynamicForm"',
      'import {OrderCard} from "./uiComponents/OrderCard"',
      'import {FileUploader} from "./uiComponents/FileUploader"',
      'import {ApprovalFlow} from "./uiComponents/ApprovalFlow"',
      ...routes.map((_, i) => "import Example" + i + ' from "./standalone-' + i + '.tsx"'),
      'createRoot(document.getElementById("root")).render(<>' +
        routes.map((_, i) => "<Example" + i + "/>").join("") +
        "</>)",
      'createRoot(document.getElementById("prefilled")).render(' + prefilledForm + ")",
      'const sessionRoot = createRoot(document.getElementById("record-session"))',
      'window.showForm = props => sessionRoot.render(<DynamicForm {...props} />)',
      'window.showOrder = props => sessionRoot.render(<OrderCard {...props} />)',
      'window.showFiles = props => sessionRoot.render(<FileUploader {...props} />)',
      'window.showApproval = props => sessionRoot.render(<ApprovalFlow {...props} />)',
    ].join("\n"),
  );
  const bundle = await build({
    configFile: false,
    publicDir: false,
    logLevel: "error",
    plugins: [
      {
        name: "standalone-examples",
        enforce: "pre",
        resolveId(id, importer) {
          if (modules.has(id)) return id;
          if (importer === entry && id.startsWith("./standalone-")) return root + "/" + id.slice(2);
        },
        load(id) {
          return modules.get(id);
        },
      },
    ],
    build: { write: false, minify: false, rolldownOptions: { input: entry } },
  });
  const assets = new Map();
  let script = "";
  let styles = "";
  for (const file of bundle.output) {
    if (file.type === "chunk") {
      for (const id of Object.keys(file.modules))
        assert.doesNotMatch(id.replaceAll("\\", "/"), /\/src\/(pages|components|routes|test)\//);
      if (file.isEntry) script = file.fileName;
      assets.set("/" + file.fileName, { contentType: "application/javascript", body: file.code });
    } else if (file.fileName.endsWith(".css")) {
      styles += '<link rel="stylesheet" href="/' + file.fileName + '">';
      assets.set("/" + file.fileName, { contentType: "text/css", body: file.source });
    }
  }
  assert.ok(script);
  await page.route(base + "/**", (route) => {
    const name = new URL(route.request().url()).pathname;
    if (name === "/standalone")
      return route.fulfill({
        contentType: "text/html",
        body:
          styles +
          '<div id="root"></div><div id="prefilled"></div><div id="record-session"></div><script type="module" src="/' +
          script +
          '"></script>',
      });
    if (assets.has(name)) return route.fulfill(assets.get(name));
    return route.continue();
  });
  await page.goto(base + "/standalone", { timeout: 60000 });
  await page
    .locator("#root .rc-records")
    .nth(routes.length - 1)
    .waitFor();
  assert.equal(await page.locator("#root .rc-records").count(), routes.length);
  const prefilled = page.locator("#prefilled");
  assert.equal(await prefilled.getByLabel("历史附加项").inputValue(), "保留的内容");
  await prefilled.getByText("删除附加项").click();
  assert.equal(await prefilled.getByLabel("历史附加项").count(), 0);
  assert.equal(await page.locator("[role=alert]").count(), 0);
  await checkRecordSessions(page);
  assert.deepEqual(errors, []);
  console.log("PASS standalone examples", routes.length);
} finally {
  await browser.close();
}
