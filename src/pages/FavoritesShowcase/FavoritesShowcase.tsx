import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useMemo, useState } from "react";
import { Button, Input, Segmented, Slider, Switch } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { copyText } from "../../utils/copyText/copyText";
import { FavoriteExample, type ExampleOptions } from "./Example";
import exampleCode from "./Example.tsx?raw";
import Legacy from "./Legacy";
import { defaults, sampleFor, scenes, type Scene } from "./samples";

const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-3 sm:p-5";
const controls = [
  ["quick","点击主按钮快速收藏"], ["showCount","显示收藏人数"], ["batch","启用批量管理"],
  ["allowNotes","私密备注"], ["showCovers","收藏夹封面"], ["allowPublic","允许设置公开收藏夹"], ["compact","紧凑间距"],
] as const;
const sizes = { 电脑: "100%", 平板: 610, 手机: 375 };
const sceneOptions = (Object.keys(scenes) as Scene[]).map(value => ({ value, label: scenes[value] }));
const template = exampleCode.replaceAll('"../../uiComponents/', '"./uiComponents/').replaceAll('"../../shared/', '"./shared/');
type View = "library" | "detail";

function Radius({ value, change }: { value: number; change: (v: number) => void }) {
  const [local, setLocal] = useState<number>();
  return <div>圆角 · {local ?? value} px
    <Slider aria-label="面板圆角" min={6} max={26} value={local ?? value} onChange={setLocal}
      onChangeComplete={v => { change(v); setLocal(undefined); }} />
  </div>;
}

export default function FavoritesShowcase() {
  const [legacy, setLegacy] = usePresetState("legacy", false);
  const [view, setView] = usePresetState<View>("view", "library");
  const [size, setSize] = useState<keyof typeof sizes>("电脑");
  const [scene, setScene] = usePresetState<Scene>("scene", "normal");
  const [options, setOptions] = usePresetState<ExampleOptions>("options", defaults);
  const [revision, reload] = useState(0);
  const [result, setResult] = useState("");
  const sample = useMemo(() => sampleFor(scene), [scene]);
  const initialFolder = scene === "emptyFolder" ? "new" : undefined;
  const fault = scene === "offline" || scene === "network" || scene === "timeout" || scene === "server" ||
    scene === "save" || scene === "lost" ? scene : undefined;
  function simulate(next: Scene) {
    setScene(next);
    if (["empty","emptyFolder","defaultOnly","first","unavailable"].includes(next)) setView("library");
    reload(n => n + 1);
  }
  const sampleCode = useMemo(() => JSON.stringify(sample, null, 2), [sample]);
  const snippet = useMemo(() => [
    template.trim(), "",
    "const options: ExampleOptions = " + JSON.stringify(options, null, 2) + ";",
    "const sample: ExampleProps[\"sample\"] = " + sampleCode + ";",
    "export default function Example() {",
    '  return <FavoriteExample sample={sample} options={options} view="' + view + '"' +
      (initialFolder ? ' initialFolder="new"' : "") + " />;",
    "}",
  ].join("\n"), [sampleCode, options, view, initialFolder]);
  const legacySwitch = <Button onClick={() => setLegacy(!legacy)}>{legacy ? "返回新版收藏夹" : "基础列表"}</Button>;
  if (legacy) return <><div className="mb-3">{legacySwitch}</div><Legacy /></>;

  return <main data-studio="Favorites" className="mx-auto grid max-w-[1400px] min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
    <section className={panel}>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold"><WorkbenchText>收藏与收藏夹</WorkbenchText></h1>
        <div className="flex flex-wrap gap-2">{legacySwitch}<Button onClick={() => reload(n => n + 1)}>重新加载示例</Button></div>
      </header>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented<View> value={view} onChange={setView} options={[
          { value: "detail", label: "作品详情 · 收藏到" }, { value: "library", label: "我的收藏" },
        ]}/>
        <Segmented<keyof typeof sizes> value={size} onChange={setSize} options={["电脑","平板","手机"]}/>
      </div>
      <div data-preview className="mx-auto max-w-full" style={{ width: sizes[size] }}>
        <FavoriteExample key={revision} options={options} view={view} onNavigate={setView} initialFolder={initialFolder}
          sample={sample} guest={scene === "guest"} fault={fault} latency={scene === "loading" ? 3500 : 90} />
      </div>
      <p className="mt-4 text-sm text-app-secondary">选择作品查看详情，点右下角的「…」可直接整理收藏。切换模拟场景会重置本地示例。</p>
    </section>
    <aside className={panel + " grid content-start gap-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold"><WorkbenchText>预览与参数</WorkbenchText></h2>
        <PresetButton code={snippet} group="library" title={view === "library" ? "我的收藏" : "作品详情"}
          params={{
            legacy, view, scene: fault || scene === "loading" || scene === "guest" ? "normal" : scene,
            options,
          }}>
          <Button type="primary" onClick={async () => setResult((await copyText(snippet)) ? "已复制" : "复制失败，请手动复制下方代码")}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton>
      </div>
      {result && <span role="status">{result}</span>}
      <label className="flex justify-between gap-2">模拟空数据
        <Switch checked={scene === "empty"} aria-label="模拟空数据" onChange={on => simulate(on ? "empty" : "normal")}/></label>
      <div className="grid gap-1">业务状态
        <DropdownSelect<Scene> aria-label="业务状态" value={scene} options={sceneOptions} animation="none"
          onChange={value => { if (value) simulate(value); }} />
        {fault && <small className="text-app-secondary">故障仅触发一次，可重试或核对结果。重新加载示例后可再次触发。</small>}
      </div>
      <label className="grid gap-1">空数据提示<Input.TextArea rows={2} value={options.emptyText}
        onChange={e => setOptions({ ...options, emptyText: e.target.value })}/></label>
      <div className="flex flex-wrap items-center justify-between gap-2">外观
        <Segmented<NonNullable<ExampleOptions["theme"]>> value={options.theme ?? "auto"}
          onChange={theme => setOptions({ ...options, theme })}
          options={[{ value:"auto",label:"跟随" },{ value:"light",label:"浅色" },{ value:"dark",label:"深色" }]}/>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">收藏图标
        <Segmented<ExampleOptions["icon"]> value={options.icon} onChange={icon => setOptions({ ...options, icon })}
          options={[{ value:"star",label:"星标" },{ value:"heart",label:"爱心" },{ value:"bookmark",label:"书签" }]}/>
      </div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="fav-accent">主题色</label><IconColorPicker id="fav-accent" value={options.accent ?? "#2367e9"}
          onCommit={accent => setOptions({ ...options, accent })}/>
      </div>
      <Radius value={options.radius ?? 16} change={radius => setOptions({ ...options, radius })} />
      {controls.map(([key,label]) => <label key={key} className="flex justify-between gap-2">{label}
        <Switch checked={options[key]} aria-label={label} onChange={v => setOptions({ ...options, [key]: v })}/></label>)}
    </aside>
    <details className={panel + " xl:col-span-2"}>
      <summary className="cursor-pointer font-semibold">查看组件代码</summary>
      <p className="my-3 text-sm text-app-secondary">示例包含封面、初始作品和外观配置。模拟故障、登录演示及本次输入的私密备注不会复制。</p>
      <pre className="max-h-96 overflow-auto rounded-xl bg-app-page p-3 text-xs"><code>{snippet}</code></pre>
    </details>
  </main>;
}
