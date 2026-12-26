import type { Language } from "../../shared/language/locales";
import { Mark, Result, type Word } from "./Parts";
import { useTranslation } from "./useTranslation";
import type { TextTranslatorProps, TranslationItem } from "./types";
import css from "./translator.module.css";

export function Passage({ props, item, to, t, visible, toggle }: {
  props: TextTranslatorProps; item: TranslationItem; to: Language; t: Word; visible: boolean; toggle: () => void;
}) {
  const query = useTranslation(props, { text: item.text, to, from: item.from ?? props.from ?? "auto",
    tone: props.tone ?? "natural" }, visible);
  return <div className={css.passage}>
    {item.label && <b><span className={css.avatar}>{Array.from(item.label)[0]}</span>{item.label}</b>}
    <div>{item.text}</div>
    {visible && <div className={css.inset} lang={to}>
      <Result {...query} text={query.result?.text} retry={query.translate} t={t} /></div>}
    <button type="button" className={css.link} onClick={toggle}>
      <Mark name="languages" size={15} />{t(visible ? "收起译文" : "显示译文")}</button>
  </div>;
}
