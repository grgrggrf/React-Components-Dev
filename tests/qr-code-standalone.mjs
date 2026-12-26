import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import ts from "typescript";
import { build, normalizePath } from "vite";
import { initial, titles } from "../src/pages/QRCodeShowcase/config.ts";
import { generateCode } from "../src/pages/QRCodeShowcase/code.ts";

// 仅在准备阶段读取配置生成器。之后类型和运行时都不得依赖调试页、工作台或其他公共组件。
const root = normalizePath(path.resolve("src")) + "/";
const entry = root + "qr-isolated.tsx";
const sources = new Map();
const cases = [];
function add(name, code) {
  const file = root + "qr-isolated-" + name + ".tsx";
  sources.set(file, code);
  cases.push(JSON.stringify(name) + ": () => import('./qr-isolated-" + name + ".tsx')");
}
for (const scene of Object.keys(titles)) add(scene, generateCode(initial(scene)));
for (const mode of ["split", "landing", "guide"]) {
  const data = initial("app");
  if (mode === "guide") data.content.view = "guide";
  else data.content.mode = mode;
  add(mode, generateCode(data));
}
const canvas = initial("custom");
canvas.appearance.type = "canvas";
canvas.appearance.size = 300;
canvas.content.status = "timeout";
canvas.appearance.states = { timeout: { icon: "wifi-off", title: "请求超时，保留设置", action: "再来一次" } };
add("canvas", generateCode(canvas));
const poster = initial("profile");
poster.appearance.type = "canvas";
poster.content.cover = "pine";
add("poster", generateCode(poster));
add("download", `
import { useState } from "react";
import { QRDownload, type QRDownloadState, type QRPlatform } from "./uiComponents/QRCode";
const config = ${JSON.stringify(initial("app").content)} as const;
export default function Download() {
  const [device, change] = useState<QRPlatform>("android");
  const [state, set] = useState<QRDownloadState>("normal");
  const [link, show] = useState("");
  return <>
    <button onClick={() => change("wechat")}>微信</button>
    <button onClick={() => set("dead")}>失效</button>
    <button onClick={() => set("removed")}>下架</button>
    <button onClick={() => set("limit")}>限次</button>
    <QRDownload view="guide" config={config} platform={device} state={state}
      onRetry={() => set("normal")} onNavigate={(_,url) => show(url)}/>
    <output>{link}</output>
  </>;
}`);
for (const [kind, modes] of Object.entries({
  ticket: ["unknown", "refund", "wrong"], payment: ["unknown", "unpaid", "expired"],
  login: ["empty", "timeout", "offline", "server"],
})) {
  for (const mode of modes) add(kind + mode, generateCode(initial(kind)).replace("createQRDemo(config)", 'createQRDemo(config,"' + mode + '")'));
}
add("edge", `
import { QRCode, QRDownload, detectQRPlatform, videoShareLink } from "./uiComponents/QRCode";
export default function Check(){
  return <>
    <QRCode value="   " /><QRCode value={"大".repeat(2000)} />
    <QRDownload config={{mode:"smart", name:"测试", store:"play", channels:{smart:{url:"javascript:void(0)"}}}} />
    <p>{detectQRPlatform("MicroMessenger Android")}</p>
    <p>{videoShareLink("https://example.com/a?t=5&ref=1#vid",462,true)}</p>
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
  assert.ok(sources.has(id) || /^(uiComponents\/QRCode|shared|utils)\//.test(id.slice(root.length)), "跨组件引用 " + id);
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
for (const src of program.getSourceFiles()) check(src.fileName);
console.log("PASS 独立 TSX 与类型依赖", cases.length);

const bundle = await build({
  configFile: false, publicDir: false, logLevel: "error",
  plugins: [{
    name: "qr-only", enforce: "pre",
    resolveId(id, importer) {
      if (sources.has(id)) return id;
      if (importer === entry && id.startsWith("./qr-isolated-")) return root + id.slice(2);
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
  async function open(key, status = "ready") {
    console.log("检查", key);
    await page.goto(origin + "/?" + key);
    if (status) await page.locator('[data-qr-status="' + status + '"]').first().waitFor();
    assert.deepEqual(issues, []);
  }
  for (const key of Object.keys(titles)) {
    await open(key);
    if (key === "ticket" || key === "video") {
      const background = await page.locator("#root h2").first().evaluate(node => getComputedStyle(node.parentElement).backgroundImage);
      assert.ok(background.startsWith('url("data:image/svg+xml'), key + " 缺少封面");
    }
    for (const width of [320, 768, 1366]) {
      await page.setViewportSize({ width, height: 860 });
      await page.emulateMedia({colorScheme: width === 768 ? "dark" : "light"});
      await page.evaluate(() => { document.documentElement.style.colorScheme = "light dark"; });
      const box = await page.locator('[data-qr-status="ready"] svg[role=img]').first().boundingBox();
      assert.ok(box && box.width > 85 && Math.abs(box.width-box.height) < 2, key + " " + width + " " + JSON.stringify(box));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth ? [] :
        [...document.querySelectorAll("#root *")].filter(e => e.getBoundingClientRect().right > innerWidth).map(e => e.tagName + "." + e.className).slice(0,6));
      assert.deepEqual(overflow, [], key + " 横向溢出 " + width + " " + overflow.join(", "));
    }
  }
  console.log("PASS 七个场景 320、768、1366px 的二维码尺寸和页面宽度");
  await open("split");
  assert.equal(await page.locator('[data-qr-status="ready"]').count(), 2);
  await open("landing");
  await open("guide", null);
  await see("前往 App Store");
  await open("download", null);
  await hit("前往华为应用市场"); await see("https://example.com/android/huawei");
  await hit("微信"); await see("请在浏览器中打开");
  await hit("选择下载渠道"); await hit("前往 App Store"); await see("https://example.com/ios/shanhai");
  await hit("失效"); await hit("备用下载地址"); await see("https://example.com/backup");
  await hit("下架"); await hit("联系客服"); await see("https://example.com/help");
  await hit("限次"); await see("已达到打开次数上限");
  await hit("重新获取"); await see("请在浏览器中打开");
  await open("edge", "empty");
  await see("二维码内容过长"); await see("未配置下载地址"); await see("wechat");
  await see("https://example.com/a?t=462&ref=1#vid");
  await open("canvas", "timeout");
  await see("请求超时，保留设置"); await hit("再来一次");
  await page.locator("canvas").waitFor();
  for (const [key, label] of [["canvas", "保存 PNG"], ["custom","SVG"], ["profile","导出名片"], ["poster","导出名片"]]) {
    await open(key, key === "canvas" ? "timeout" : "ready");
    if (key === "canvas") await hit("再来一次");
    const [file] = await Promise.all([page.waitForEvent("download"), hit(label)]);
    assert.equal(await file.failure(), null);
  }
  await open("video");
  await page.getByRole("checkbox").uncheck(); await see("扫码观看");
  await hit("关闭分享"); await hit("分享"); await see("扫码观看");
  console.log("PASS 状态编辑、双码、引导、空值、超长文本、导出和视频进度");
  for (const status of ["offline","empty","timeout","server"]) {
    await open("login" + status, status);
    await page.locator('[data-qr-status] button').click();
    await see("模拟扫码");
  }
  await open("login"); await hit("模拟扫码"); await hit("确认登录"); await see("登录成功");
  await open("ticketrefund","expired"); await see("门票已退款");
  await open("ticketwrong"); await hit("扫码核销"); await see("场次不符");
  await open("ticketunknown"); await hit("扫码核销"); await hit("核对核销记录"); await hit("模拟再次扫码"); await see("请勿重复入场");
  for (const mode of ["unknown", "unpaid"]) {
    await open("payment" + mode); await hit("模拟扫码"); await hit("确认付款");
    await see("暂未收到结果");
    assert.equal(await page.getByRole("button", {name: "确认付款"}).count(), 0);
    await hit("核对支付结果"); await see(mode === "unknown" ? "支付成功" : "核对完成，订单未扣款");
  }
  await open("paymentexpired", "expired");
  assert.deepEqual(issues, []);
  console.log("PASS 登录异常恢复、验票防重复、订单超时两种结果、过期，无控制台错误");
} finally {
  await browser.close();
}
