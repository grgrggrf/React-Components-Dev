import { useEffect, useState } from "react";
import { Button, Segmented } from "antd";
import { androidStores, qrChannels, QRDownload, type QRAppearance, type QRChannel, type QRDestination, type QRDownloadState, type QRPlatform } from "../../uiComponents/QRCode";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import { formatDuration } from "../../utils/formatDuration/formatDuration";
import { Choice, fields, row, SymbolPicker, Toggle, UploadImage, Word } from "./Controls";
import type { App } from "./config";

const devices = { ios: "iOS", android: "Android", wechat: "微信", pc: "电脑" };
const outcomes: Record<QRDownloadState, string> = {
  normal: "正常下载", installed: "已安装 APP", dead: "下载链接失效", removed: "应用已下架", service: "维护中",
  empty: "未配置地址", expired: "二维码过期", limit: "达到次数上限", offline: "设备断网", timeout: "请求超时", server: "服务器异常",
};

export function AppEditor({ app, change }: { app: App; change: (app: App) => void }) {
  const [tab, setTab] = useState("应用信息");
  const [key, setKey] = useState<QRChannel>("smart");
  const target = app.channels[key] ?? { url: "" };
  const set = (patch: Partial<App>) => change({ ...app, ...patch });
  function edit(patch: Partial<QRDestination>) {
    set({ channels: { ...app.channels, [key]: { ...target, ...patch } } });
  }
  return <div className={fields}>
    <Choice label="复制与预览" value={app.view} options={{ code: "下载二维码", guide: "扫码后的引导页" }} change={view => set({ view })} />
    <Choice label="安卓渠道" value={app.store} options={androidStores} change={store => set({ store })} />
    <Segmented block value={tab} onChange={setTab} options={["应用信息", "下载配置"]} />
    {tab === "应用信息" ? <>
      <UploadImage label="更换应用图标" change={appIcon => set({ appIcon })} />
      {app.appIcon !== "travel" && <Button onClick={() => set({ appIcon: "travel" })}>恢复默认图标</Button>}
      <Word label="应用名称" value={app.name} max={24} change={name => set({ name })} />
      <Word label="一句话简介" value={app.description} change={description => set({ description })} />
      <div className="grid grid-cols-2 gap-2"><Word label="版本号" value={app.version} max={16} change={version => set({ version })} />
        <Word label="安装包大小" value={app.packageSize} max={16} change={packageSize => set({ packageSize })} /></div>
      <Toggle label="二维码嵌入应用图标" value={app.embedIcon} change={embedIcon => set({ embedIcon })} />
      <Toggle label="显示版本信息" value={app.showVersion} change={showVersion => set({ showVersion })} />
      <Toggle label="显示山海背景" value={app.artwork} change={artwork => set({ artwork })} />
    </> : <>
      <Choice label="配置入口" options={qrChannels} value={key} change={setKey} />
      <Word label="入口链接" max={2048} value={target.url} change={url => edit({ url })} />
      {(!/^https?:\/\//i.test(target.url) || !resolveHttpUrl(target.url)) && <small role="alert">请填写完整的 HTTP(S) 链接</small>}
      {key !== "smart" && key !== "landing" && <>
        <Word label="按钮文字" value={target.text} change={text => edit({ text })} />
        <SymbolPicker label="按钮图标" value={target.icon ?? "external-link"} change={icon => edit({ icon })} />
      </>}
      {app.mode !== "split" && <>
        <Choice label="入口有效期" value={String(app.ttl)}
          options={{ "0": "长期有效", "30": "30 秒演示", "3600": "1 小时", "86400": "1 天", "604800": "7 天" }}
          change={ttl => set({ ttl: Number(ttl) })} />
        <Choice label="打开次数上限" value={String(app.limit)} options={{ "0": "不限次数", "1": "1 次", "3": "3 次", "10": "10 次", "100": "100 次" }}
          change={limit => set({ limit: Number(limit) })} />
      </>}
      <small>双码直达对应商店。智能一码和引导页需部署入口服务，实际有效期、计数与分流由服务端执行。</small>
    </>}
  </div>;
}

export function AppPreview({ app, appearance, change }: { app: App; appearance: QRAppearance; change: (next: App) => void }) {
  const [device, setDevice] = useState<QRPlatform>("ios");
  const [os, setOS] = useState<"ios" | "android">("ios");
  const [browser, setBrowser] = useState(false);
  const [outcome, setOutcome] = useState<QRDownloadState>("normal");
  const [opened, setOpened] = useState("");
  const [count, setCount] = useState(0);
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  const split = app.mode === "split";
  const remaining = !split && app.ttl ? Math.max(0, Math.ceil(app.ttl - (now - start) / 1000)) : undefined;
  const ticking = !!remaining;
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [ticking]);
  function reset() {
    const stamp = Date.now();
    setStart(stamp); setNow(stamp); setCount(0); setOutcome("normal"); setOpened(""); setBrowser(false);
  }
  const platform = device === "wechat" && browser ? os : device;
  const entry = app.mode === "split" ? platform === "ios" ? "ios" : app.store : app.mode;
  const url = app.channels[entry]?.url;
  const effective = remaining === 0 ? "expired" : !split && app.limit && count >= app.limit ? "limit" :
    (!url || !/^https?:\/\//i.test(url) || !resolveHttpUrl(url)) && !split ? "empty" : outcome;
  const guide = <QRDownload config={app} appearance={appearance} view="guide" platform={platform} state={effective}
    onRetry={reset} onNavigate={(channel, link) => {
      if (channel !== "help" && channel !== "launch") setCount(n => n + 1);
      setOpened(qrChannels[channel] + " · " + link);
    }} />;
  return <div className={fields}>
    <div className="flex flex-wrap justify-center gap-2">
      {(["smart", "split", "landing"] as const).map((mode, i) => <Button key={mode}
        type={app.mode === mode ? "primary" : "default"} onClick={() => change({ ...app, mode })}>
        {["智能一码", "独立双码", "下载引导页"][i]}</Button>)}
    </div>
    <div className="flex flex-wrap items-start justify-center gap-4">
      {app.view === "code" && <div className={split ? "min-w-0 flex-[1_1_555px]" : "min-w-0 flex-[1_1_325px]"}>
        <QRDownload config={app} appearance={appearance} state={effective} onRetry={reset} /></div>}
      <div className="grid min-w-0 flex-[1_1_320px] gap-3 rounded-xl border border-app-border bg-app-surface p-3">
        <div className={row}><strong>扫码模拟</strong><small>已打开 {count}{!split && app.limit ? "/" + app.limit : ""} 次
          {remaining !== undefined && " · 剩余 " + formatDuration(remaining)}</small></div>
        <Segmented<QRPlatform> block value={device} options={Object.entries(devices).map(([key, label]) => ({ value: key as QRPlatform, label }))}
          onChange={next => { setDevice(next); setBrowser(false); setOpened(""); }} />
        {device === "wechat" && <div className={row}>
          <Segmented<"ios" | "android"> value={os} options={[{ value: "ios", label: "iOS" }, { value: "android", label: "Android" }]}
            onChange={v => { setOS(v); setOpened(""); }} />
          <Button onClick={() => { setBrowser(!browser); setOpened(""); }}>{browser ? "返回微信" : "模拟浏览器打开"}</Button>
        </div>}
        <Choice label="扫码场景" options={outcomes} value={outcome} change={state => { setOutcome(state); setOpened(""); }} />
        {opened ? <div role="status" className="grid gap-2 break-all text-center">模拟打开成功<br />{opened}
          <Button onClick={() => setOpened("")}>再次扫码</Button></div> : guide}
        <div className={row}><small>本地预览，不发起下载</small><Button onClick={reset}>重置模拟</Button></div>
      </div>
    </div>
  </div>;
}
