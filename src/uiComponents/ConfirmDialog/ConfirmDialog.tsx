import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, Ref } from "react";
import { Modal } from "antd";
import { CloseOutlined, ExclamationCircleOutlined, LoadingOutlined } from "@ant-design/icons";
import { useRequest } from "../../shared/network/context";
import { createRecordId } from "../../shared/records/createRecordId";
import { networkError } from "../../utils/network/request";
import { gateReady, normalizeResult, reasonMinimum, waitSeconds } from "./model";
import type { ConfirmDialogProps, ConfirmOperation, ConfirmPhase, ConfirmResult } from "./model";
import styles from "./ConfirmDialog.module.css";

type Dismiss = () => void;
const bounded = (v: number | undefined, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

function colors(hex = "") {
  const accent = /^#[a-f\d]{6}$/i.test(hex) ? hex : "#206ce7";
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(accent.slice(i, i + 2), 16) / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return { "--cd-accent": accent, "--cd-ink": r * .2126 + g * .7152 + b * .0722 > .179 ? "#101828" : "#fff" };
}

function Session({ props, dismissRef }: { props: ConfirmDialogProps; dismissRef: Ref<Dismiss> }) {
  const { gate, onCheck, onConfirm, onSuccess, onCancel, onPhaseChange, scopeKey, extraAction } = props;
  const run = useRequest();
  const id = useId();
  const active = useRef<AbortController | null>(null);
  const operation = useRef<ConfirmOperation | null>(null);
  const [phase, setPhase] = useState<ConfirmPhase>("idle");
  const [message, setMessage] = useState("");
  const busy = phase === "submitting" || phase === "checking";
  const unresolved = phase === "unknown";
  const locked = busy || unresolved || phase === "success";
  const canDismiss = !locked || (unresolved && !onCheck);
  const duration = waitSeconds(gate);
  const scope = JSON.stringify([scopeKey, gate?.type, gate?.type === "phrase" && gate.phrase, duration]);
  const [lastScope, setScope] = useState(scope);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState(false);
  const [remaining, setRemaining] = useState(duration);
  if (scope !== lastScope && !locked) {
    setScope(scope);
    setInput("");
    setChecked(false);
    setRemaining(duration);
  }

  useEffect(() => {
    if (!remaining) return;
    const timer = window.setTimeout(() => setRemaining(n => Math.max(0, n - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining, lastScope]);
  useLayoutEffect(() => () => active.current?.abort(), []);
  useLayoutEffect(() => {
    // React Activity 隐藏后会清理副作用并保留状态。重新显示时只能核对被打断的写入。
    if (!busy || !active.current?.signal.aborted) return;
    active.current = null;
    setMessage("请求已中断，操作结果尚未确认。");
    setPhase("unknown");
    onPhaseChange?.("unknown");
  }, [busy, onPhaseChange]);

  function dismiss() {
    if (canDismiss && !active.current) onCancel(operation.current ?? undefined);
  }
  useImperativeHandle(dismissRef, () => dismiss);
  const ready = unresolved ? !!onCheck
    : !locked && !props.disabled && gateReady(gate, input, checked, remaining);

  function transition(next: ConfirmPhase) {
    setPhase(next);
    onPhaseChange?.(next);
  }

  async function submit() {
    if (!ready || active.current) return;
    const task = unresolved ? onCheck : onConfirm;
    if (!task) return;
    const current = operation.current ?? {
      operationId: createRecordId(),
      reason: gate?.type === "reason" ? input.trim() : undefined,
    };
    operation.current = current;
    const request = new AbortController();
    active.current = request;
    transition(unresolved ? "checking" : "submitting");
    setMessage("");
    let result: ConfirmResult;
    let started = false;
    try {
      const response = await run(unresolved ? "核对确认结果" : "提交确认操作", signal => {
        started = true;
        return task({ ...current, signal });
      }, { signal: request.signal, timeoutMs: props.timeoutMs, read: unresolved });
      result = normalizeResult(response);
    } catch (error) {
      if (request.signal.aborted) return;
      const failure = networkError(error);
      result = !started && !unresolved
        ? { status: "failed", message: "请求未发出。" + (failure?.message ?? "请稍后重试。") }
        : { status: "unknown", message: failure?.code === "timeout" ? "请求超时，操作结果尚未确认。" : undefined };
    }
    if (request.signal.aborted) return;
    if (result.status === "success") {
      transition("success");
      onSuccess(current);
      return;
    }
    active.current = null;
    if (result.status === "failed") operation.current = null;
    setMessage(result.message || "暂时无法确认操作结果。");
    transition(result.status);
  }

  const cancel = <button type="button" disabled={!canDismiss} onClick={dismiss}>
    {unresolved && !onCheck ? "关闭并稍后核对" : props.cancelText ?? "取消"}
  </button>;
  const confirm = <button type="button" className={styles.primary} disabled={!ready} onClick={submit}>
    {busy && <LoadingOutlined />}
    {phase === "checking" ? "正在核对" : phase === "submitting" ? props.submittingText ?? "正在提交"
      : unresolved ? "核对结果" : phase === "failed" ? props.retryText ?? "重新提交" : phase === "success" ? "已完成" : props.confirmText ?? "确认"}
    {remaining > 0 && !locked && " (" + remaining + "s)"}
  </button>;
  const phraseMismatch = gate?.type === "phrase" && !!input && !gate.phrase.trim().startsWith(input.trim());
  const sheet = props.layout === "sheet";
  const style = {
    ...colors(props.accent),
    "--cd-radius": bounded(props.radius, sheet ? 22 : 17, 0, 40) + "px",
    colorScheme: props.theme === "auto" || !props.theme ? "inherit" : props.theme,
  } as CSSProperties;

  return <section className={styles.card} data-sheet={sheet} style={style} aria-busy={busy}
    role={props.inline ? "dialog" : undefined} aria-labelledby={id + "-title"} aria-describedby={props.description ? id + "-desc" : undefined}>
    <header className={styles.heading}>
      {props.icon !== null && <span className={styles.emblem} data-round={props.roundIcon}>
        {props.icon ?? <ExclamationCircleOutlined />}
      </span>}
      <h2 id={id + "-title"}>{props.title}</h2>
      {props.showClose !== false && <button type="button" aria-label="关闭弹窗" className={styles.close}
        disabled={!canDismiss} onClick={dismiss}>{props.closeIcon ?? <CloseOutlined />}</button>}
    </header>
    {props.description && <div id={id + "-desc"} className={styles.description}>{props.description}</div>}
    <div className={styles.content} inert={locked}>
      {props.children}
      {gate?.type === "check" && <label className={styles.check}>
        <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} />{gate.label}
      </label>}
      {gate?.type === "phrase" && <div className={styles.field}>
        <label htmlFor={id}>{gate.label ?? <>请输入「<b>{gate.phrase}</b>」以确认</>}</label>
        <input id={id} autoComplete="off" placeholder="输入上方指定文字" value={input}
          aria-invalid={phraseMismatch} onChange={e => setInput(e.target.value)} />
        {phraseMismatch && <span className={styles.error} role="alert">文字不一致，请核对后输入。</span>}
      </div>}
      {gate?.type === "reason" && <div className={styles.field}>
        <label htmlFor={id}>{gate.label ?? "操作理由"} · 至少 {reasonMinimum(gate.minimum)} 字
          <small>{input.length} / 120</small></label>
        <textarea id={id} rows={3} maxLength={120} placeholder="填写具体原因" value={input}
          onChange={e => setInput(e.target.value)} />
        {!!gate.suggestions?.length && <div className={styles.chips}>{gate.suggestions.map((item, index) =>
          <button type="button" key={index} onClick={() => setInput(item.value.slice(0, 120))}>{item.label}</button>)}</div>}
      </div>}
    </div>
    {message && <div className={styles.notice} role="alert">
      {phase === "failed" && props.failureTitle && <strong>{props.failureTitle}</strong>}
      {message}
      {unresolved && (onCheck ? " 请先核对结果，避免重复提交。" : " 请联系业务方核对结果，避免重复提交。")}
    </div>}
    <footer className={styles.actions}>
      {extraAction && <button type="button" className={styles.extra} disabled={locked}
        onClick={() => { if (!active.current) extraAction.onClick(); }}>{extraAction.label}</button>}
      {sheet || props.primaryFirst ? <>{confirm}{cancel}</> : <>{cancel}{confirm}</>}
    </footer>
  </section>;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const dismiss = useRef<Dismiss>(null);
  const sheet = props.layout === "sheet";
  const width = bounded(props.width, 442, 280, 960);
  const content = props.open && <Session props={props} dismissRef={dismiss} />;
  const mask = props.mask !== false;
  if (props.inline) return props.open && <div className={styles.veil} data-mask={mask} data-sheet={sheet}
    onKeyDown={event => {
      if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) dismiss.current?.();
    }}
    onClick={event => { if (mask && props.maskClosable && event.target === event.currentTarget) dismiss.current?.(); }}>
    <div style={{ width, maxWidth: "100%" }}>{content}</div>
  </div>;

  return <Modal open={props.open} centered={!sheet} footer={null} closable={false} destroyOnHidden
    title={typeof props.title === "string" ? props.title : "操作确认"}
    width={width} mask={mask ? { closable: !!props.maskClosable } : false} onCancel={() => dismiss.current?.()}
    classNames={{ header: styles.srOnly, wrapper: sheet ? styles.bottom : undefined }}
    styles={{ container: { padding: 0, background: "transparent", boxShadow: "none" } }}
    style={sheet ? { top: 0, paddingBottom: 0, margin: "0 auto", maxWidth: "100%" } : undefined}>
    {content}
  </Modal>;
}
