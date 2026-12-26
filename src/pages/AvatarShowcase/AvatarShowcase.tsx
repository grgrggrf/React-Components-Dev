import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useId, useState } from "react";
import { Button, InputNumber, Segmented, Switch, message } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { copyText } from "../../utils/copyText/copyText";
import {
  avatarPresets,
  type AvatarRule,
} from "../../uiComponents/MemberAvatar";
import { AvatarExample, type AvatarSettings } from "./AvatarExample";
import exampleSource from "./AvatarExample.tsx?raw";
import styles from "./studio.module.css";

const defaults: Required<AvatarSettings> = {
  name: "林栀",
  source: "image",
  shape: "square",
  size: 60,
  status: "online",
  showStatus: true,
  editable: true,
  background: "#e8daca",
  color: "#53402e",
  hintLayout: "outside",
  hintText: "",
  hintFontSize: 12,
  hintTransparency: 50,
  poolLimit: avatarPresets.length,
  allowCamera: true,
  allowCrop: true,
  maxUploadMB: 5,
  rules: ["violence", "adult"],
  layout: "stack",
  maxVisible: 3,
  emptyGroup: false,
  simulateError: false,
};
type Settings = typeof defaults;

function Choice<T extends string>({
  label,
  value,
  choices,
  change,
}: {
  label: string;
  value: T;
  choices: [T, string][];
  change: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <DropdownSelect<T>
        id={id}
        aria-label={label}
        value={value}
        animation="none"
        options={choices.map(([value, label]) => ({ value, label }))}
        onChange={(v) => {
          if (v !== undefined) change(v);
        }}
      />
    </div>
  );
}
function Range({
  label,
  value,
  min,
  max,
  suffix,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  change: (v: number) => void;
}) {
  return (
    <label className={styles.field}>
      <span>
        {label}
        <output>
          {value}
          {suffix}
        </output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </label>
  );
}
function Toggle({
  label,
  value,
  change,
}: {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label className={styles.toggle}>
      {label}
      <Switch
        size="small"
        checked={value}
        aria-label={label}
        onChange={change}
      />
    </label>
  );
}

function copyCode(settings: Settings, group: boolean) {
  return (
    exampleSource
      .replaceAll('"../../uiComponents/', '"./uiComponents/')
      .trim() +
    "\n\nexport default function Example() {\n  const [settings, setSettings] = useState<AvatarSettings>(" +
    JSON.stringify(settings, null, 2) +
    ");\n  return <AvatarExample settings={settings} group={" +
    group +
    "} " +
    'onApplied={() => setSettings(current => ({ ...current, source: "image", simulateError: false }))} />;\n}\n'
  );
}

export default function AvatarShowcase() {
  const [settings, setSettings] = usePresetState<Settings>("settings", defaults);
  const [scene, setScene] = usePresetState("scene", "成员名片"),
    [codeOpen, setCodeOpen] = useState(false);
  const [lastLimit, setLastLimit] = usePresetState("lastLimit", 5);
  const [api, context] = message.useMessage();
  const group = scene === "协作头像组";
  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((previous) => ({ ...previous, [key]: value }));
  }
  function rule(key: AvatarRule, enabled: boolean) {
    setSettings((p) => ({
      ...p,
      rules: enabled ? [...p.rules, key] : p.rules.filter((r) => r !== key),
    }));
  }
  async function copy() {
    if (await copyText(copyCode(settings, group)))
      api.success("已复制当前头像配置");
    else {
      setCodeOpen(true);
      api.warning("请从展开的代码中手动复制。");
    }
  }
  return (
    <main className={styles.main}>
      {context}
      <h1><WorkbenchText>头像</WorkbenchText></h1>
      <Segmented<string>
        options={["成员名片", "协作头像组"]}
        value={scene}
        onChange={setScene}
        aria-label="头像场景"
      />
      <div className={styles.columns}>
        <section aria-label="头像预览">
          <AvatarExample
            settings={settings}
            group={group}
            onApplied={() =>
              setSettings((p) => ({
                ...p,
                source: "image",
                simulateError: false,
              }))
            }
          />
        </section>
        <aside className={styles.panel} aria-label="头像参数">
          <h2>{group ? "头像组参数" : "头像参数"}</h2>
          {group ? (
            <div className={styles.fields}>
              <Toggle label="模拟暂无成员" value={settings.emptyGroup} change={value => set("emptyGroup", value)} />
              <Choice
                label="排列方式"
                value={settings.layout ?? "stack"}
                choices={[
                  ["stack", "层叠"],
                  ["row", "并排"],
                ]}
                change={(v) => set("layout", v)}
              />
              <Range
                label="最多展示"
                min={1}
                max={6}
                value={settings.maxVisible}
                suffix=" 人"
                change={(v) => set("maxVisible", v)}
              />
            </div>
          ) : (
            <>
              <div className={styles.fields}>
                <label className={styles.field}>
                  成员姓名
                  <input
                    type="text"
                    value={settings.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </label>
                <Choice
                  label="头像来源"
                  value={settings.source}
                  choices={[
                    ["image", "图片"],
                    ["initials", "姓名缩写"],
                    ["icon", "图标"],
                  ]}
                  change={(v) => set("source", v)}
                />
                <Choice
                  label="形状"
                  value={settings.shape}
                  choices={[
                    ["circle", "圆形"],
                    ["rounded", "圆角方形"],
                    ["square", "方形"],
                  ]}
                  change={(v) => set("shape", v)}
                />
                <Range
                  label="头像尺寸"
                  min={24}
                  max={112}
                  suffix=" px"
                  value={settings.size}
                  change={(v) => set("size", v)}
                />
                <Choice
                  label="用户状态"
                  value={settings.status}
                  choices={[
                    ["online", "在线"],
                    ["busy", "忙碌"],
                    ["invisible", "隐身"],
                    ["offline", "离线"],
                  ]}
                  change={(v) => set("status", v)}
                />
                <Toggle
                  label="显示状态标记"
                  value={settings.showStatus}
                  change={(v) => set("showStatus", v)}
                />
                <Toggle
                  label="允许修改头像"
                  value={settings.editable}
                  change={(v) => set("editable", v)}
                />
                {settings.source === "image" && (
                  <Toggle
                    label="模拟图片加载失败"
                    value={settings.simulateError}
                    change={(v) => set("simulateError", v)}
                  />
                )}
                {(
                  [
                    ["background", "头像背景"],
                    ["color", "文字与图标颜色"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className={styles.toggle}>
                    <label htmlFor={"avatar-" + key}>{label}</label>
                    <IconColorPicker
                      id={"avatar-" + key}
                      value={settings[key]}
                      onCommit={(v) => set(key, v)}
                    />
                  </div>
                ))}
              </div>
              {settings.editable && (
                <details open>
                  <summary>修改头像提示</summary>
                  <div className={styles.fields}>
                    <Choice
                      label="提示位置"
                      value={settings.hintLayout}
                      choices={[
                        ["outside", "头像右侧"],
                        ["inside", "头像内居中"],
                      ]}
                      change={(v) => set("hintLayout", v)}
                    />
                    <label className={styles.field}>
                      提示文字
                      <input
                        type="text"
                        value={settings.hintText}
                        placeholder={
                          settings.hintLayout === "inside"
                            ? "点击修改头像"
                            : "修改头像"
                        }
                        onChange={(e) => set("hintText", e.target.value)}
                      />
                    </label>
                    <Range
                      label="提示字号"
                      min={10}
                      max={32}
                      suffix=" px"
                      value={settings.hintFontSize}
                      change={(v) => set("hintFontSize", v)}
                    />
                    {settings.hintLayout === "inside" && (
                      <Range
                        label="遮罩透明度"
                        min={0}
                        max={100}
                        suffix="%"
                        value={settings.hintTransparency}
                        change={(v) => set("hintTransparency", v)}
                      />
                    )}
                  </div>
                </details>
              )}
              <details open>
                <summary>默认头像与上传审核</summary>
                <div className={styles.fields}>
                  <Range
                    label="网站头像池"
                    min={1}
                    max={avatarPresets.length}
                    suffix=" 张"
                    value={settings.poolLimit}
                    change={(v) => set("poolLimit", v)}
                  />
                  <Toggle
                    label="允许拍照"
                    value={settings.allowCamera}
                    change={(v) => set("allowCamera", v)}
                  />
                  <Toggle
                    label="允许裁剪"
                    value={settings.allowCrop}
                    change={(v) => set("allowCrop", v)}
                  />
                  <Toggle
                    label="限制单张头像大小"
                    value={settings.maxUploadMB !== null}
                    change={(v) => set("maxUploadMB", v ? lastLimit : null)}
                  />
                  {settings.maxUploadMB !== null && (
                    <label className={styles.field}>
                      上传上限（MB）
                      <InputNumber
                        min={0.01}
                        step={0.5}
                        value={settings.maxUploadMB}
                        onChange={(v) => {
                          if (typeof v === "number" && v > 0) {
                            setLastLimit(v);
                            set("maxUploadMB", v);
                          }
                        }}
                      />
                    </label>
                  )}
                  <fieldset className={styles.rules}>
                    <legend>需拦截的内容</legend>
                    {(
                      [
                        ["violence", "血腥暴力"],
                        ["adult", "色情内容"],
                        ["political", "站点限制的政治内容"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={settings.rules.includes(key)}
                          onChange={(e) => rule(key, e.target.checked)}
                        />
                        {label}
                      </label>
                    ))}
                  </fieldset>
                </div>
              </details>
            </>
          )}
        </aside>
      </div>
      <div className={styles.buttons}>
        <PresetButton code={() => copyCode(settings, group)} summary={scene}
          params={{ settings, scene, lastLimit }}>
          <Button type="primary" onClick={copy}>
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>
        <Button aria-expanded={codeOpen} onClick={() => setCodeOpen(!codeOpen)}>
          {codeOpen ? "收起代码" : "查看代码"}
        </Button>
      </div>
      {codeOpen && (
        <pre className={styles.code}>{copyCode(settings, group)}</pre>
      )}
    </main>
  );
}
