import { useEffect, useRef, useState } from "react";
import { languageNames, languageTags, type LanguageChoice } from "../../shared/language/locales";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { Copy, Lang, Mark, Result, Speak, type Word } from "./Parts";
import { browserTranslation, demoTranslation, detectTextLanguage } from "./source";
import { examples } from "./phrases";
import { useTranslation } from "./useTranslation";
import type { TranslationRequest, TranslationResult, TranslatorProps } from "./types";
import css from "./translator.module.css";

type RecordItem = TranslationRequest & { result: TranslationResult };
const tones = ["natural", "formal", "casual"] as const;
const samples = [
  { label: "问路", text: examples[0][0], to: "en", pair: "中 → EN" },
  { label: "工作", text: examples[3][1], to: "zh", pair: "EN → 中" },
  { label: "问候", text: examples[6][0], to: "ja", pair: "中 → 日" },
] as const;
function same(a: RecordItem, b: RecordItem) {
  return a.text === b.text && a.to === b.to && a.result.text === b.result.text;
}
export function Editor({ props, t }: { props: TranslatorProps; t: Word }) {
  const max = Math.floor(clampFinite(props.maxLength, 1, 20000, 2000));
  const [draft, setDraft] = useState({
    defaultText: props.defaultText ?? "", from: props.from ?? "auto", to: props.to ?? "en",
    tone: props.tone ?? "natural", autoTranslate: props.autoTranslate ?? true,
  });
  const [fixed, setFixed] = useState<TranslationResult>();
  const [editing, edit] = useState<string>();
  const [panel, setPanel] = useState("");
  const [history, setHistory] = useState<RecordItem[]>([]);
  const [stars, setStars] = useState<RecordItem[]>([]);
  const { from, to, tone, autoTranslate } = draft;
  const text = draft.defaultText.slice(0, max);
  const detected = from === "auto" ? detectTextLanguage(text) : from;
  const request = { text, from, to, tone };
  const query = useTranslation({ ...props, onTranslate: (input, result) => {
    record({ ...input, result });
    props.onTranslate?.(input, result);
  } }, request, autoTranslate && !fixed);
  const result = fixed ?? query.result;
  const output = result?.text ?? "";
  const entry = result && { ...request, result };
  const pinned = entry && stars.some(r => same(r, entry));
  const source = result?.detected ?? detected;
  const library = panel === "历史" ? history : stars;
  const browser = props.source === browserTranslation;

  const previous = useRef(props);
  useEffect(() => {
    const old = previous.current;
    previous.current = props;
    const next = {
      defaultText: props.defaultText !== old.defaultText ? props.defaultText ?? "" : draft.defaultText,
      from: props.from !== old.from ? props.from ?? "auto" : from,
      to: props.to !== old.to ? props.to ?? "en" : to,
      tone: props.tone !== old.tone ? props.tone ?? "natural" : tone,
      autoTranslate: props.autoTranslate !== old.autoTranslate ? props.autoTranslate ?? true : autoTranslate,
    };
    if (next.defaultText !== draft.defaultText || next.from !== from || next.to !== to || next.tone !== tone ||
        next.autoTranslate !== autoTranslate || props.source !== old.source || props.maxLength !== old.maxLength) {
      setDraft(next);
      setFixed(undefined);
      edit(undefined);
    }
  }, [props, draft, from, to, tone, autoTranslate]);
  function record(item: RecordItem) {
    if (props.showHistory !== false) setHistory(old => [item, ...old.filter(r => !same(r, item))].slice(0, 10));
  }
  function change(patch: Partial<typeof draft>, translated?: TranslationResult) {
    if (!translated && Object.entries(patch).every(([k, v]) => draft[k as keyof typeof draft] === v)) return;
    query.clear();
    edit(undefined);
    setFixed(translated);
    setDraft(current => ({ ...current, ...patch }));
    props.onSettingsChange?.(patch);
  }
  function input(next: string) {
    const auto = from === "auto" && detectTextLanguage(next) === to;
    change({ defaultText: next, ...(auto ? { to: to === "zh" ? "en" : "zh" } : {}) });
  }
  function translate() {
    if (!text.trim() || query.loading || editing !== undefined) return;
    edit(undefined);
    setFixed(undefined);
    if (!fixed || !autoTranslate) void query.translate();
  }
  function swap() {
    if (!source || !output || output.length > max) return;
    change({ defaultText: output, from: to, to: source, tone: "natural" }, { text, detected: to });
  }
  function finish() {
    if (!editing?.trim()) return;
    const edited = { text: editing.trim(), detected: source };
    setFixed(edited);
    edit(undefined);
    record({ ...request, result: edited });
    props.onTranslate?.(request, edited);
  }
  return <>
    <header className={css.head}><div className={css.row}><span className={css.brand} aria-hidden="true"><b>文</b><b>A</b></span>
      <h2>{t("文本翻译")}</h2></div>
      {props.showHistory !== false && <div className={css.row}>
        {["历史", "收藏"].map((label, i) => <button key={label} type="button" aria-expanded={panel === label}
          className={css.ghost} onClick={() => setPanel(panel === label ? "" : label)}>
          <Mark name={i ? "star" : "history"} />{t(label)}</button>)}
      </div>}
    </header>
    {panel && props.showHistory !== false && <div className={css.library}>
      {!library.length && <small>{t("暂无记录")}</small>}
      {library.map((item, i) => <button key={i} type="button" onClick={() => {
        change({ from: item.from, to: item.to, defaultText: item.text, tone: item.tone }, item.result); setPanel("");
      }}><small>{item.text.slice(0, 60)} → {languageNames[item.to]}</small>{item.result.text.slice(0, 100)}</button>)}
      {!!library.length && <button type="button" className={css.link} onClick={() => panel === "历史" ? setHistory([]) : setStars([])}>{t("清空")}</button>}
    </div>}
    <div className={css.pair}>
      <Lang value={from} label={t("原文")} auto t={t} change={(next: LanguageChoice) =>
        change({ from: next, ...(next === to ? { to: next === "zh" ? "en" : "zh" } : {}) })} />
      <button type="button" className={css.swap} onClick={swap} disabled={!source || !output || output.length > max}
        aria-label={t("交换语言")}><Mark name="swap" size={20} /></button>
      <Lang value={to} label={t("译文")} t={t} change={next => { if (next !== "auto") change({ to: next }); }} />
    </div>
    <div className={css.fields}>
      <div className={css.block}>
        <div className={css.line}><small>{t("原文")}{source && " · " + languageNames[source]}</small>
          <button type="button" className={css.icon} aria-label={t("清空")} disabled={!text} onClick={() => input("")}><Mark name="close" /></button></div>
        <textarea aria-label={t("原文")} lang={source && languageTags[source]} placeholder={t("输入或粘贴要翻译的文本")} value={text}
          maxLength={max} onChange={e => input(e.target.value)} onKeyDown={e => {
            if (!e.nativeEvent.isComposing && (e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); translate(); }
          }} />
        <div className={css.line}><div className={css.row}>
          {props.showSpeech !== false && <Speak text={text} lang={source} t={t} />}
          <Copy text={text} compact t={t} /></div><small>{text.length} / {max}</small></div>
      </div>
      <div className={css.block + " " + css.target}>
        <div className={css.line}>
          {browser ? <small>{t("浏览器翻译")}</small> : <div className={css.tones}>{tones.map((value, i) =>
            <button type="button" key={value} aria-pressed={tone === value} onClick={() => change({ tone: value })}>
              {t(["自然", "正式", "口语"][i])}</button>)}</div>}
          {props.showHistory !== false && <button type="button" aria-label={t("收藏")} className={css.icon} aria-pressed={!!pinned}
            disabled={!entry || editing !== undefined} onClick={() => {
              if (entry) setStars(old => pinned ? old.filter(r => !same(r, entry)) : [entry, ...old].slice(0, 30));
            }}><Mark name={pinned ? "star-filled" : "star"} /></button>}
        </div>
        {editing === undefined ? <div className={css.output} aria-live="polite" lang={languageTags[to]}>
          <Result {...query} text={output} t={t} retry={translate} cancel={query.clear} />
        </div> : <textarea autoFocus aria-label={t("编辑译文")} value={editing} maxLength={max * 3} onChange={e => edit(e.target.value)} />}
        <div className={css.line}>
          {editing === undefined ? <>
            <div className={css.row}>
              {props.showSpeech !== false && <Speak text={output} lang={to} t={t} />}
              <button type="button" className={css.icon} aria-label={t("编辑译文")} disabled={!text.trim() || query.loading}
                onClick={() => edit(output)}><Mark name="edit" /></button>
            </div><Copy label="复制译文" text={output} t={t} />
          </> : <><button type="button" className={css.ghost} onClick={() => edit(undefined)}>{t("取消")}</button>
            <button type="button" className={css.copyButton} onClick={finish} disabled={!editing.trim()}>{t("完成")}</button></>}
        </div>
      </div>
    </div>
    <div className={css.bottom}>
      <label className={css.row}><input type="checkbox" role="switch" checked={autoTranslate}
        onChange={e => change({ autoTranslate: e.target.checked }, result)} />{t("自动翻译")}</label>
      <small>Ctrl + Enter</small>
      <button className={css.primary} type="button" disabled={!text.trim() || query.loading || editing !== undefined} onClick={translate}>
        <Mark name="languages" />{t(query.loading ? "翻译中…" : "翻译")}</button>
    </div>
    {props.showSamples !== false && <div className={css.samples}>{samples.map(sample =>
      <button key={sample.label} type="button" onClick={() => {
        change({ defaultText: sample.text.slice(0, max), to: sample.to, from: "auto", tone: "natural" });
      }}>{sample.pair} · {t(sample.label)}</button>)}</div>}
    {(!props.source || props.source === demoTranslation || browser) && <footer className={css.foot}>
      <Mark name="shield-check" size={15} />{t(browser ? "浏览器翻译" : "本地示例 · 不上传原文")}</footer>}
  </>;
}
