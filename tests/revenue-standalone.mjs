import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { build, normalizePath } from "vite";
import ExcelJS from "exceljs";
import { generateCode, initial, initialView } from "../src/pages/RevenueAnalyticsShowcase/config.ts";
import { analyze, validRecords } from "../src/uiComponents/RevenueAnalytics/model.ts";

const records = [
  ...[1,2,3].map(m => ({month: "2025-0"+m, revenue: 120, target: 150})),
  ...[1,2,3].map(m => ({month: "2024-0"+m, revenue: 100})),
  ...[10,11,12].map(m => ({month: "2024-"+m, revenue: 60})),
].map(row => ({...row, department: '  =SUM(2,3)', product: '产品"甲'}));
const view = {...initialView, range: "2025Q1"};
assert.ok(validRecords(records));
assert.ok(!validRecords([...records,records[0]]));
assert.ok(!validRecords([{...records[0], revenue: NaN}]));
assert.equal(analyze(records,view).summary.growth, .2);
assert.equal(analyze(records,view).summary.achievement, .8);
const previous = analyze(records,{...view,comparison:"previous"});
assert.equal(previous.summary.growth, 1);
assert.equal(previous.periods[1].growth, 0);
assert.equal(analyze(records.slice(1),view).summary.revenue, null);
assert.equal(analyze(records.map(r => r.month === "2024-01" ? {...r, revenue: 0} : r),view).periods[0].growth, null);
console.log("PASS 同比、环比、目标、零基数、缺失、重复行及无效金额");

// 调试页只提供复制模板。下方所有入口均严格隔离 pages、工作台和其他 UI 组件。
const root = normalizePath(path.resolve("src")) + "/";
const entry = root + "revenue-isolated.tsx";
const sources = new Map();
const cases = [];
function add(name, code) {
  const file = root + "revenue-isolated-" + name + ".tsx";
  sources.set(file, code);
  cases.push(JSON.stringify(name) + ": () => import('./revenue-isolated-" + name + ".tsx')");
}
const base = generateCode(initial,initialView,[]);
add("regular",base);
add("edited",generateCode({...initial, theme:"dark", title:"销售季报", curve:"#fe5100", numbers:true},
  {...view,point:"2025-02",chart:"lines"}, [{month:"2025-02",department:"",product:"",revenue:3210000,previousYear:0}]));
add("compact",generateCode({...initial,metrics:false,composition:false,formats:[]},initialView,[]));
for (const mode of ["empty","loading","gap","none","offline","server","timeout"]) {
  add(mode,generateCode(initial,mode === "none" ? {...initialView,department:"华东销售部",product:"协作套件"} : initialView,[])
    .replace("createRevenueDemo([])",'createRevenueDemo([], "'+mode+'")'));
}
function staticExample(props) {
  return 'import { RevenueAnalytics } from "./uiComponents/RevenueAnalytics";\n' +
    'export default function Example() { return <RevenueAnalytics defaultView={{range:"2025Q1"}} '+props+' />; }';
}
const data = "records={"+JSON.stringify(records)+"}";
add("local", staticExample(data));
add("deny",staticExample(data+' beforeExport={async () => {throw new Error("denied")}}'));
add("invalid",staticExample('source={async () => JSON.parse("[{}]")}'));
add("slow",staticExample("source={() => new Promise(() => {})} timeoutMs={100}"));
add("race",'import {useState} from "react"; import {RevenueAnalytics} from "./uiComponents/RevenueAnalytics";' +
  'const old = async () => {await new Promise(done => setTimeout(done, 400)); return []}; const next=async()=>'+JSON.stringify(records)+';' +
  'export default function Example() { const [first,change] = useState(true); return <><button onClick={() => change(false)}>切换</button>' +
  '<RevenueAnalytics source={first ? old : next} defaultView={{range:"2025Q1"}} /></>; }');
sources.set(entry, `import {createRoot} from "react-dom/client";
const cases = {${cases.join(",")}};
const key = location.search.slice(1) as keyof typeof cases;
const { default: Example } = await cases[key]();
const root = document.getElementById("root");
if (root) createRoot(root).render(<Example />);`);

function check(id) {
  if (!id.startsWith(root)) return;
  assert.ok(sources.has(id) || /^(uiComponents\/RevenueAnalytics|shared|utils)\//.test(id.slice(root.length)), "跨组件引用 " + id);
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
    name: "revenue-only", enforce: "pre",
    resolveId(id, importer) {
      if (sources.has(id)) return id;
      if (importer === entry && id.startsWith("./revenue-isolated-")) return root + id.slice(2);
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
  const select = (label, value) => page.getByLabel(label,{exact:true}).selectOption(value);
  const canvas = page.locator('div[role="img"] canvas').first();
  async function verifyLayout(width) {
    await page.setViewportSize({width,height:950});
    await page.emulateMedia({colorScheme:width === 768 ? "dark" : "light"});
    await canvas.waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const stats = await page.evaluate(() => {
      const el = document.querySelector('div[role="img"] canvas');
      return [document.documentElement.scrollWidth, el.clientWidth, el.getBoundingClientRect().right];
    });
    assert.ok(stats[0] <= width && stats[1] > 160 && stats[2] <= width,JSON.stringify(stats));
    const icon = await page.locator('[data-name="bar-chart"] svg').first().boundingBox();
    assert.ok(icon && icon.width === 16 && icon.height === 16);
    if (process.env.REVENUE_PREVIEW) await page.screenshot({path:path.join(process.env.REVENUE_PREVIEW,"ra-"+width+".png"),fullPage:true});
  }
  async function download(format, breakdown=false) {
    await hit("导出");
    await hit(format);
    if (breakdown) await page.getByRole("checkbox").check();
    const pending = page.waitForEvent("download",{timeout:15000});
    await hit("下载文件");
    const file = await pending;
    assert.ok(file.suggestedFilename().endsWith(format === "Excel" ? ".xlsx" : "."+format.toLowerCase()));
    const bytes = readFileSync(await file.path());
    if (process.env.REVENUE_PREVIEW && !breakdown)
      writeFileSync(path.join(process.env.REVENUE_PREVIEW, "report" + path.extname(file.suggestedFilename())), bytes);
    return bytes;
  }
  await open("regular");
  for (const width of [320,768,1366]) await verifyLayout(width);
  await canvas.click({position:{x:100,y:120}});
  assert.equal(await page.getByLabel("选择查看时段").inputValue(),"2025-01");
  await hit("按季");
  await hit("环比");
  await hit("柱状");
  await page.getByText(/^上季度/).first().waitFor();
  await hit("曲线");
  await hit("组合");
  await select("统计周期","2025H2");
  await select("筛选部门","华东销售部");
  await select("筛选产品","智能客服");
  await see("分期明细");
  await select("选择查看时段","2025-07");
  const csv = await download("CSV");
  assert.equal(csv.toString().split("\r\n").length,3);
  assert.ok(csv.toString().includes("华东销售部 · 智能客服") && !csv.toString().includes("华南销售部"));
  await hit("全公司");
  await page.getByRole("button",{name:/华东销售部/}).click();
  await see("按产品");
  await select("统计周期","2025");
  await hit("按月");
  await hit("同比");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await download("Excel"));
  assert.deepEqual(workbook.worksheets.map(s=>s.name),["区间汇总","分期明细","营收构成"]);
  assert.equal(workbook.worksheets[1].rowCount,13);
  const total = workbook.worksheets[0].getCell("D2").value;
  const details = workbook.worksheets[1].getColumn(4).values.slice(2);
  assert.equal(typeof total, "number");
  assert.equal(total, details.reduce((a,b)=>a+b,0));
  assert.equal(workbook.worksheets[0].getCell("C2").value,"华东销售部");
  assert.equal(workbook.worksheets[0].getCell("F2").numFmt,"0.00%");
  const monthly = (await download("CSV")).toString().split("\r\n").slice(1);
  assert.equal(monthly.length, 12);
  assert.equal(monthly.reduce((sum,line)=>sum + Number(line.split(",")[3]),0), total);
  const png = await download("PNG");
  assert.equal(png.toString("ascii",1,4),"PNG");
  assert.equal(png.readUInt32BE(16),1684);
  assert.ok(png.length>25000);
  const pdf = (await download("PDF")).toString("latin1");
  assert.ok(pdf.startsWith("%PDF-1.4") && pdf.includes("/Count 3") && pdf.endsWith("%%EOF\n"));
  const start = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(start,start+4),"xref");
  assert.equal([...pdf.matchAll(/\/DCTDecode/g)].length,3);
  console.log("PASS 布局、筛选、构成下钻、Excel 回读、CSV、PNG 与 PDF");
  await open("local");
  await canvas.waitFor();
  const safe = (await download("CSV",true)).toString();
  assert.ok(safe.startsWith("\uFEFF") && safe.includes("\"'  =SUM(2,3)\"") && safe.includes("20.00%"));
  await open("edited");
  await see("销售季报");
  await see("当前对比基数为 0，不计算增长率。");
  assert.ok((await page.locator("body").innerText()).includes("321.0 万"));
  await open("compact");
  await canvas.waitFor();
  assert.equal(await page.getByRole("button",{name:"导出"}).count(),0);
  assert.equal(await page.getByText("营业收入").count(),0);
  await open("deny");
  await hit("导出");
  await hit("下载文件");
  await see("未能生成报表，请检查导出权限后重试。");
  await open("empty"); await see("暂无营收数据");
  await open("loading"); await see("正在加载营收数据"); await canvas.waitFor();
  await open("none"); await see("未找到匹配数据"); await hit("清除筛选"); await canvas.waitFor();
  await open("gap"); await see("部分月份缺报，相关合计和增长率显示为 —，不按零收入计算。");
  for (const [mode, message] of Object.entries({offline:"当前网络不可用",server:"服务器内部错误",timeout:"请求超时",slow:"请求超时",invalid:"数据格式不正确"})) {
    await open(mode);
    await page.getByRole("alert").filter({hasText:message}).waitFor();
    assert.equal(await page.getByRole("button",{name:"导出"}).count(),0);
    if (!["slow","invalid"].includes(mode)) { await hit("重试"); await canvas.waitFor(); }
  }
  await open("race"); await hit("切换"); await canvas.waitFor(); await page.waitForTimeout(500);
  assert.ok(await canvas.isVisible());
  assert.deepEqual(issues,[]);
  console.log("PASS 本地/异步数据、复制参数、编辑、导出拦截、异常、重试和过期响应，无页面或控制台错误");
} finally {
  await browser.close();
}
