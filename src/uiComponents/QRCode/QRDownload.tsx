import { useState } from "react";
import { appearanceStyle, Mark, QRCode } from "./QRCode";
import { androidStores, detectQRPlatform, qrChannels, type QRChannel, type QRDownloadConfig, type QRDownloadState, type QRPlatform } from "./download";
import { imageSource, publicLink, type QRAppearance } from "./model";
import css from "./qr.module.css";

export interface QRDownloadProps {
  config: QRDownloadConfig;
  appearance?: QRAppearance;
  view?: "code" | "guide";
  platform?: QRPlatform;
  state?: QRDownloadState;
  onNavigate?: (channel: QRChannel, url: string) => void;
  onRetry?: () => void;
}

function Guide({ config, appearance, platform, state = "normal", onNavigate, onRetry }: QRDownloadProps) {
  const [choose, setChoose] = useState(false);
  const device = platform ?? detectQRPlatform(globalThis.navigator?.userAgent ?? "");
  const target = device === "ios" ? "ios" : config.store;
  function action(key: QRChannel, minor = false) {
    const item = config.channels[key];
    const link = publicLink(item?.url);
    if (!link) return <small key={key}>{qrChannels[key]}地址未配置或无效</small>;
    const body = <><Mark icon={item?.icon ?? "external-link"} />{item?.text || qrChannels[key]}</>;
    const className = minor ? css.secondary : css.btn;
    return onNavigate ? <button key={key} type="button" className={className} onClick={() => onNavigate(key, link)}>{body}</button>
      : <a key={key} className={className} href={link} rel="noopener noreferrer">{body}</a>;
  }
  const again = onRetry && <button className={css.secondary} type="button" onClick={onRetry}>重新获取</button>;
  switch (state) {
    case "offline": case "timeout": case "server": case "expired": case "empty":
      return <><QRCode {...appearance} status={state} size={168} onRefresh={onRetry}
        states={{ ...appearance?.states, empty: { title: "未配置下载地址", description: "请检查对应渠道的入口链接", ...appearance?.states?.empty } }} />
        {state === "empty" && again}</>;
    case "limit": return <><strong>已达到打开次数上限</strong>{again}</>;
    case "removed": return <><strong>应用已下架</strong><small>暂时无法下载，请联系开发者。</small>{action("help")}</>;
    case "service": return <><strong>应用维护中，请稍后再试</strong>{action("help")}{again}</>;
    case "dead": return <><strong>下载链接已失效</strong>{action("backup")}{action("help", true)}</>;
    case "installed": return <><strong>已安装 {config.name}</strong>{action("launch")}{action(target, true)}</>;
  }
  if (device === "wechat" && !choose) return <>
    <strong>请在浏览器中打开</strong><small>点击微信右上角的「…」，选择「在浏览器打开」。</small>
    <button className={css.secondary} type="button" onClick={() => setChoose(true)}>选择下载渠道</button>
  </>;
  if (choose || config.mode === "landing" || device === "pc") return <>
    <strong>{device === "pc" ? "请用手机扫码或选择下载渠道" : "选择下载渠道"}</strong>
    <div className={css.row}>{action("ios")}{action(config.store)}</div>
    <div className={css.row}>{(Object.keys(androidStores) as (keyof typeof androidStores)[])
      .filter(key => key !== config.store && publicLink(config.channels[key]?.url)).map(key => action(key, true))}</div>
  </>;
  return <><strong>{device === "ios" ? "iOS" : "Android"} · {qrChannels[target]}</strong>
    {action(target)}
    <button type="button" className={css.secondary} onClick={() => setChoose(true)}>其他下载方式</button>
  </>;
}

export function QRDownload(props: QRDownloadProps) {
  const { config, appearance = {}, view = "code", state } = props;
  const { name, description, appIcon, mode, channels, store } = config;
  const split = mode === "split";
  const keys: QRChannel[] = split ? ["ios", store] : [mode];
  const logo = imageSource(appIcon);
  const blocked = state === "expired" || state === "limit" || state === "empty";
  return <section className={css.root} style={appearanceStyle(appearance)} aria-label="APP 下载">
    <div className={css.app} data-art={config.artwork !== false}>
      {logo && <img className={css.logo} src={logo} alt="" />}
      <h2>{name || "我的应用"}</h2>
      {description && <small>{description}</small>}
      {config.showVersion !== false && <small>{[config.version && "v" + config.version, config.packageSize].filter(Boolean).join("  ·  ")}</small>}
      {view === "guide" ? <Guide key={props.platform + ":" + state + ":" + mode} {...props} /> :
        <div className={css.tiles}>{keys.map(key => {
          const url = publicLink(channels[key]?.url);
          return <div key={key} className={css.tile} style={{ width: Math.max(244, appearance.size ?? 224) }}>
            <strong>{split ? (key === "ios" ? "iOS · App Store" : "Android · " + androidStores[store]) : "扫码下载 · iOS / Android"}</strong>
            <QRCode {...appearance} value={url} tools="png" filename={name + "-" + key} label={qrChannels[key]}
              icon={config.embedIcon === false ? undefined : appIcon}
              status={blocked ? state === "empty" ? "empty" : "expired" : "ready"}
              onRefresh={props.onRetry}
              states={{ ...appearance.states,
                empty: { title: "未配置下载地址", description: qrChannels[key], ...appearance.states?.empty },
                expired: state === "limit" ? { title: "次数已用完", description: "请获取新的下载码" } : appearance.states?.expired,
              }} />
          </div>;
        })}</div>}
    </div>
  </section>;
}
