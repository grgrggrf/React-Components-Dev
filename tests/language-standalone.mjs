import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import ts from "typescript";
import { build, normalizePath } from "vite";
import { readFileSync } from "node:fs";
import { initial, variants, generateCode } from "../src/pages/TextTranslatorShowcase/config.ts";
import { initial as settings, generateCode as generateSite } from "../src/pages/LanguageSwitcherShowcase/config.ts";
import { examples } from "../src/uiComponents/TextTranslator/phrases.ts";

// 仅在准备阶段读取配置生成器。之后类型和运行时都不得依赖调试页、工作台或其他公共组件。
const root = normalizePath(path.resolve("src")) + "/";
const entry = root + "language-isolated.tsx";
const sources = new Map();
const cases = [];
function add(name, code) {
  const file = root + "language-isolated-" + name + ".tsx";
  sources.set(file, code);
  cases.push(JSON.stringify(name) + ": () => import('./language-isolated-" + name + ".tsx')");
}
for (const variant of Object.keys(variants)) add(variant, generateCode(initial(variant)));
const template = readFileSync("src/pages/LanguageSwitcherShowcase/Travel.tsx", "utf8");
for (const variant of ["button", "compact", "list"]) {
  add(variant, generateSite({ ...settings, variant, choice: "zh" }, template));
}
add("plain", generateSite({ ...settings, variant: "list", choice: "ja" }, template, false));
add("malformed", `
import { TextTranslator } from "./uiComponents/TextTranslator";
export default function Invalid() {
  return <TextTranslator defaultText="测试" delayMs={0} source={async () => JSON.parse('{"text":123}')} />;
}`);
add("slow", `
import { TextTranslator } from "./uiComponents/TextTranslator";
export default function Slow() {
  return <TextTranslator defaultText="测试" delayMs={0} timeoutMs={100} source={async () => new Promise(() => {})} />;
}`);
add("race", `
import { TextTranslator } from "./uiComponents/TextTranslator";
export default function Race() {
  return <TextTranslator defaultText="最早" delayMs={0} source={async ({text}) => {
    await new Promise(done => setTimeout(done, text === "最早" ? 480 : 10));
    return {text: text === "最早" ? "old reply" : "new reply"};
  }} />;
}`);
add("emptyList", generateCode({ ...initial("comments"), items: [] }));
add("browserApi", generateCode({ ...initial("text"), autoTranslate: false }, true));
for (const option of ["empty", "timeout", "offline", "server", "quota", "unsupported", "loading"]) {
  add(option, generateCode({ ...initial("text"), delayMs: 10 })
    .replace("import { TextTranslator", "import { TextTranslator, createTranslationDemo")
    .replace("export default", 'const source = createTranslationDemo("' + option + '");\nexport default')
    .replace("{...config}", "{...config} source={source}"));
}
add("hiddenSend", `
import { Activity, useState } from "react";
import { TextTranslator } from "./uiComponents/TextTranslator";
const config = ${JSON.stringify(initial("chat"))} as const;
export default function Hidden() {
  const [visible, show] = useState(true);
  return <>
    <button onClick={() => show(v => !v)}>切换会话</button>
    <Activity mode={visible ? "visible" : "hidden"}>
      <TextTranslator {...config} onSend={() => new Promise<void>(() => {})} />
    </Activity>
  </>;
}`);
add("lostReceipt", generateCode({ ...initial("chat"), timeoutMs: 400, delayMs: 10 })
  .replace("{...config}", `{...config} onSend={(_, signal) => {
    document.body.dataset.requests = String(Number(document.body.dataset.requests || 0) + 1);
    signal.addEventListener("abort", () => { document.body.dataset.cancelled = "true"; });
    return new Promise<void>(() => {});
  }}`));
add("failedSend", generateCode(initial("chat"))
  .replace("{...config}", '{...config} onSend={async () => { throw new Error("offline"); }}'));
add("policy", `
import { LanguageSwitcher, resolveLanguage } from "./uiComponents/LanguageSwitcher";
export default function Policy() {
  return <>
    <output>{[
      resolveLanguage({ hints:{ url:"ja", browser:["zh"] }, choice:"fr" }),
      resolveLanguage({ choice:"ko", hints:{ country:"US" } }),
      resolveLanguage({ hints:{ browser:["de", "fr"], country:"US" } }),
      resolveLanguage({ hints:{ country:"ES" } }),
      resolveLanguage({ hints:{ timeZone:"Asia/Seoul" } }),
      resolveLanguage({ hints:{ browser:["it"] }, fallback:"zh" }),
      resolveLanguage({ hints:{ account:"en", browser:["zh"] } }),
    ].map(x => x.language).join(",")}</output>
    <LanguageSwitcher variant="list" mode="prompt" hints={{country:"JP"}} />
  </>;
}`);
sources.set(entry, `import {createRoot} from "react-dom/client";
const cases = {${cases.join(",")}};
const key = location.search.slice(1) as keyof typeof cases;
const { default: Example } = await cases[key]();
const root = document.getElementById("root");
if (root) createRoot(root).render(<Example />);`);

function check(id) {
  if (!id.startsWith(root)) return;
  assert.ok(sources.has(id) || /^(uiComponents\/(?:TextTranslator|LanguageSwitcher)|shared|utils)\//.test(id.slice(root.length)), "跨组件引用 " + id);
}
const config = ts.readConfigFile("tsconfig.app.json", ts.sys.readFile);
const { options } = ts.convertCompilerOptionsFromJson(config.config.compilerOptions, process.cwd());
const host = ts.createCompilerHost({ ...options, strict: true });
const { fileExists, readFile } = host;
host.fileExists = file => sources.has(file) || fileExists(file);
host.readFile = file => sources.get(file) ?? readFile(file);
const program = ts.createProgram([...sources.keys()], { ...options, strict: true }, host);
const errors = ts.getPreEmitDiagnostics(program);
if (errors.length) throw new Error(ts.formatDiagnostics(errors, host).slice(0,3500));
for (const src of program.getSourceFiles()) {
  check(src.fileName);
  if (!src.fileName.startsWith(root) || sources.has(src.fileName)) continue;
  for (const item of ts.preProcessFile(src.text, true, true).importedFiles) {
    if (!item.fileName.startsWith(".")) continue;
    const target = normalizePath(path.resolve(path.dirname(src.fileName), item.fileName));
    if (target.startsWith(root + "uiComponents/")) {
      const component = target.slice(root.length).split("/")[1];
      assert.ok(src.fileName.startsWith(root + "uiComponents/" + component + "/"), "跨目录引用 " + src.fileName);
    }
  }
}
console.log("PASS 独立 TSX 与类型依赖", cases.length);

const bundle = await build({
  configFile: false, publicDir: false, logLevel: "error",
  plugins: [{
    name: "language-only", enforce: "pre",
    resolveId(id, importer) {
      if (sources.has(id)) return id;
      if (importer === entry && id.startsWith("./language-isolated-")) return root + id.slice(2);
    },
    load(id) { return sources.get(id); },
    generateBundle() { for (const id of this.getModuleIds()) check(id); },
  }],
  build: { target: "esnext", write: false, minify: false, cssCodeSplit: false, rolldownOptions: { input: entry } },
});
const files = new Map();
let main, css;
for (const f of bundle.output) {
  const url = "/" + f.fileName;
  if (f.type === "chunk" && f.isEntry) main = url;
  if (url.endsWith(".css")) css = url;
  files.set(url, f.type === "chunk" ? f.code : f.source);
}
assert.ok(main && css);
files.set("/", '<!doctype html><html lang="zh"><meta charset="utf-8"><link rel="stylesheet" href="' + css +
  '"><body><div id="root"></div><script type="module" src="' + main + '"></script></body></html>');
console.log("PASS 独立内存打包，无其他 UI 组件和工作台依赖");

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const origin = "http://127.0.0.1:5187";
  const issues = [];
  page.on("pageerror", e => issues.push(e.message));
  page.on("console", m => { if (m.type() === "error") issues.push(m.text().slice(0, 220)); });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !files.has(url.pathname)) return route.abort();
    const type = { js:"text/javascript", css:"text/css", svg:"image/svg+xml" }[url.pathname.split(".").pop()] || "text/html";
    return route.fulfill({ contentType: type, body: Buffer.from(files.get(url.pathname)) });
  });
  const see = text => page.getByText(text, { exact: true }).first().waitFor();
  const hit = name => page.getByRole("button", { name, exact: true }).first().click();
  async function open(key) {
    console.log("检查", key);
    await page.goto(origin + "/?" + key);
    await page.locator("#root > *").first().waitFor();
    assert.deepEqual(issues, []);
  }
  for (const key of [...Object.keys(variants), "button", "compact", "list"]) {
    await open(key);
    for (const width of [320, 768, 1366]) {
      await page.setViewportSize({ width, height: 860 });
      await page.emulateMedia({ colorScheme: width === 768 ? "dark" : "light" });
      await page.evaluate(() => { document.documentElement.style.colorScheme = "light dark"; });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), key + " overflow " + width);
    }
  }
  await open("policy");
  await see("ja,ko,fr,es,ko,zh,en");
  await hit("切换至 · 日本語");
  assert.equal(await page.getByRole("button", { name: "日本語", exact: true }).getAttribute("aria-pressed"), "true");
  await open("button");
  await page.locator("header button").first().click();
  await page.getByRole("menuitem", { name: "English" }).click();
  await see("Coast Trips");
  await page.reload(); await see("Coast Trips");
  await open("list");
  for (const [name, title] of [["日本語","山海トラベル"],["한국어","산과 바다 여행"],["Español","Viajes al mar"],
    ["Français","Escapades"],["简体中文","山海旅行"]]) {
    await hit(name); await see(title);
  }
  console.log("PASS 三种宽度、六语、自动来源、建议模式、持久化");
  await open("text");
  await see(examples[0][1]); await hit("正式"); await see(examples[1][1]);
  await hit("交换语言"); await see(examples[0][0]);
  await hit("清空");
  const input = page.locator("textarea").first();
  await page.locator("select").first().selectOption("auto");
  await input.fill("Bonjour");
  await see(examples[9][0]);
  await input.fill("unsupported sentence xxxxx"); await see("暂无此例句，请试用示例或手动填写译文。");
  await hit("编辑译文"); await page.locator("textarea").last().fill("手动结果"); await hit("完成"); await see("手动结果");
  await page.getByRole("button", { name: "收藏", exact: true }).last().click(); await hit("历史"); await hit("历史");
  await open("emptyList"); await see("暂无内容");
  await open("comments"); await hit("全部翻译"); await see(examples[15][0]); await hit("全部收起");
  await open("chat"); await hit("模拟发送"); await see(examples[11][2]);
  await open("failedSend"); await hit("发送"); await page.getByRole("alert").getByText("已核对，未发送").waitFor(); await hit("已核对，未发送");
  assert.equal(await input.inputValue(), examples[11][0]);
  await open("hiddenSend");
  await hit("发送"); await hit("切换会话"); await hit("切换会话");
  await hit("已核对，未发送");
  assert.equal(await input.inputValue(), examples[11][0]);
  await open("lostReceipt");
  await hit("发送");
  await page.getByRole("alert").waitFor();
  assert.equal(await input.inputValue(), examples[11][0]);
  assert.equal(await page.locator("body").getAttribute("data-cancelled"), "true");
  assert.ok(await page.getByRole("button", { name: "发送", exact: true }).isDisabled());
  await hit("已核对，已发送");
  assert.equal(await input.inputValue(), "");
  assert.equal(await page.locator("body").getAttribute("data-requests"), "1");
  await open("subtitles"); await see(examples[19][0]); await hit("00:10");
  await see("00:10 / 00:20"); await hit("关闭字幕"); await hit("双语"); await see(examples[20][0]);
  await open("reading"); await see(examples[18][0]);
  await open("product"); await see(examples[40][0]);
  for (const [mode, message] of Object.entries({ empty:"空数据", timeout:"请求超时", offline:"网络已断开", server:"翻译服务异常",
    quota:"翻译额度已用完", unsupported:"当前环境或语言暂不支持" })) {
    await open(mode);
    await page.getByText(message, { exact: false }).first().waitFor();
    await hit("重试"); await see(examples[0][1]);
  }
  await open("malformed"); await page.getByText("翻译服务异常", { exact: false }).first().waitFor();
  await open("slow"); await page.getByText("请求超时", { exact: false }).first().waitFor();
  await open("race"); await page.getByText("翻译中…").first().waitFor();
  await input.fill("最新"); await see("new reply");
  await page.waitForTimeout(520);
  assert.equal(await page.getByText("old reply").count(), 0);
  await open("loading"); await hit("取消"); await hit("清空"); await input.fill("你好"); await see(examples[9][1]);
  await page.addInitScript(() => {
    Object.defineProperty(window, "Translator", { configurable:true, value:{
      availability: async () => "available",
      create: async ({ targetLanguage }) => ({
        translate: async text => targetLanguage + " · " + text,
        destroy: () => { document.body.dataset.destroyed = "yes"; },
      }),
    } });
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("denied", "SecurityError"); } });
  });
  await open("browserApi"); await hit("翻译"); await see("en · " + examples[0][0]);
  assert.equal(await page.locator("body").getAttribute("data-destroyed"), "yes");
  await open("plain"); await hit("한국어"); await see("이번에만");
  assert.equal(await page.locator("html").getAttribute("lang"), "ko");
  assert.deepEqual(issues, []);
  console.log("PASS 六场景、编辑与换向、发送失败保护、故障与重试、取消，无控制台错误");
} finally {
  await browser.close();
}
