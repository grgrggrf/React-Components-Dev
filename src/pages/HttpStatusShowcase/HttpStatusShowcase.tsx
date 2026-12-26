import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Button, Segmented, message } from "antd";
import { CommonIcon, httpStatusCodes, httpStatusPresets } from "../../uiComponents";
import type { HttpStatusCode, HttpStatusPageProps } from "../../uiComponents";
import { libraryIconImport } from "../../components/IconPicker/libraryArtwork";
import { copyText } from "../../utils/copyText/copyText";
import { configuredArtwork, selectedPreset } from "./configuration";
import type { PageSettings } from "./configuration";
import { StatusExample } from "./StatusExample";
import exampleSource from "./StatusExample.tsx?raw";
import { StatusSettings } from "./StatusSettings";

const groups = [
  { label: "4xx　访问与请求", codes: httpStatusCodes.filter(n => n < 500) },
  { label: "5xx　服务异常", codes: httpStatusCodes.filter(n => n >= 500) },
];
const modeOptions = [{ value: "page" as const, label: "整页" }, { value: "inline" as const, label: "局部区域" }];

export default function HttpStatusShowcase() {
  const [code, setCode] = usePresetState<HttpStatusCode>("code", 404);
  const [mode, setMode] = usePresetState<"page" | "inline">("mode", "page");
  const [pages, setPages] = usePresetState<Partial<Record<HttpStatusCode, PageSettings>>>("pages", {});
  const [showCode, setShowCode] = useState(false);
  const [recent, setRecent] = useState(false);
  const [messageApi, messages] = message.useMessage();
  const fileVersions = useRef(new Map<HttpStatusCode, number>());
  const settings = pages[code] ?? {};
  const preset = httpStatusPresets[code];
  const artwork = configuredArtwork(code, settings);
  const config: Omit<HttpStatusPageProps, "onAction" | "icon"> = { code, mode, illustration: selectedPreset(settings.source),
    title: settings.title, description: settings.description, primaryLabel: settings.primaryLabel, secondaryLabel: settings.secondaryLabel,
    appearance: settings.appearance, retryAfter: code === 429 ? settings.retryAfter : undefined };

  function change(patch: Partial<PageSettings>) {
    setPages(previous => ({ ...previous, [code]: { ...previous[code], ...patch } }));
  }
  function reset() {
    fileVersions.current.set(code, (fileVersions.current.get(code) ?? 0) + 1);
    setPages(previous => {
      const next = { ...previous };
      delete next[code];
      return next;
    });
    messageApi.success("已恢复 HTTP " + code + " 的默认配置");
  }
  async function upload(file: File) {
    const version = (fileVersions.current.get(code) ?? 0) + 1;
    fileVersions.current.set(code, version);
    try {
      if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
        messageApi.warning("请选择 PNG、JPEG、WebP 或 SVG 图片"); return;
      }
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = url;
      await image.decode();
      if (fileVersions.current.get(code) === version) change({ picture: { name: file.name, url } });
    } catch {
      if (fileVersions.current.get(code) === version) messageApi.error("HTTP " + code + " 的图片无法读取，请重新选择");
    }
  }
  function snippet() {
    const source = exampleSource.replaceAll("../../uiComponents/", "./uiComponents/").trimEnd();
    const iconProp = artwork.jsx === undefined ? "" : " icon={" + artwork.jsx() + "}";
    return [
      ...(artwork.component ? [libraryIconImport(artwork.component)] : []),
      source,
      "",
      "const config = " + JSON.stringify(config, null, 2) + ' satisfies Omit<HttpStatusPageProps, "onAction" | "icon">;',
      "",
      "export default function Example() {",
      "  return <StatusExample {...config}" + iconProp + " />;",
      "}",
    ].join("\n");
  }
  async function copy() {
    if (await copyText(snippet())) messageApi.success("已复制 HTTP " + code + " 的组件用法");
    else { setShowCode(true); messageApi.warning("请手动复制下方代码"); }
  }

  return <main className="mx-auto max-w-6xl space-y-4 text-app-text">
    {messages}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold"><WorkbenchText>状态码页面</WorkbenchText></h1>
      <Segmented<typeof mode> aria-label="展示范围" options={modeOptions} value={mode} onChange={setMode} />
    </div>
    <div className="grid overflow-hidden rounded-xl border border-app-border bg-app-surface md:grid-cols-[11rem_minmax(0,1fr)]">
      <nav aria-label="状态码预设" className="space-y-3 border-b border-app-border bg-app-page p-3 md:space-y-6 md:border-r md:border-b-0 md:py-5">
        {groups.map(group => <div key={group.label}><h2 className="mb-2 px-2 text-xs font-medium text-app-secondary">{group.label}</h2>
          <div className="flex flex-wrap gap-1 md:grid">{group.codes.map(n =>
            <button type="button" aria-pressed={n === code} key={n} onClick={() => setCode(n)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-app-surface aria-pressed:bg-app-selected aria-pressed:text-app-primary">
              <b className="font-mono">{n}</b><span>{httpStatusPresets[n].label}</span>
            </button>)}</div>
        </div>)}
      </nav>
      <div className="min-w-0">
        <header className="flex items-center gap-2 border-b border-app-border px-4 py-3 text-xs text-app-secondary">
          <CommonIcon name="layers" size={16} /><span>我的工作台</span><span aria-hidden="true">/</span><span>{preset.context}</span>
        </header>
        <div className={mode === "inline" ? "grid gap-3 p-4 sm:p-6" : ""}>
          {mode === "inline" && <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">工作区概览</h2>
              <Button size="small" aria-expanded={recent} onClick={() => setRecent(!recent)}>最近文档</Button></div>
            {recent && <p className="text-sm text-app-secondary">团队设计规范 · 组件开发指南</p>}
            <h3 className="text-sm font-medium">{preset.context}</h3>
          </div>}
          <div className={mode === "inline" ? "rounded-lg border border-app-border" : ""} style={{ "--http-page-min-height": "320px" } as CSSProperties}>
            <StatusExample key={code} {...config} icon={artwork.node} />
          </div>
        </div>
        <StatusSettings code={code} settings={settings} change={change} reset={reset} upload={upload} />
      </div>
    </div>
    <section className="rounded-xl border border-app-border bg-app-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">当前配置的 React 用法</h2>
        <PresetButton code={snippet} summary={String(code)}
          params={{ code, mode, pages }}>
          <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton></div>
      <details open={showCode} onToggle={event => setShowCode(event.currentTarget.open)}>
        <summary className="mt-2 cursor-pointer text-sm">查看组件代码</summary>
        {showCode && <pre className="mt-3 max-h-96 overflow-auto rounded bg-app-page p-3 text-xs"><code>{snippet()}</code></pre>}
      </details>
    </section>
  </main>;
}
