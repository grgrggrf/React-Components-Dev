import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useMemo, useState } from "react";
import { Button, Input, Segmented, Select, Slider, Switch } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import {
  ContentTagSystem,
  createContentTagMock,
  type ContentTagData,
  type ContentTagMode,
} from "../../uiComponents/ContentTagSystem";
import { copyText } from "../../utils/copyText/copyText";
import { copyCode, defaults, roles, scenes } from "./config";

const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-4 sm:p-5";
const sizes = { 电脑: "100%", 平板: 560, 手机: 376 };
const ranges = [
  ["radius", "标签圆角", 0, 24, "px"],
  ["gap", "标签间距", 4, 16, "px"],
  ["fontSize", "标签字号", 12, 18, "px"],
  ["maxTags", "每部作品标签上限", 1, 32, "个"],
  ["readRetries", "读取重试次数", 0, 3, "次"],
] as const;

function Range({
  label,
  min,
  max,
  unit,
  value,
  commit,
}: {
  label: string;
  min: number;
  max: number;
  unit: string;
  value: number;
  commit: (v: number) => void;
}) {
  const [local, setLocal] = useState<number>();
  return (
    <div>
      <div className="flex justify-between gap-2">
        {label}
        <span className="text-app-secondary">
          {local ?? value} {unit}
        </span>
      </div>
      <Slider
        ariaLabelForHandle={label}
        min={min}
        max={max}
        value={local ?? value}
        onChange={setLocal}
        onChangeComplete={(v) => {
          setLocal(undefined);
          commit(v);
        }}
      />
    </div>
  );
}
export default function ContentTagSystemShowcase() {
  const [mode, setMode] = usePresetState<ContentTagMode>("mode", "discover");
  const [settings, setSettings] = usePresetState("settings", defaults);
  const [role, setRole] = usePresetState<ContentTagData["role"]>("role", "admin");
  const [empty, setEmpty] = usePresetState("empty", false);
  const [device, setDevice] = useState<keyof typeof sizes>("电脑");
  const [version, reload] = useState(0);
  const [last, setLast] = useState<{ code: string; ok: boolean }>();
  const source = useMemo(() => createContentTagMock({ role, empty }), [role, empty]);
  const display = { ...settings, mode };
  const code = copyCode(display, role, empty);
  const mobile = mode === "mobile";
  const patch = (value: Partial<typeof defaults>) => setSettings((old) => ({ ...old, ...value }));
  return (
    <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 p-3 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-app-heading"><WorkbenchText>内容标签系统</WorkbenchText></h1>
          <p className="mt-1 text-sm text-app-secondary">
            为视频、小说和漫画添加标签，按题材、作品、人物与物品筛选。
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {last?.code === code && <span role="status">{last.ok ? "已复制" : "请在下方手动复制"}</span>}
          <PresetButton code={code} summary={mode}
            params={{ mode, settings, role, empty }}>
            <Button type="primary" onClick={async () => setLast({ code, ok: await copyText(code) })}>
              <WorkbenchText>复制组件</WorkbenchText>
            </Button>
          </PresetButton>
        </div>
      </header>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" role="group" aria-label="标签场景">
        {scenes.map(([id, title, hint, icon]) => (
          <button
            type="button"
            aria-pressed={mode === id}
            key={id}
            onClick={() => setMode(id)}
            className={
              "flex cursor-pointer items-center gap-3 rounded-xl border bg-app-surface p-3 text-left " +
              (mode === id
                ? "border-app-primary text-app-primary shadow-sm"
                : "border-app-border hover:border-app-primary")
            }
          >
            <CommonIcon name={icon} size={23} color="currentColor" />
            <span className="grid text-sm font-semibold">
              {title}
              <span className="text-xs font-normal text-app-secondary">{hint}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <section className={panel}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold"><WorkbenchText>实时预览</WorkbenchText></h2>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented<keyof typeof sizes>
                aria-label="预览宽度"
                options={["电脑", "平板", "手机"]}
                value={mobile ? "手机" : device}
                disabled={mobile}
                onChange={setDevice}
              />
              <Button onClick={() => reload((n) => n + 1)}>重新加载</Button>
            </div>
          </div>
          <div className="rounded-xl bg-app-page px-1 py-4 sm:px-4">
            <div className="mx-auto" style={{ maxWidth: sizes[mobile ? "手机" : device] }}>
              <ContentTagSystem key={version} {...display} source={source} />
            </div>
          </div>
          <p className="mt-4 text-xs leading-6 text-app-secondary">
            试试「贝爷」和「水果」，搜索 hzw 或航海王可找到海贼王。不同分组同时生效。
            切换场景保留已保存的示例数据，重置本地草稿。切换身份或空数据将重建数据源。
          </p>
          <details className="mt-4 text-sm" open={last?.code === code && !last.ok ? true : undefined}>
            <summary className="cursor-pointer"><WorkbenchText>直接用在你的项目里</WorkbenchText></summary>
            <pre className="mt-3 overflow-auto rounded-xl bg-app-page p-3 text-xs">{code}</pre>
          </details>
        </section>
        <aside className={panel + " grid grid-cols-1 gap-4 text-sm"}>
          <h2 className="text-base font-semibold"><WorkbenchText>参数设置</WorkbenchText></h2>
          <Segmented<typeof settings.theme>
            block
            aria-label="主题"
            options={[
              { value: "auto", label: "跟随" },
              { value: "light", label: "日间" },
              { value: "dark", label: "夜间" },
            ]}
            value={settings.theme}
            onChange={(theme) => patch({ theme })}
          />
          <div className="flex items-center justify-between">
            <label htmlFor="tags-accent">主题色</label>
            <div className="flex items-center gap-2 text-app-secondary">
              {settings.accent}
              <IconColorPicker id="tags-accent" value={settings.accent} onCommit={(accent) => patch({ accent })} />
            </div>
          </div>
          {ranges.map(([key, label, min, max, unit]) => (
            <Range
              key={key}
              label={label}
              value={settings[key]}
              min={min}
              max={max}
              unit={unit}
              commit={(v) => patch({ [key]: v })}
            />
          ))}
          <Segmented<typeof settings.rule>
            block
            aria-label="默认同组规则"
            options={[
              { value: "any", label: "同组任一" },
              { value: "all", label: "同组全部" },
            ]}
            value={settings.rule}
            onChange={(rule) => patch({ rule })}
          />
          {(
            [
              ["showCounts", "显示各标签作品数"],
              ["allowCreate", "允许申请新标签"],
              ["readOnly", "只读模式"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex justify-between gap-2">
              {label}
              <Switch aria-label={label} checked={settings[key]} onChange={(v) => patch({ [key]: v })} />
            </div>
          ))}
          <h3 className="border-t border-app-border pt-4 font-semibold">身份与数据</h3>
          <Select aria-label="模拟身份" options={roles} value={role} onChange={setRole} />
          <div className="flex justify-between gap-2">
            模拟空数据
            <Switch aria-label="模拟空数据" checked={empty} onChange={setEmpty} />
          </div>
          <label className="grid gap-2">
            作品空数据提示
            <Input
              value={settings.emptyText}
              maxLength={80}
              onChange={(e) => patch({ emptyText: e.target.value })}
            />
          </label>
          <p className="text-xs leading-5 text-app-secondary">
            在网络模拟面板选择「读取标签」后重新加载，或选择「保存作品标签」模拟丢失回执，再核对结果。
          </p>
        </aside>
      </div>
    </main>
  );
}
