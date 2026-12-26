import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import { languageNames, languageTags, normalizeLanguage, supportedLanguages, type Language, type LanguageChoice } from "../../shared/language/locales";
import { copyText } from "../../utils/copyText/copyText";
import type { TranslationIssue } from "./types";
import css from "./translator.module.css";

export type Word = (key: string) => string;
export function Mark({ name, size = 17 }: { name: CommonIconName; size?: number }) {
  return <IconGlyph name={name} size={size} color="currentColor" />;
}

export function Lang({ value, change, auto, label, t }: {
  value: LanguageChoice; change: (v: LanguageChoice) => void; auto?: boolean; label: string; t: Word;
}) {
  return <label className={css.lang}>
    <select aria-label={label} value={value} onChange={e => change(normalizeLanguage(e.target.value) ?? "auto")}>
      {auto && <option value="auto">{t("自动识别")}</option>}
      {supportedLanguages.map(lang => <option key={lang} value={lang}>{languageNames[lang]}</option>)}
    </select>
    <Mark name="chevron-down" size={14} />
  </label>;
}

export function Copy({ text, t, label = "复制", compact = false }: {
  text: string; t: Word; label?: string; compact?: boolean;
}) {
  const [feedback, set] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return <span className={css.copy}>
    <button type="button" className={compact ? css.icon : css.copyButton} aria-label={t(label)}
      disabled={!text} onClick={async () => {
        const ok = await copyText(text);
        set(ok ? "已复制" : "请手动复制");
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => set(""), ok ? 1700 : 12000);
      }}>
      <Mark name={feedback === "已复制" ? "check" : "copy"} />{!compact && t(label)}
    </button>
    {feedback && <span className={css.tip} role="status">{t(feedback)}
      {feedback === "请手动复制" && <textarea aria-label={t("请手动复制")} readOnly value={text} onFocus={e => e.target.select()} />}</span>}
  </span>;
}

export function Speak({ text, lang, t }: { text: string; lang?: Language; t: Word }) {
  const active = useRef<SpeechSynthesisUtterance | null>(null);
  const [warning, warn] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    warn(false);
    setReading(false);
    return () => {
      if (active.current) {
        active.current.onend = active.current.onerror = null;
        speechSynthesis.cancel();
        active.current = null;
      }
    };
  }, [text, lang]);
  function play() {
    const speech = globalThis.speechSynthesis;
    if (active.current) { speech.cancel(); active.current = null; setReading(false); return; }
    const voice = speech?.getVoices().find(item => item.localService && normalizeLanguage(item.lang) === lang);
    if (!voice || !lang) { warn(true); return; }
    const job = new SpeechSynthesisUtterance(text);
    job.lang = languageTags[lang];
    job.voice = voice;
    job.onend = () => { if (active.current === job) { active.current = null; setReading(false); } };
    job.onerror = e => { if (active.current === job) { active.current = null; setReading(false); warn(e.error !== "canceled"); } };
    active.current = job;
    warn(false);
    setReading(true);
    speech.speak(job);
  }
  return <span className={css.copy}><button type="button" className={css.icon} disabled={!text} aria-label={t("朗读")}
    aria-pressed={reading} onClick={play} onBlur={() => warn(false)}><Mark name={reading ? "stop" : "speaker"} /></button>
    {warning && <span className={css.tip} role="status">{t("无可用的本地语音")}</span>}
  </span>;
}

const labels: Record<TranslationIssue, string> = {
  offline: "网络已断开", timeout: "请求超时", server: "翻译服务异常", empty: "空数据", quota: "翻译额度已用完",
  unsupported: "当前环境或语言暂不支持", unknown: "请手动选择原文语言", same: "原文与目标语言相同",
  demo: "暂无此例句，请试用示例或手动填写译文。",
};

export function Result({ text, loading, issue, retry, cancel, t, children }: {
  text?: string; loading?: boolean; issue?: TranslationIssue; retry: () => void; cancel?: () => void; t: Word; children?: ReactNode;
}) {
  if (text) return <span className={css.translation}>{text}</span>;
  return <span className={css.note}>
    {loading && <span className={css.spin}><Mark name="refresh" /></span>}
    {t(loading ? "翻译中…" : issue ? labels[issue] : "等待翻译")}
    {issue && !["demo", "same", "unknown"].includes(issue) &&
      <button type="button" className={css.link} onClick={retry}>{t("重试")}</button>}
    {loading && cancel && <button type="button" className={css.link} onClick={cancel}>{t("取消")}</button>}
    {children}
  </span>;
}
