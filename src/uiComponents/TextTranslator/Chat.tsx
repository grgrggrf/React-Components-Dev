import { useEffect, useRef, useState } from "react";
import { useRequest } from "../../shared/network/context";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { Passage } from "./Passage";
import type { Scene } from "./TextTranslator";
import { Result } from "./Parts";
import { useTranslation } from "./useTranslation";
import css from "./translator.module.css";

export function Chat({ items, props, to, t }: Scene) {
  const [visible, show] = useState(props.autoTranslate !== false);
  const [text, set] = useState(props.defaultText ?? "");
  const [edited, edit] = useState<{ to: string; text: string }>();
  const [sent, confirm] = useState("");
  const [status, update] = useState<"idle" | "pending" | "unknown">("idle");
  const run = useRequest();
  const sending = useRef<AbortController | null>(null);
  const [pending, remember] = useState("");
  useEffect(() => () => sending.current?.abort(), []);
  const max = clampFinite(props.maxLength ?? 2000, 1, 20000, 2000);
  const request = { text: text.slice(0, max), from: props.from ?? "zh", to, tone: props.tone ?? "natural" };
  const query = useTranslation(props, request, props.autoTranslate !== false);
  const manual = edited?.to === to ? edited.text : undefined;
  const translation = manual ?? query.result?.text ?? "";
  function draft(next: string) {
    if (text === next) return;
    set(next); edit(undefined); query.clear();
    props.onSettingsChange?.({ defaultText: next });
  }
  function resolveSend(delivered: boolean, value: string) {
    remember("");
    update("idle");
    if (delivered) {
      confirm(value);
      draft("");
    }
  }
  async function send() {
    if (sending.current || status !== "idle" || !translation.trim() || !request.text.trim()) return;
    const controller = new AbortController();
    sending.current = controller;
    update("pending");
    remember(translation);
    try {
      // 回执丢失时服务端可能已收件。写操作不自动重试，由用户核对。
      await run("发送译文", signal => props.onSend?.({ ...request, translation }, signal), {
        signal: controller.signal, timeoutMs: clampFinite(props.timeoutMs, 100, 180000, 30000),
      });
    } catch {
      // Activity 隐藏会中止等待，但保留组件状态。再次显示时也要允许核对。
      update("unknown");
      return;
    } finally {
      sending.current = null;
    }
    resolveSend(true, translation);
  }
  const input = items[0];
  return <>
    <Passage item={input} props={props} t={t} to={props.from === "auto" ? "zh" : props.from ?? "zh"}
      visible={visible} toggle={() => show(!visible)} />
    {sent && <div className={css.sent} role="status">{sent}</div>}
    <fieldset disabled={status !== "idle"} className={css.composer}>
      {!!props.replies?.length && <small>{t("快捷回复")}</small>}
      <div className={css.samples}>{props.replies?.map(reply =>
        <button type="button" key={reply} onClick={() => draft(reply)}>{reply}</button>)}</div>
      <textarea aria-label={t("原文")} value={request.text} maxLength={max} onChange={e => draft(e.target.value)} />
      <div className={css.line}><b>{t("发送前预览")}</b>
        <button type="button" disabled={query.loading || !text.trim()} className={css.link}
          onClick={() => { edit(undefined); void query.translate(); }}>{t("翻译")}</button></div>
      {!translation && manual === undefined && <Result {...query} t={t} retry={query.translate} />}
      <textarea aria-label={t("编辑译文")} value={translation} lang={to} disabled={!text.trim()} maxLength={max * 3}
        onChange={e => edit({ to, text: e.target.value })} />
      <div className={css.line}>{!props.onSend && <small>{t("模拟会话 · 仅在本地显示")}</small>}
      <button type="button" className={css.primary} disabled={!translation.trim() || !request.text.trim()} onClick={send}>
        {t(status === "pending" ? "发送中…" : props.onSend ? "发送" : "模拟发送")}</button></div>
    </fieldset>
    {status === "unknown" && <div role="alert">{t("结果未知，请先核对会话")}
      <div className={css.inset}>{pending}</div>
      <button type="button" className={css.link} onClick={() => resolveSend(true, pending)}>{t("已核对，已发送")}</button>
      <button type="button" className={css.link} onClick={() => resolveSend(false, pending)}>{t("已核对，未发送")}</button></div>}
  </>;
}
