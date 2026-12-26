import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { useMemo, useState } from "react";
import { Button, Segmented } from "antd";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { ConfirmPhase } from "../../uiComponents/ConfirmDialog";
import { copyText } from "../../utils/copyText/copyText";
import { SceneDialog, type Decorate, type SceneConfig, type Selection } from "./Example";
import { Backdrop } from "./Backdrop";
import { EditSurface, QuickEdit } from "./Editor";
import { editLabel, type Field } from "./fields";
import { Settings } from "./Settings";
import { makeScene, resultText, scenes, type SceneId } from "./scenes";
import { createMock, type Simulation } from "./mock";
import { generateCode } from "./code";
import styles from "./showcase.module.css";

const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-3 sm:p-5";
const sizes = { 电脑: "100%", 平板: 620, 手机: 375 };
const stages: Record<ConfirmPhase, string> = {
  idle: "等待操作", submitting: "正在提交", checking: "正在核对原操作", failed: "未执行，可以重试",
  unknown: "等待核对，请勿重复提交", success: "已完成",
};
const decorate: Decorate = (key, node, kind) =>
  <span data-cd-edit={key} data-kind={kind} className={styles.editable} title={"双击编辑" + editLabel(key)}>{node}</span>;

function Studio({ scene, config, initial, update, changeScene }: {
  scene: SceneId; config: SceneConfig; initial: SceneConfig; update: (value: SceneConfig) => void;
  changeScene: (id: SceneId) => void;
}) {
  const [device, setDevice] = useState<keyof typeof sizes>(scene === "history" ? "手机" : "电脑");
  const [pick, setPick] = useState(false);
  const [field, setField] = useState<Field>();
  const [mode, setMode] = useState<"inline" | "popup" | "closed">("inline");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Selection>();
  const [backdropKey, resetBackdrop] = useState(0);
  const [trial, setTrial] = useState(() => ({ flow: "success" as Simulation, latency: 850, mock: createMock("success", 850) }));
  const { flow, latency, mock } = trial;
  const [phase, setPhase] = useState<ConfirmPhase>("idle");
  const [revision, reset] = useState(0);
  const [copied, setCopied] = useState("");
  const [settings, setSettings] = useState(true);
  const snippet = useMemo(() => generateCode(config), [config]);
  const locked = phase === "submitting" || phase === "checking" || phase === "unknown";
  const current = scenes.find(item => item.value === scene) ?? scenes[0];
  const isInline = mode === "inline";
  function restart(next: "inline" | "popup" = "inline", scenario = flow, duration = latency) {
    setTrial({ flow: scenario, latency: duration, mock: createMock(scenario, duration) });
    setPhase("idle");
    setPick(false);
    setMode(next);
    setMessage("");
    setResult(undefined);
    reset(n => n + 1);
  }
  function close(receipt = "", selection?: Selection) {
    setMode("closed");
    setMessage(receipt);
    setResult(selection);
    setPhase(receipt ? "success" : "idle");
    setPick(false);
  }
  function change(next: SceneConfig) {
    if (locked) return;
    if (next.detail !== config.detail || mode === "closed") restart();
    setCopied("");
    if (scene === "delete" && config.words.phrase === config.words.subject && next.words.subject !== config.words.subject) {
      update({ ...next, words: { ...next.words, phrase: next.words.subject } });
    } else update(next);
  }
  function edit(next: Field) {
    if (locked) return;
    setField(next);
    setPick(false);
  }
  const fields = pick ? [
    ...Object.keys(config.words).filter(key => config.words[key] && !["area", "trigger"].includes(key))
      .map(key => ({ value: "text:" + key, label: "文字 · " + config.words[key].slice(0, 30) })),
    ...Object.keys(config.art).map(key => ({ value: "icon:" + key, label: "图标 · " + (config.words[key] || editLabel(key)) })),
  ] : [];
  const preview = <SceneDialog key={revision} open={mode !== "closed"} config={config} inline={isInline} decorate={isInline ? decorate : undefined}
    onSubmit={mock.submit} onCheck={mock.check} timeoutMs={mock.timeoutMs} onPhaseChange={setPhase}
    onDone={selection => close((phase === "unknown" ? "核对完成，" : "") + resultText(config, selection), selection)}
    onCancel={() => close()} onExtra={() => close("已选择「" + config.words.alt + "」")} />;

  return <main data-studio="ConfirmDialog" className="mx-auto grid min-w-0 max-w-[1400px] gap-4">
    <section className={panel}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold"><WorkbenchText>二次确认弹窗</WorkbenchText></h1>
        <PresetButton code={snippet} params={{ scene, configs: { [scene]: config } }} group={scene}
          title={current.trigger} summary={config.words.title}>
          <Button type="primary" onClick={async () => setCopied(await copyText(snippet) ? "已复制当前配置" : "复制失败，请展开代码手动复制")}>
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>
      </header>
      {copied && <div role="status" className="mt-2 text-right text-sm text-app-secondary">{copied}</div>}
      <h2 className="mb-3 mt-4 text-sm font-semibold text-app-secondary">真实业务场景 · 13</h2>
      <nav className={styles.scenes} aria-label="真实业务场景">
        {scenes.map(item => <button type="button" key={item.value} aria-pressed={item.value === scene}
          disabled={locked} onClick={() => item.value === scene ? restart() : changeScene(item.value)}>
          <CommonIcon name={item.icon} size={18} color={item.color} />{item.label}
        </button>)}
      </nav>
    </section>
    <div className={"grid min-w-0 items-start gap-4 " + (settings ? "lg:grid-cols-[minmax(0,1fr)_330px]" : "")}>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{current.label}</h2>
          <Segmented<keyof typeof sizes> options={["电脑", "平板", "手机"]} value={device} onChange={setDevice} />
        </div>
        <div className="my-3 flex flex-wrap items-center gap-2">
          <Button type={pick ? "primary" : "default"} disabled={locked} aria-pressed={pick}
            onClick={() => { if (!isInline) restart(); setPick(!pick); }}>{pick ? "退出点选" : "点选编辑"}</Button>
          <Button disabled={locked} onClick={() => restart("popup")}>实际弹出</Button>
          {mode === "closed" && <Button onClick={() => restart()}>{message ? "再次演示" : "打开弹窗"}</Button>}
          <Button onClick={() => setSettings(v => !v)}>{settings ? "收起配置" : "编辑弹窗"}</Button>
        </div>
        <div className="mb-3 text-sm text-app-secondary">
          {pick ? <DropdownSelect<string> aria-label="选择要编辑的内容" searchable placeholder="点选预览中的文字或图标，也可在此选择" options={fields}
            onChange={v => { if (v) { const [type, key] = v.split(":"); edit({ kind: type === "icon" ? "icon" : "text", key }); } }} />
            : "双击弹窗内的文字或图标即可修改。手机可用「点选编辑」。所有操作仅在本页模拟。"}
        </div>
        <div className={styles.device} data-preview style={{ width: sizes[device],
          colorScheme: config.appearance.theme === "auto" ? "inherit" : config.appearance.theme }}>
          <Backdrop key={backdropKey} config={config} change={next => { update(next); setCopied(""); }}
            open={isInline} run={() => restart()} message={message} result={result} undo={() => close()} />
          {isInline && <EditSurface pick={pick} enabled={!locked && !field} onEdit={edit}>{preview}</EditSurface>}
          {!isInline && preview}
        </div>
      </section>
      {settings && <aside className={panel}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold"><WorkbenchText>编辑弹窗</WorkbenchText></h2>
          <Button type="link" size="small" disabled={locked} onClick={() => {
            update(initial); resetBackdrop(n => n + 1); setCopied(""); restart("inline", "success", 850);
          }}>重置本场景</Button>
        </div>
        <Settings config={config} update={change} edit={edit} flow={flow} latency={latency}
          setFlow={v => restart("inline", v)} setLatency={v => restart("inline", flow, v)}
          locked={locked} stage={mode === "closed" && !message ? "已取消" : stages[phase]} />
      </aside>}
    </div>
    <details className={panel}>
      <summary className="cursor-pointer font-semibold">直接用在你的项目里 · 查看 TSX</summary>
      <p className="my-3 text-sm text-app-secondary">保留 ConfirmDialog 和它的公共依赖。示例使用本地数据，接入后端时替换 submit 和 check，按操作编号核对结果。故障模拟和本次输入的理由不会复制。</p>
      <pre className="max-h-96 overflow-auto rounded-xl bg-app-page p-3 text-xs"><code>{snippet}</code></pre>
    </details>
    {field && <QuickEdit field={field} initial={initial} config={config} cancel={() => setField(undefined)}
      save={next => { change(next); setField(undefined); }} />}
  </main>;
}

export default function ConfirmDialogShowcase() {
  const [scene, setScene] = usePresetState<SceneId>("scene", "publish");
  const [configs, setConfigs] = usePresetState<Partial<Record<SceneId, SceneConfig>>>("configs", {});
  const initial = useMemo(() => makeScene(scene), [scene]);
  return <Studio key={scene} scene={scene} config={configs[scene] ?? initial} initial={initial}
    changeScene={setScene} update={value => setConfigs(old => ({ ...old, [scene]: value }))} />;
}
