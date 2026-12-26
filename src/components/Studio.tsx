import { useWorkbenchText } from "./WorkbenchLanguage/text";
import { PresetButton } from "./WorkbenchPresets/PresetButton";
import { usePresetState } from "./WorkbenchPresets/PresetScope";
import { useCallback, useState, type ReactNode } from "react";
import { Button, Switch, Input, Select, InputNumber } from "antd";
import { copyText } from "../utils/copyText/copyText";
import type { RecordsProps } from "../shared/records/Panel";

const guides = import.meta.glob<string>("../uiComponents/*/README.md", { query: "?raw", import: "default" });

interface StudioProps<T, C> {
  name: string;
  title: string;
  emptyText: string;
  items: T[];
  defaults: C;
  controls: { key: keyof C & string; label: string; choices?: string[] }[];
  render: (options: RecordsProps<T> & C) => ReactNode;
}
export function Studio<T, const C extends Record<string, string | number | boolean>>({
  name,
  title,
  emptyText,
  items,
  defaults,
  controls,
  render,
}: StudioProps<T, C>) {
  const t = useWorkbenchText();
  const [guide, setGuide] = useState("");
  const [sample, setSample] = usePresetState("sample", items);
  const [options, setOptions] = usePresetState<C>("options", defaults);
  const [empty, setEmpty] = usePresetState("empty", false);
  const [message, setMessage] = usePresetState("message", emptyText);
  const [accent, setAccent] = usePresetState("accent", "#087775");
  const [compact, setCompact] = usePresetState("compact", false);
  const [result, setResult] = useState("");
  const [revision, setRevision] = useState(0);
  const load = useCallback(async () => (empty ? [] : sample), [empty, sample]);
  const config = { ...options, emptyText: message, accent, compact };
  const snippet =
    "import { " +
    name +
    ' } from "./uiComponents/' +
    name +
    '"\n\nexport default function Example(){\n  return <' +
    name +
    " {..." +
    JSON.stringify({ ...config, items: empty ? [] : sample }, null, 2) +
    "} />\n}";
  const inputClass = "grid min-w-0 gap-1.5 text-sm";
  return (
    <main
      data-studio={name}
      className="mx-auto grid max-w-[1400px] min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_310px]"
    >
      <section className="min-w-0 rounded-2xl border border-app-border bg-app-surface p-3 sm:p-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">{t(title)}</h1>
          <Button onClick={() => setRevision((n) => n + 1)}>{t("重新加载示例")}</Button>
        </header>
        <div data-preview key={String(empty) + revision}>
          {render({ ...config, load })}
        </div>
      </section>
      <aside className="grid min-w-0 content-start gap-4 rounded-2xl border border-app-border bg-app-surface p-4">
        <h2 className="font-semibold">{t("预览与参数")}</h2>
        <label className="flex items-center justify-between gap-2">
          {t("模拟空数据")}
          <Switch aria-label={t("模拟空数据")} checked={empty} onChange={setEmpty} />
        </label>
        <label className={inputClass}>
          {t("空数据提示")}
          <Input value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        {controls.map(({ key, label, choices }) => {
          const value = options[key];
          function change(next: string | number | boolean) {
            setOptions((current) => ({ ...current, [key]: next }));
          }
          return (
            <label key={key} className={inputClass}>
              {t(label)}
              {choices ? (
                <Select
                  aria-label={t(label)}
                  value={String(value)}
                  options={choices.map((value) => ({ value, label: t(value) }))}
                  onChange={change}
                />
              ) : typeof value === "boolean" ? (
                <Switch aria-label={t(label)} className="justify-self-start" checked={value} onChange={change} />
              ) : typeof value === "number" ? (
                <InputNumber<number>
                  min={1}
                  max={1000}
                  precision={0}
                  value={value}
                  onChange={(v) => {
                    if (v) change(v);
                  }}
                />
              ) : (
                <Input value={String(value)} onChange={(e) => change(e.target.value)} />
              )}
            </label>
          );
        })}
        <label className="flex items-center justify-between">
          {t("紧凑布局")}
          <Switch checked={compact} onChange={setCompact} />
        </label>
        <label className="flex items-center justify-between">
          {t("强调色")}
          <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
        </label>
        <details>
          <summary className="cursor-pointer">{t("编辑示例数据")}</summary>
          {sample.map((row, index) => (
            <fieldset key={index} className="my-2 grid min-w-0 gap-2 rounded-lg border border-app-border p-2">
              <legend>第 {index + 1} 项</legend>
              {Object.entries(row ?? {}).map(([k, v]) => {
                if (k === "id" || typeof v === "object") return null;
                const update = (next: unknown) => {
                  setSample((list) => list.map((item, i) => (i === index ? { ...item, [k]: next } : item)));
                  setRevision((n) => n + 1);
                };
                return (
                  <label key={k} className={inputClass}>
                    {k}
                    {typeof v === "boolean" ? (
                      <Switch checked={v} onChange={update} />
                    ) : typeof v === "number" ? (
                      <InputNumber
                        value={v}
                        onChange={(n) => {
                          if (n !== null) update(n);
                        }}
                      />
                    ) : (
                      <Input value={String(v)} onChange={(e) => update(e.target.value)} />
                    )}
                  </label>
                );
              })}
            </fieldset>
          ))}
        </details>
        <PresetButton code={snippet} group={name} title={name === "Favorites" ? "基础列表" : undefined}
          params={{ sample, options, empty, message, accent, compact, legacy: true }}>
          <Button
            type="primary"
            onClick={async () =>
              setResult((await copyText(snippet)) ? "已复制" : "复制失败，请展开代码手动复制")
            }
          >
            {t("复制组件")}
          </Button>
        </PresetButton>
        {result && <span role="status">{t(result)}</span>}
        <details
          onToggle={async (event) => {
            if (!event.currentTarget.open || guide) return;
            const loadGuide = guides["../uiComponents/" + name + "/README.md"];
            try {
              setGuide(loadGuide ? await loadGuide() : "请查看组件目录下的 README.md");
            } catch {
              setGuide("说明加载失败，请刷新页面重试");
            }
          }}
        >
          <summary className="cursor-pointer font-medium">{t("组件开发指南")}</summary>
          <p className="my-2 text-sm">
            复制内容使用当前初始数据。接入业务时可用 load(signal) 替换 items，调试面板无需迁移。
          </p>
          <div className="max-h-96 overflow-auto whitespace-pre-wrap break-all text-sm">{guide}</div>
        </details>
      </aside>
      <details className="min-w-0 rounded-xl border border-app-border bg-app-surface p-4 xl:col-span-2">
        <summary className="cursor-pointer">{t("直接用在你的项目里 · TSX")}</summary>
        <pre className="mt-3 max-h-96 overflow-auto text-sm">{snippet}</pre>
      </details>
    </main>
  );
}
