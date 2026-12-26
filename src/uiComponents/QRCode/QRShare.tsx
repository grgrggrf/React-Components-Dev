import { useMemo, useRef, useState } from "react";
import { copyText } from "../../utils/copyText/copyText";
import { formatDuration } from "../../utils/formatDuration/formatDuration";
import { coastArt, svgImage, type QRCover } from "./art";
import { saveProfile } from "./export";
import { publicLink, qrProblem, type QRAppearance } from "./model";
import { appearanceStyle, Mark, QRCode } from "./QRCode";
import css from "./qr.module.css";

export type QRShareConfig = {
  kind: "video"; title: string; series?: string; author: string; link: string; seconds: number; duration: number; progress: boolean;
} | {
  kind: "profile"; name: string; bio: string; link: string; cover: QRCover;
};

export function videoShareLink(link: string, seconds: number, progress: boolean) {
  const valid = publicLink(link);
  if (!valid) return;
  const url = new URL(valid);
  if (progress) url.searchParams.set("t", String(Math.max(0, Math.floor(seconds))));
  else url.searchParams.delete("t");
  return url.href;
}

export interface QRShareProps {
  config: QRShareConfig; appearance?: QRAppearance; onProgressChange?: (include: boolean) => void;
}

export function QRShare({ config, appearance = {}, onProgressChange }: QRShareProps) {
  const [open, setOpen] = useState(true);
  const [local, setInclude] = useState<boolean>();
  const [message, setMessage] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const theme = config.kind === "video" ? "sunset" : config.cover;
  const cover = useMemo(() => svgImage(coastArt(theme, config.kind === "video")), [theme, config.kind]);
  if (config.kind === "profile") {
    const { name, bio, link } = config;
    async function save() {
      const graphic = ref.current?.querySelector<SVGSVGElement | HTMLCanvasElement>('[data-qr-status="ready"] :is(svg,canvas)');
      if (!graphic) return;
      try {
        await saveProfile(graphic, cover, name, bio);
        setMessage("已生成名片图片");
      } catch {
        setMessage("保存失败，请检查图标跨域权限");
      }
    }
    return <section className={css.root} style={appearanceStyle(appearance)}>
      <div className={css.poster}>
        <img className={css.cover} src={cover} alt="" />
        <h2>{name}</h2><small>{bio}</small>
        <div ref={ref} className={css.center}><QRCode {...appearance} value={publicLink(link)} /></div>
        <small>扫一扫，查看个人主页</small>
        <button type="button" className={css.btn} onClick={save} disabled={!!qrProblem(publicLink(link), appearance.errorLevel)}><Mark icon="download" />导出名片</button>
        {message && <small role="status">{message}</small>}
      </div>
    </section>;
  }
  const include = onProgressChange ? config.progress : local ?? config.progress;
  const seconds = Math.min(config.duration, Math.max(0, config.seconds));
  const link = videoShareLink(config.link, seconds, include);
  const time = formatDuration(seconds, { format: "mm:ss" });
  return <section className={css.root} style={appearanceStyle(appearance)}>
    <div className={css.video} onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
      <div className={css.film} style={{ backgroundImage: 'url("' + cover + '")' }}>
        {config.series && <small>{config.series}</small>}<h2>{config.title}</h2>
        <div className={css.timeline}><span style={{ width: (seconds / Math.max(1, config.duration)) * 100 + "%" }} /></div>
        <span>{time} / {formatDuration(config.duration, { format: "mm:ss" })}</span>
      </div>
      <div className={css.between}><strong>{config.author}</strong>
        <button type="button" className={css.btn} aria-expanded={open} onClick={() => setOpen(!open)}><Mark icon="share" />分享</button>
      </div>
      {open && <aside className={css.pop}>
        <div className={css.between}><strong>{include ? "扫码接着看" : "扫码观看"}</strong>
          <button type="button" aria-label="关闭分享" className={css.secondary} onClick={() => setOpen(false)}><Mark icon="close" /></button>
        </div>
        <QRCode {...appearance} value={link} />
        <label className={css.row}><input type="checkbox" checked={include} onChange={e => {
          setInclude(e.target.checked); onProgressChange?.(e.target.checked); setMessage("");
        }} />携带进度 {time}</label>
        <button type="button" disabled={!link} className={css.btn} onClick={async () =>
          setMessage(link && await copyText(link) ? "已复制链接" : "请手动复制：" + link)}>复制链接</button>
        {message && <small role="status">{message}</small>}
      </aside>}
    </div>
  </section>;
}
