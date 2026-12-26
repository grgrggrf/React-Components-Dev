import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { useMemo, useState } from "react";
import { Button, Input, Segmented } from "antd";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { CommonIcon, type CommonIconName } from "../../uiComponents/CommonIcon";
import { QRCode, QRShare, type QRStates, type QRStatus } from "../../uiComponents/QRCode";
import { copyText } from "../../utils/copyText/copyText";
import { Appearance, StateEditor, stateNames } from "./Appearance";
import { AppPreview } from "./AppDownload";
import { Business, SessionPreview } from "./Business";
import { generateCode } from "./code";
import { initial, titles, type Content, type Scene, type Settings } from "./config";
import { row } from "./Controls";

const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-3 sm:p-5";
const devices = { 电脑: "100%", 平板: 650, 手机: 375 };
const icons: Record<Scene, CommonIconName> = { app: "smartphone", ticket: "scan-line", payment: "credit-card",
  custom: "qr-code", login: "log-in", video: "share", profile: "profile-card" };

export default function QRCodeShowcase() {
  const [scene, setScene] = usePresetState<Scene>("scene", "app");
  const [configs, setConfigs] = usePresetState<Partial<Record<Scene, Settings>>>("configs", {});
  const [states, setStates] = usePresetState<QRStates>("states", {});
  const [tab, setTab] = useState("场景");
  const [device, setDevice] = useState<keyof typeof devices>("电脑");
  const [copied, setCopied] = useState("");
  const [locked, setLocked] = useState(false);
  const [all, setAll] = useState(false);
  const settings = useMemo(() => configs[scene] ?? initial(scene), [configs, scene]);
  const { content } = settings;
  const appearance = useMemo(() => ({ ...settings.appearance, states }), [settings.appearance, states]);
  const snippet = useMemo(() => generateCode({ content, appearance }), [content, appearance]);
  function update(next: Settings) {
    setConfigs(current => ({ ...current, [scene]: next }));
    setCopied("");
  }
  function change(next: Content) { update({ ...settings, content: next }); }
  function status(next: QRStatus) {
    if (content.kind === "custom") change({ ...content, status: next });
  }
  function choose(next: Scene) {
    if (locked || next === scene) return;
    setScene(next);
    setTab(next === "custom" ? "状态" : "场景");
    setCopied("");
    setAll(false);
  }
  const label = titles[scene];
  return <main data-studio="QRCode" className="mx-auto grid min-w-0 max-w-[1440px] gap-4">
    <section className={panel}>
      <div className={row}>
        <div className="flex items-center gap-2"><CommonIcon name="qr-code" size={24} color="currentColor" />
          <h1 className="text-xl font-semibold"><WorkbenchText>二维码</WorkbenchText></h1><span className="text-sm text-app-secondary">QRCode</span></div>
        <PresetButton code={snippet} params={{ scene, configs: { [scene]: settings }, states }}
          group={scene} title={label} disabled={locked} summary={label + " · " + appearance.size + " px · " + appearance.type?.toUpperCase()}>
          <Button type="primary" onClick={async () => setCopied(await copyText(snippet) ? "已复制当前配置" : "请展开下方代码手动复制")}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton>
      </div>
      {copied && <div role="status" className="text-right text-sm text-app-secondary">{copied}</div>}
      <nav aria-label="二维码场景" className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(titles) as Scene[]).map(key => <Button key={key} disabled={locked && key !== scene} aria-pressed={scene === key}
          type={scene === key ? "primary" : "default"} onClick={() => choose(key)}>
          <CommonIcon name={icons[key]} color="currentColor" size={17} />{titles[key]}
        </Button>)}
      </nav>
    </section>
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_335px]">
      <section className={panel}>
        <div className={row}><h2 className="text-lg font-semibold">{label}</h2>
          <Segmented<keyof typeof devices> options={["电脑", "平板", "手机"]} value={device} onChange={setDevice} /></div>
        <div className="mx-auto mt-5 min-w-0 py-2" style={{ maxWidth: devices[device] }}>
          {content.kind === "app" ? <AppPreview app={content} appearance={appearance} change={change}
            key={[content.mode, content.ttl, content.limit].join("/")} /> :
          content.kind === "video" || content.kind === "profile" ? <QRShare key={scene} config={content} appearance={appearance}
            onProgressChange={progress => { if (content.kind === "video") change({ ...content, progress }); }} /> :
          content.kind === "custom" ? <div className="grid min-w-0 gap-5">
            <Input.TextArea rows={2} aria-label="二维码内容" maxLength={4096} value={content.value} placeholder="输入网址或文本"
              onChange={event => change({ ...content, value: event.target.value })} />
            <div className="flex flex-wrap justify-center gap-2">
              {(Object.keys(stateNames) as QRStatus[]).map(key => <Button key={key} type={content.status === key ? "primary" : "default"}
                onClick={() => { status(key); setTab("状态"); }}>{stateNames[key]}</Button>)}
            </div>
            <QRCode {...appearance} value={content.value} caption tools status={content.status} onRefresh={() => status("ready")} />
            <Button type="link" onClick={() => setAll(!all)}>{all ? "收起全部状态" : "预览全部状态"}</Button>
            {all && <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,190px),1fr))" }}>
              {(Object.keys(stateNames) as QRStatus[]).map(key => <div key={key} className="grid min-w-0 content-start gap-2">
                <Button type="text" onClick={() => { status(key); setTab("状态"); }}>编辑 · {stateNames[key]}</Button>
                <QRCode {...appearance} value={content.value} status={key} size={146} caption onRefresh={() => status("ready")} />
              </div>)}
            </div>}
          </div> : <SessionPreview key={scene} config={content} appearance={appearance} lock={setLocked} locked={locked} />}
        </div>
      </section>
      <aside className={panel}>
        <Segmented block value={tab} onChange={setTab}
          options={scene === "custom" ? ["外观", "高级", "状态"] : ["场景", "外观", "高级"]} />
        {locked && <p className="mt-3 text-sm text-app-secondary">处理中，请完成确认或核对结果后再调参。</p>}
        <div className="mt-4 min-w-0" inert={locked}>
          {tab === "场景" ? <Business content={content} change={change} /> :
            tab === "状态" && content.kind === "custom" ? <StateEditor status={content.status} states={states}
              select={status} update={next => { setStates(next); setCopied(""); }} /> :
              <Appearance value={appearance} advanced={tab === "高级"} app={scene === "app"}
                change={next => update({ content, appearance: { ...next, states: undefined } })} />}
          <Button block className="mt-4" onClick={() => update(initial(scene))}>恢复本场景默认参数</Button>
        </div>
      </aside>
    </div>
    <details className={panel}>
      <summary className="cursor-pointer font-semibold">直接用在你的项目里 · {label} TSX</summary>
      <p className="mt-3 text-sm text-app-secondary">放在 src 目录，保留 uiComponents/QRCode 和它引用的 shared、utils。
        示例地址须替换。登录、验票和支付默认使用本地演示数据，上线前接入服务端。</p>
      <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs leading-6">{snippet}</pre>
    </details>
  </main>;
}
