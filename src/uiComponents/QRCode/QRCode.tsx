import { useRef, useState, type CSSProperties } from "react";
import { QRCode as AntCode } from "antd";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { copyText } from "../../utils/copyText/copyText";
import { isHexColor6 } from "../../utils/isHexColor6/isHexColor6";
import { imageSource, qrProblem, qrStatuses, type QRAppearance, type QRStatus, type QRIcon } from "./model";
import { exportQR } from "./export";
import css from "./qr.module.css";

export interface QRCodeProps extends QRAppearance {
  value?: string;
  status?: QRStatus;
  caption?: boolean;
  onRefresh?: (status: QRStatus) => void;
  tools?: boolean | "png" | "svg";
  filename?: string;
  label?: string;
}

export function appearanceStyle({ theme, accent, radius }: QRAppearance): CSSProperties {
  return {
    colorScheme: theme === "light" || theme === "dark" ? theme : undefined,
    "--qr-accent": isHexColor6(accent) ? accent : "#1668ed",
    "--qr-radius": clampFinite(radius, 0, 36, 18) + "px",
  } as CSSProperties;
}

export function Mark({ icon, image, size = 17 }: { icon: QRIcon; image?: string; size?: number }) {
  const src = imageSource(image);
  if (src) return <img width={size} height={size} src={src} alt="" />;
  return icon === "none" ? null : <IconGlyph name={icon} size={size} color="currentColor" />;
}

export function QRCode(props: QRCodeProps) {
  const { value = "", status = "ready", type = "svg", errorLevel = "H", caption, onRefresh, tools,
    label = "二维码", filename = "二维码", bordered = true } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState("");
  const size = Math.round(clampFinite(props.size, 96, 640, 224));
  const problem = qrProblem(value, errorLevel);
  const phase = status === "ready" && problem ? "empty" : status;
  const active = phase === "ready";
  const cfg = { ...qrStatuses[phase], ...props.states?.[phase] };
  const icon = errorLevel === "L" ? undefined : imageSource(props.icon);
  const code = {
    size, value, icon, errorLevel, bordered: false, boostLevel: props.boostLevel ?? true,
    color: isHexColor6(props.color) ? props.color : "#10294d",
    bgColor: isHexColor6(props.bgColor) ? props.bgColor : "#ffffff",
    marginSize: Math.round(clampFinite(props.marginSize, 0, 16, 4)),
    iconSize: Math.round(clampFinite(props.iconSize, 8, size * 0.22, size * 0.16)),
    style: { padding: 0, borderRadius: 0 },
  };
  async function save(format: "png" | "svg") {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    try {
      await exportQR(svg, format, filename);
      setFeedback("已生成 " + format.toUpperCase());
    } catch {
      setFeedback("导出失败，请检查图标跨域设置或更换本地图片");
    }
  }
  return <div className={css.root} style={appearanceStyle(props)} data-qr-status={phase}>
    <div className={css.codeBlock}>
      {active && <div ref={ref} className={css.matrix} style={{ width: size, borderWidth: bordered ? 1 : 0 }} aria-label={label}>
        <AntCode {...code} type={type} aria-label={label} />
        {type === "canvas" && tools && <div hidden><AntCode {...code} type="svg" /></div>}
      </div>}
      {(!active || caption) && <div role="status" className={active ? css.caption : css.notice}
        style={active ? undefined : { width: Math.max(size, 156), minHeight: size }}>
        <span style={{ color: cfg.color }} className={phase === "pending" ? css.spin : undefined}>
          <Mark icon={cfg.icon} image={cfg.image} size={clampFinite(cfg.size, 12, 64, 32)} />
        </span>
        <strong>{phase === "empty" && problem === "long" ? "二维码内容过长" : cfg.title}</strong>
        <small>{phase === "empty" && problem === "long" ? "请缩短内容或调整纠错等级" : cfg.description}</small>
        {cfg.show && onRefresh && <button className={css.btn} type="button" onClick={() => onRefresh(phase)}>
          <Mark icon={cfg.actionIcon} image={cfg.actionImage} />{cfg.action || "刷新"}
        </button>}
      </div>}
      {active && tools && <>
        <div className={css.row}>
          <button type="button" className={css.btn} onClick={() => void save(tools === "svg" ? "svg" : "png")}>
            <Mark icon="download" />{tools === true ? "保存 PNG" : "保存二维码"}
          </button>
          {tools === true && <button type="button" className={css.secondary} onClick={() => void save("svg")}>SVG</button>}
          <button type="button" className={css.secondary} onClick={async () =>
            setFeedback(await copyText(value) ? "已复制" : "复制失败，请手动复制：" + value)}>
            <Mark icon="copy" />{value.startsWith("http") ? "复制链接" : "复制内容"}
          </button>
        </div>
        {feedback && <small role="status">{feedback}</small>}
      </>}
    </div>
  </div>;
}
