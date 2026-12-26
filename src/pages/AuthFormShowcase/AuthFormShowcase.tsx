import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef, useState } from "react";
import { Button } from "antd";
import { AuthForm, createAuthConfig, createDemoAuthAdapter } from "../../uiComponents/AuthForm";
import type { AuthAction, AuthConfig, AuthFormHandle, AuthPreset } from "../../uiComponents/AuthForm";
import { presetNames } from "../../uiComponents/AuthForm/config";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { copyText } from "../../utils";
import { AuthSettings, tabs } from "./AuthSettings";

const presets = Object.keys(presetNames) as AuthPreset[];
const tabNames = Object.keys(tabs) as (keyof typeof tabs)[];
function example(config: AuthConfig, demo: boolean) {
  return [
    'import { useState } from "react";',
    'import { AuthForm, createDemoAuthAdapter, type AuthConfig } from "./uiComponents/AuthForm";',
    "",
    "const config: AuthConfig = " + JSON.stringify(config, null, 2) + ";",
    "",
    "export default function Example() {",
    "  const [adapter] = useState(createDemoAuthAdapter);",
    "  return <AuthForm config={config} adapter={adapter}" + (demo ? " demoTools" : "") + " />;",
    "}",
  ].join("\n");
}
export default function AuthFormShowcase() {
  const [preset, setPreset] = usePresetState<AuthPreset>("preset", "landscape");
  const [configs, setConfigs] = usePresetState("configs", () => ({
    landscape: createAuthConfig("landscape"),
    mobile: createAuthConfig("mobile"),
    paper: createAuthConfig("paper"),
  }));
  const [tab, setTab] = useState<keyof typeof tabs>("policies"),
    [action, setAction] = usePresetState<AuthAction>("action", "login");
  const [adapter] = useState(createDemoAuthAdapter),
    [demo, setDemo] = usePresetState("demo", true),
    [picker, setPicker] = useState(false);
  const [epoch, setEpoch] = useState(0),
    [codeOpen, setCodeOpen] = useState(false),
    [notice, setNotice] = useState("");
  const form = useRef<AuthFormHandle>(null),
    inspector = useRef<HTMLElement>(null),
    code = useRef<HTMLTextAreaElement>(null);
  const config = configs[preset],
    index = presets.indexOf(preset);
  function change(patch: Partial<AuthConfig>) {
    setConfigs((all) => ({ ...all, [preset]: { ...all[preset], ...patch } }));
  }
  function choosePreset(next: AuthPreset) {
    setPreset(next);
    setPicker(false);
    setNotice("");
  }
  function reset() {
    setConfigs((all) => ({ ...all, [preset]: createAuthConfig(preset) }));
    setEpoch((i) => i + 1);
    setPicker(false);
    setNotice("已恢复本款表单的默认配置。");
  }
  function openBrand() {
    setTab("content");
    setPicker(true);
    requestAnimationFrame(() => inspector.current?.scrollIntoView({ block: "nearest" }));
  }
  async function copy() {
    if (await copyText(example(config, demo))) {
      setNotice("已复制当前组件代码。");
      return;
    }
    setCodeOpen(true);
    setNotice("请手动复制已选中的组件代码。");
    requestAnimationFrame(() => {
      code.current?.focus();
      code.current?.select();
    });
  }
  return (
    <main className="mx-auto max-w-6xl space-y-4 text-app-text">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold"><WorkbenchText>登录与注册</WorkbenchText></h1>
        <PresetButton code={() => example(config, demo)} summary={preset}
          params={{ preset, configs, action, demo }}>
          <Button type="primary" icon={<CommonIcon name="copy" size={16} />} onClick={copy}>
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>
      </header>
      <div className="grid items-start rounded-xl border border-app-border bg-app-surface lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,.85fr)]">
        <section aria-label="表单预览" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-border px-4 py-3">
            <h2 className="font-semibold"><WorkbenchText>表单预览</WorkbenchText></h2>
            <select
              aria-label="表单风格"
              className="rounded-md border border-app-border bg-app-surface px-2 py-1 text-sm"
              value={preset}
              onChange={(e) => choosePreset(e.target.value as AuthPreset)}
            >
              {presets.map((k) => (
                <option key={k} value={k}>
                  {presetNames[k]}
                </option>
              ))}
            </select>
          </div>
          <div
            className="grid min-h-[490px] min-w-0 content-center justify-items-center gap-5 rounded-bl-xl bg-app-page px-3 py-6 sm:px-6"
            style={{
              backgroundImage:
                "radial-gradient(color-mix(in srgb,currentColor 13%,transparent) 1px,transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <AuthForm
              key={preset + epoch}
              ref={form}
              config={config}
              adapter={adapter}
              demoTools={demo}
              onViewChange={(initialMode, initialChannel) => change({ initialMode, initialChannel })}
              onTextChange={demo ? (k, value) => change({ text: { ...config.text, [k]: value } }) : undefined}
              onBrandClick={demo ? openBrand : undefined}
            />
            <nav
              aria-label="切换表单风格"
              className="flex items-center gap-3 rounded-full border border-app-border bg-app-surface px-3 py-1 text-xs"
            >
              <button
                type="button"
                aria-label="上一款"
                className="cursor-pointer p-1"
                onClick={() => choosePreset(presets[(index + presets.length - 1) % presets.length])}
              >
                ‹
              </button>
              <span>
                {index + 1} / {presets.length}　{presetNames[preset]}
              </span>
              <button
                type="button"
                aria-label="下一款"
                className="cursor-pointer p-1"
                onClick={() => choosePreset(presets[(index + 1) % presets.length])}
              >
                ›
              </button>
            </nav>
          </div>
        </section>
        <aside
          aria-label="组件参数"
          ref={inspector}
          className="grid min-w-0 gap-3 border-t border-app-border p-4 lg:border-t-0 lg:border-l"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold"><WorkbenchText>组件参数</WorkbenchText></h2>
            <Button size="small" onClick={reset}>
              <WorkbenchText>恢复默认</WorkbenchText>
            </Button>
          </div>
          <nav aria-label="参数分组" className="grid grid-cols-4 gap-1 rounded-lg bg-app-page p-1">
            {tabNames.map((k) => (
              <button
                type="button"
                aria-pressed={tab === k}
                key={k}
                className="cursor-pointer rounded-md p-1.5 text-sm aria-pressed:bg-app-surface aria-pressed:font-semibold aria-pressed:text-app-primary"
                onClick={() => {
                  setTab(k);
                  setPicker(false);
                }}
              >
                {tabs[k]}
              </button>
            ))}
          </nav>
          <div className="grid gap-3 text-sm accent-app-primary [&_summary]:cursor-pointer">
            <AuthSettings
              config={config}
              change={change}
              action={action}
              setAction={setAction}
              demo={demo}
              setDemo={setDemo}
              tab={tab}
              picker={picker}
              setPicker={setPicker}
              locate={() => form.current?.focusAction(action)}
              validate={() =>
                void form.current
                  ?.validate()
                  .then((ok) => setNotice(ok ? "当前字段已通过校验。" : "请查看表单中的校验提示。"))
              }
            />
          </div>
        </aside>
      </div>
      {notice && (
        <p role="status" className="text-sm text-app-secondary">
          {notice}
        </p>
      )}
      <details
        open={codeOpen}
        onToggle={(e) => setCodeOpen(e.currentTarget.open)}
        className="rounded-lg border border-app-border bg-app-surface p-3"
      >
        <summary className="cursor-pointer text-sm">查看当前组件代码</summary>
        {codeOpen && (
          <textarea
            ref={code}
            aria-label="当前组件代码"
            className="mt-3 h-64 w-full rounded border border-app-border bg-app-page p-2 font-mono text-xs"
            value={example(config, demo)}
            readOnly
          />
        )}
      </details>
    </main>
  );
}
