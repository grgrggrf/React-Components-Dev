import { useEffect, useEffectEvent, useState } from "react";
import { formatDuration } from "../../utils/formatDuration/formatDuration";
import { appearanceStyle, Mark, QRCode } from "./QRCode";
import { coastArt, svgImage } from "./art";
import type { QRAppearance, QRStatus } from "./model";
import type { QRSessionConfig, QRSnapshot, QRSource } from "./session";
import { useSession } from "./useSession";
import css from "./qr.module.css";

const sunset = svgImage(coastArt("sunset", true));
export interface QRSessionProps {
  config: QRSessionConfig;
  source: QRSource;
  appearance?: QRAppearance;
  simulate?: boolean;
  pollMs?: number;
  timeoutMs?: number;
  onChange?: (snapshot: QRSnapshot) => void;
  onLockChange?: (locked: boolean) => void;
}

export function QRSession({ config, source, appearance = {}, simulate, pollMs, timeoutMs, onChange, onLockChange }: QRSessionProps) {
  const { data, status, remaining, busy, act } = useSession({ kind: config.kind, source, pollMs, timeoutMs });
  const [repeatedId, setRepeatedId] = useState<string>();
  const repeat = !!data && repeatedId === data.id;
  const ticket = config.kind === "ticket";
  const login = config.kind === "login";
  const pay = config.kind === "payment";
  const unknown = status === "unknown" || (status === "expired" && data?.status === "scanned" && pay);
  const locked = (busy && !!data) || unknown || status === "scanned";
  const lockChanged = useEffectEvent((value: boolean) => onLockChange?.(value));
  const changed = useEffectEvent((value: QRSnapshot) => onChange?.(value));
  useEffect(() => { lockChanged(locked); }, [locked]);
  useEffect(() => { if (data) changed(data); }, [data]);

  const result = ticket ? "已核销" : login ? "登录成功" : "支付成功";
  const phase: QRStatus = unknown ? "timeout" : status === "blocked" || status === "cancelled" ? "expired" :
    status === "failed" ? "server" : status;
  const title = unknown ? "等待核对" : status === "done" ? result :
    status === "cancelled" ? (login ? "登录已取消" : "支付已取消") :
    status === "blocked" ? data?.message : status === "expired" && ticket ? "门票已过期" :
    status === "failed" ? "操作未完成" : undefined;
  const detail = unknown ? data?.message || "请先查询原订单" : status === "blocked" ? "暂不可使用" :
    status === "scanned" ? "请在手机上确认" + (login ? "登录" : "付款") :
    status === "failed" || status === "done" ? data?.message : status === "cancelled" ? "本次操作已取消" : undefined;
  const custom = appearance.states?.[phase];
  const renew = !unknown && !["ready", "done", "scanned", "pending", "blocked"].includes(status);
  const code = <QRCode {...appearance} value={data?.value} status={phase} label={ticket ? "入场码" : login ? "登录二维码" : "付款码"}
    states={{ ...appearance.states, [phase]: {
      ...(title && { title }), ...(detail && { description: detail }),
      ...(renew && { show: true, action: "重新获取" }), ...custom,
    } }}
    onRefresh={renew && !busy ? () => void act("refresh") : undefined} />;
  return <section className={css.root} style={appearanceStyle(appearance)} aria-label={ticket ? "电子门票" : login ? "扫码登录" : "扫码收银台"}>
    <div className={css.pair}>
      <div className={css.paper}>
        {config.kind === "ticket" ? <>
          <div className={css.event} style={{ backgroundImage: 'url("' + sunset + '")' }}>
            {config.organizer && <small>{config.organizer}</small>}<h2>{config.title}</h2>
            <span>{config.date}</span><span>{config.venue}</span>
          </div>
          <div className={css.stub}>{config.category} · {data?.id}</div>
        </> : config.kind === "payment" ? <>
          <small>{simulate ? "演示订单 · 不会扣款" : "扫码收银台"}</small>
          <h3>{config.title}</h3><strong className={css.price}>¥ {config.amount.toFixed(2)}</strong>
          <small>{config.method} · {data?.id}</small>
        </> : <>
          <div className={css.row}><Mark icon="qr-code" size={23} />{config.title}</div>
          <h2>扫码登录</h2>
        </>}
        {code}
        {status === "ready" && <small>{config.kind === "ticket" ? config.tip : login ? "请使用手机扫码登录" : "请使用" + config.method + "扫码"}</small>}
        {remaining !== undefined && remaining > 0 && <small>剩余 {formatDuration(remaining, { format: "mm:ss" })}</small>}
        {(unknown || (!simulate && (status === "scanned" || status === "ready"))) &&
          <button type="button" disabled={busy} className={css.btn} onClick={() => void act("check")}>
            {busy ? "核对中…" : ticket ? "核对核销记录" : pay ? "核对支付结果" : "查询登录结果"}
          </button>}
      </div>
      {simulate && <aside className={login ? css.phone : css.operator} aria-live="polite">
        <small>{ticket ? "现场验票 · " + config.gate : login ? "9:41　　手机端" : "手机端 · 支付模拟"}</small>
        <span className={css.badge}><Mark icon={ticket ? "scan-line" : login ? "smartphone" : "credit-card"} size={30} /></span>
        {busy ? <strong>正在处理…</strong> : unknown ? <>
          <h3>暂未收到结果</h3><small>请核对原记录，避免重复{ticket ? "放行" : pay ? "付款" : "授权"}</small>
        </> : status === "ready" ? <>
          <h3>{ticket ? "等待验票" : "扫一扫"}</h3>
          <button type="button" className={css.btn} onClick={() => void act("scan")}>{ticket ? "扫码核销" : "模拟扫码"}</button>
        </> : status === "scanned" ? <>
          <h3>{login ? "确认是本人操作？" : "确认付款？"}</h3>
          <small>{config.kind === "payment" ? "¥ " + config.amount.toFixed(2) : "Chrome · Windows"}</small>
          <button type="button" className={css.btn} onClick={() => void act("confirm")}>{login ? "确认登录" : "确认付款"}</button>
          <button type="button" className={css.secondary} onClick={() => void act("cancel")}>{login ? "取消登录" : "取消付款"}</button>
        </> : status === "done" ? <>
          <h3>{ticket && repeat ? "请勿重复入场" : result}</h3><small>{data?.message}</small>
          {ticket ? <button type="button" className={css.secondary} onClick={() => { setRepeatedId(data?.id); void act("check"); }}>
            {repeat ? "再次核对原记录" : "模拟再次扫码"}</button> :
            <button type="button" className={css.secondary} onClick={() => void act("refresh")}>{login ? "退出演示" : "新建模拟订单"}</button>}
        </> : <><strong>{title || "当前二维码不可用"}</strong><small>{detail || "请重新获取二维码"}</small></>}
      </aside>}
    </div>
  </section>;
}
