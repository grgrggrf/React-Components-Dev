import { useState, type CSSProperties } from "react";
import { useWords } from "../../shared/language/context";
import type { Language } from "../../shared/language/locales";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { isHexColor6 } from "../../utils/isHexColor6/isHexColor6";
import { Editor } from "./Editor";
import { Lang, Mark, type Word } from "./Parts";
import { Chat } from "./Chat";
import { Subtitles } from "./Subtitles";
import { Passage } from "./Passage";
import { words } from "./words";
import type { TextTranslatorProps, TranslationItem } from "./types";
import css from "./translator.module.css";

export type Scene = { props: TextTranslatorProps; items: readonly TranslationItem[]; to: Language; t: Word };

function Passages({ props, items, to, t }: Scene) {
  const [overrides, set] = useState<Record<string, boolean>>({});
  const visible = (id: string) => overrides[id] ?? props.autoTranslate ?? props.variant !== "comments";
  const all = items.every(item => visible(item.id));
  return <>
    <button type="button" className={css.ghost} onClick={() => set(Object.fromEntries(items.map(i => [i.id, !all])))}>
      {t(all ? "全部收起" : "全部翻译")}</button>
    {items.map(item => <Passage key={item.id} {...{ props, item, to, t }} visible={visible(item.id)}
      toggle={() => set({ ...overrides, [item.id]: !visible(item.id) })} />)}
  </>;
}

function Content({ props, t }: { props: TextTranslatorProps; t: Word }) {
  const [selection, select] = useState({ initial: props.to, target: props.to ?? "zh" });
  const target = selection.initial === props.to ? selection.target : props.to ?? "zh";
  if (selection.initial !== props.to) select({ initial: props.to, target });
  const items = (props.items ?? []).filter(item => item.text.trim());
  const titles = { text: "文本翻译", comments: "评论", chat: "客服对话", subtitles: "双语字幕", reading: "小说阅读", product: "商品详情" };
  const title = props.title ?? t(titles[props.variant ?? "text"]);
  const scene = { props, t, items, to: target };
  return <>
    <header className={css.head}>
      <h2><Mark name="languages" size={22} /> {title}{props.variant === "comments" && <small> · {items.length}</small>}</h2>
      <div className={css.row}><small>{t(props.variant === "chat" ? "对方语言" : "译文")}</small>
      <Lang label={t("译文")} value={target} t={t} change={to => {
        if (to !== "auto") { select({ initial: props.to, target: to }); props.onSettingsChange?.({ to }); }
      }} /></div>
    </header>
    {!items.length ? <p role="status" className={css.note}>{t("暂无内容")}</p> :
      props.variant === "chat" ? <Chat {...scene} /> :
      props.variant === "subtitles" ? <Subtitles {...scene} /> :
      <Passages {...scene} />}
  </>;
}

export function TextTranslator(props: TextTranslatorProps) {
  const t = useWords(words, props.interfaceLanguage);
  const style = {
    "--accent": isHexColor6(props.accent) ? props.accent : "#1769e8",
    "--font": clampFinite(props.fontSize ?? 18, 12, 36, 18) + "px",
    "--r": clampFinite(props.radius ?? 18, 0, 36, 18) + "px",
    colorScheme: props.theme && props.theme !== "auto" ? props.theme : undefined,
  } as CSSProperties;
  return <section className={css.root} style={style} aria-label={props.title ?? t("文本翻译")}>
    <div className={css.surface}>
      {!props.variant || props.variant === "text" ? <Editor props={props} t={t} /> :
        <Content key={props.variant} props={props} t={t} />}
    </div>
  </section>;
}
