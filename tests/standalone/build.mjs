import assert from "node:assert/strict";
import path from "node:path";
import ts from "typescript";
import { build, normalizePath } from "vite";

const root = normalizePath(path.resolve("src")) + "/";
const modules = ["StepFlow", "MediaCarousel", "BrowsingHistory", "VideoPlayer", "Favorites",
  "FavoriteButton", "FavoritePicker", "ColorPalette", "ConfirmDialog"];

// 从每个公共组件分别遍历依赖。业务示例可组合多个组件，但组件不能反向引用示例或其他组件。
function checkEdges(edges) {
  for (const name of modules) {
    const queue = new Set([...edges.keys()].filter(id => id.startsWith(root + "uiComponents/" + name + "/")));
    assert.ok(queue.size, "没有加载 " + name);
    for (const id of queue) {
      for (const next of edges.get(id) ?? []) {
        const relative = next.slice(root.length);
        assert.ok(relative.startsWith("uiComponents/" + name + "/") ||
          /^(shared|utils|services)\//.test(relative), name + " 存在跨组件引用 " + id + " -> " + next);
        queue.add(next);
      }
    }
  }
}

function types(sources) {
  const config = ts.readConfigFile("tsconfig.app.json", ts.sys.readFile);
  const { options } = ts.convertCompilerOptionsFromJson(config.config.compilerOptions, process.cwd());
  const host = ts.createCompilerHost({ ...options, strict: true });
  const { readFile, fileExists } = host;
  host.fileExists = file => sources.has(file) || fileExists(file);
  host.readFile = file => sources.get(file) ?? readFile(file);
  const program = ts.createProgram([...sources.keys()], { ...options, strict: true }, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) throw new Error(ts.formatDiagnostics(diagnostics, host));
  const edges = new Map();
  for (const file of program.getSourceFiles()) {
    const id = file.fileName;
    if (!id.startsWith(root)) continue;
    assert.ok(sources.has(id) || /^(uiComponents\/[^/]+\/|shared\/|utils\/|services\/)/.test(id.slice(root.length)), id);
    const deps = [];
    program.forEachResolvedModule(resolution => {
      const resolved = resolution.resolvedModule?.resolvedFileName;
      if (resolved?.startsWith(root)) deps.push(resolved);
    }, file);
    edges.set(id, deps);
  }
  checkEdges(edges);
  console.log("PASS strict TSX + type imports", sources.size);
}

export async function bundle(copies) {
  const sources = new Map();
  const routes = [];
  for (const [name, code] of copies) {
    const file = root + "isolated-" + name + ".tsx";
    sources.set(file, code);
    routes.push(JSON.stringify(name) + ": () => import('./isolated-" + name + ".tsx')");
  }
  for (const file of ["History", "Button", "Library", "Picker", "Confirm", "Video", "Clip", "Steps", "Slides"]) {
    routes.push(file + ": () => import('../tests/standalone/" + file + ".tsx')");
  }
  const entry = root + "isolated-entry.tsx";
  // 仅浏览历史的站点集成示例需要路由。其余示例没有宿主 Provider、全局样式或调试页。
  sources.set(entry, [
    'import {createRoot} from "react-dom/client";',
    'const routes = {' + routes.join(",") + '};',
    'const name = new URLSearchParams(location.search).get("case") as keyof typeof routes;',
    'const root = createRoot(document.getElementById("root")!);',
    'if(name==="history" || name==="noHistory") {',
    '  const {MemoryRouter, Routes, Route, Link} = await import("react-router");',
    '  const {default: Page, SiteLayout} = await routes[name]();',
    '  root.render(<MemoryRouter initialEntries={[name==="history"?"/article":"/history"]}>',
    '    <Routes><Route element={<SiteLayout/>}><Route path="/article" element={<Link to="/history">查看足迹</Link>} />',
    '    <Route path="/history" element={<Page/>}/></Route></Routes></MemoryRouter>);',
    '} else { const {default: Page} = await routes[name](); root.render(<Page/>); }',
  ].join("\n"));
  types(sources);
  const edges = new Map();
  const bundle = await build({
    configFile: false, publicDir: false, logLevel: "error",
    plugins: [{
      name: "isolated-ui", enforce: "pre",
      resolveId(id, importer) {
        if (sources.has(id)) return id;
        if (importer === entry && id.startsWith("./isolated-")) return root + id.slice(2);
      },
      load(id) { return sources.get(id); },
      generateBundle() {
        for (const id of this.getModuleIds()) {
          if (!id.startsWith(root)) continue;
          const info = this.getModuleInfo(id);
          assert.ok(sources.has(id) || /^(uiComponents\/[^/]+\/|shared\/|utils\/|services\/)/.test(id.slice(root.length)), id);
          edges.set(id, [...info.importedIds, ...info.dynamicallyImportedIds].filter(dep => dep.startsWith(root)));
        }
        checkEdges(edges);
      },
    }],
    build: { target: "esnext", write: false, minify: false, rolldownOptions: { input: entry } },
  });
  const assets = new Map();
  let main;
  for (const file of bundle.output) {
    const url = "/" + file.fileName;
    if (file.type === "chunk" && file.isEntry) main = url;
    assets.set(url, file.type === "chunk" ? file.code : file.source);
  }
  assert.ok(main);
  assets.set("/", '<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>独立访问</title><body><div id="root"></div><script type="module" src="' + main + '"></script></body></html>');
  console.log("PASS production build + runtime imports", modules.length, "components");
  return assets;
}
