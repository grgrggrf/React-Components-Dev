import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Button, Result, theme } from "antd";
import { httpStatusCodes, httpStatusPresets } from "./presets";
import type { HttpStatusCode } from "./presets";
import illustrations from "./illustrations.webp";
import styles from "./HttpStatusPage.module.css";

export interface HttpStatusAppearance {
  codeColor?: string;
  codeSize?: number;
  titleColor?: string;
  titleSize?: number;
  descriptionColor?: string;
  descriptionSize?: number;
  align?: "auto" | "left" | "center" | "right";
  artSize?: number;
  artPlace?: "auto" | "left" | "right" | "top" | "bottom";
  buttonPlace?: "below" | "above" | "left" | "right";
  direction?: "row" | "column";
  justify?: "auto" | "start" | "center" | "end";
  buttonSize?: number;
  primaryBg?: string;
  primaryFg?: string;
  secondaryBg?: string;
  secondaryFg?: string;
}

export interface HttpStatusPageProps {
  code: HttpStatusCode;
  mode?: "page" | "inline";
  title?: string;
  description?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  appearance?: HttpStatusAppearance;
  /** 省略时显示预设插画，传 null 隐藏，也可以传图片或图标组件。 */
  icon?: ReactNode;
  illustration?: HttpStatusCode;
  /** 429 的等待秒数，可使用服务端给出的实际时长，0 表示可立即重试。 */
  retryAfter?: number;
  /** 正在处理的操作。等待业务回调完成期间防止重复提交。 */
  busyAction?: "primary" | "secondary";
  onAction: (action: "primary" | "secondary", code: HttpStatusCode) => void;
}

function RetryButton({ seconds, label, onClick, style, busyAction }: {
  seconds: number; label: string; onClick: () => void; style: CSSProperties; busyAction?: HttpStatusPageProps["busyAction"];
}) {
  const [deadline] = useState(() => Date.now() + seconds * 1000);
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const ms = Math.max(0, deadline - Date.now());
      setRemaining(Math.ceil(ms / 1000));
      if (ms > 0) timer = setTimeout(tick, (ms - 1) % 1000 + 1);
    }
    tick();
    return () => clearTimeout(timer);
  }, [deadline]);
  return <Button type="primary" loading={busyAction === "primary"} disabled={remaining > 0 || busyAction === "secondary"} style={style} onClick={onClick}>
    {remaining > 0 ? label + "（" + remaining + " 秒）" : label}
  </Button>;
}

export function HttpStatusPage({ code, mode = "page", appearance = {}, icon, illustration = code,
  title, description, primaryLabel, secondaryLabel, retryAfter = 5, busyAction, onAction }: HttpStatusPageProps) {
  const { token } = theme.useToken();
  const preset = httpStatusPresets[code];
  const a = appearance;
  const primary = primaryLabel ?? preset.primary;
  const secondary = secondaryLabel ?? preset.secondary;
  const seconds = Number.isFinite(retryAfter) ? Math.max(0, Math.ceil(retryAfter)) : 0;
  const artIndex = httpStatusCodes.indexOf(illustration);
  const art = icon === undefined ? <span className={styles.sprite} style={{
    backgroundImage: "url(" + illustrations + ")",
    backgroundPosition: (artIndex % 3) * 50 + "% " + Math.floor(artIndex / 3) * 50 + "%",
  }} /> : icon;
  const primaryStyle: CSSProperties = { backgroundColor: a.primaryBg, borderColor: a.primaryBg, color: a.primaryFg, fontSize: a.buttonSize };
  const hasArt = art !== null && art !== false;
  return <section className={styles.frame} data-mode={mode} aria-label={"HTTP " + code}
    style={{ "--http-art-size": a.artSize === undefined ? undefined : a.artSize + "px",
      "--http-align": a.align === "auto" ? undefined : a.align,
      "--http-actions-align": a.justify === "auto" ? undefined : a.justify,
    } as CSSProperties}>
    <Result status="error" className={styles.result} data-art={hasArt ? a.artPlace ?? "auto" : "none"} aria-busy={!!busyAction}
      classNames={{ icon: styles.art, title: styles.content }}
      icon={hasArt ? <div aria-hidden="true" className={styles.artBox}>{art}</div> : null}
      title={<div className={styles.body} data-buttons={a.buttonPlace ?? "below"}>
        <div className={styles.copy}>
          <div className={styles.code} style={{ color: a.codeColor ?? token.colorPrimary, fontSize: a.codeSize }}>
            <b>HTTP {code}</b> <span style={{ color: token.colorTextSecondary }}>{preset.reason}</span>
          </div>
          <h2 style={{ color: a.titleColor ?? token.colorTextHeading, fontSize: a.titleSize }}>{title ?? preset.title}</h2>
          <p style={{ color: a.descriptionColor ?? token.colorTextSecondary, fontSize: a.descriptionSize }}>{description ?? preset.description}</p>
        </div>
        {(primary || secondary) && <div className={styles.actions} data-direction={a.direction ?? "row"}
          data-align={a.justify && a.justify !== "auto" ? a.justify : a.align}>
          {primary && (code === 429
            ? <RetryButton key={seconds} seconds={seconds} busyAction={busyAction} style={primaryStyle} label={primary} onClick={() => onAction("primary", code)} />
            : <Button type="primary" style={primaryStyle} loading={busyAction === "primary"} disabled={busyAction === "secondary"}
                onClick={() => onAction("primary", code)}>{primary}</Button>)}
          {secondary && <Button loading={busyAction === "secondary"} disabled={busyAction === "primary"}
            style={{ backgroundColor: a.secondaryBg, color: a.secondaryFg, fontSize: a.buttonSize }}
            onClick={() => onAction("secondary", code)}>{secondary}</Button>}
        </div>}
      </div>} />
  </section>;
}
