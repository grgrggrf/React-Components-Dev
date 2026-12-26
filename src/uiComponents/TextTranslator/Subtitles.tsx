import { useEffect, useState } from "react";
import coast from "../../shared/language/coast.svg";
import { Copy, Mark, Result } from "./Parts";
import type { Scene } from "./TextTranslator";
import type { TranslationItem } from "./types";
import { useTranslation } from "./useTranslation";
import css from "./translator.module.css";

function time(sec: number) {
  const ms = Math.round(sec * 1000);
  const two = (value: number) => String(Math.floor(value)).padStart(2, "0");
  return two(ms / 3600000) + ":" + two(ms / 60000 % 60) + ":" + two(ms / 1000 % 60)
    + "," + String(ms % 1000).padStart(3, "0");
}
type Cue = TranslationItem & { start: number; end: number };
const modes = ["双语", "仅原文", "仅译文", "关闭字幕"];
function Line({ scene, item, active, seek, mode }: {
  scene: Scene; item: Cue; active: boolean; seek: () => void; mode: number;
}) {
  const { props, t, to } = scene;
  const original = mode === 1 || mode === 3;
  const query = useTranslation(props, { text: item.text, from: item.from ?? props.from ?? "auto",
    to, tone: props.tone ?? "natural" }, !original);
  const result = <Result {...query} t={t} text={query.result?.text} retry={query.translate} />;
  return <>
    {active && mode !== 3 && <div className={css.caption}>
      {mode !== 2 && <div>{item.text}</div>}{!original && result}</div>}
    <div className={css.cue} data-current={active}>
      <button type="button" className={css.link} onClick={seek}>{time(item.start).slice(3, 8)}</button>
      <div>{mode !== 2 && <div>{item.text}</div>}{!original && result}</div>
    </div>
  </>;
}

export function Subtitles(scene: Scene) {
  const { items, t, props, to } = scene;
  const [playing, play] = useState(false);
  const [position, set] = useState(0);
  const [mode, select] = useState(props.autoTranslate === false ? 1 : 0);
  const [lines, save] = useState<Record<string, string>>({});
  const cues = items.map((item, i) => {
    const start = item.start ?? i * 5;
    return { ...item, start, end: item.end ?? start + 5 };
  }).filter(cue => Number.isFinite(cue.start) && Number.isFinite(cue.end) && cue.end > cue.start && cue.start >= 0);
  const length = Math.max(0, ...cues.map(item => item.end));
  const local = props.currentTime === undefined;
  const now = props.currentTime ?? position;
  useEffect(() => {
    if (!playing || !local) return;
    const timer = window.setInterval(() => set(n => Math.min(n + .25, length)), 250);
    return () => clearInterval(timer);
  }, [playing, length, local]);
  useEffect(() => { if (now >= length) play(false); }, [now, length]);
  function seek(seconds: number) {
    if (local) set(seconds);
    props.onSeek?.(seconds);
  }
  function key(cue: Cue) {
    return JSON.stringify([cue.id, cue.text, cue.from ?? props.from, to, props.tone]);
  }
  const srt = cues.every(cue => lines[key(cue)]) ? cues.map((cue, i) =>
    [i + 1, time(cue.start) + " --> " + time(cue.end), cue.text, lines[key(cue)]].join("\n")).join("\n\n") : "";
  if (!cues.length) return <p>{t("暂无内容")}</p>;
  return <>
    <div className={css.line}>
      <div className={css.tones}>{modes.map((label, i) => <button type="button" key={label}
        aria-pressed={i === mode} onClick={() => select(i)}>{t(label)}</button>)}</div>
      <Copy label="复制双语字幕" t={t} text={srt} />
    </div>
    <div className={css.film}>
      <img src={coast} alt="" />
      {cues.map(item => <Line key={item.id} item={item} active={item.start <= now && now < item.end}
        seek={() => seek(item.start)} mode={mode} scene={{ ...scene, props: { ...props, onTranslate(request, result) {
          save(old => ({ ...old, [key(item)]: result.text }));
          props.onTranslate?.(request, result);
        } } }} />)}
      <div className={css.transport}>
        {local && <button type="button" aria-label={t("播放或暂停")} className={css.icon} onClick={() => {
          if (now >= length) seek(0); play(!playing);
        }}><Mark name={playing ? "pause" : "play"} /></button>}
        <input type="range" min={0} max={length} step={.25} value={now} aria-label={t("播放或暂停")}
          disabled={!local && !props.onSeek} onChange={e => seek(Number(e.target.value))} />
        <small>{time(now).slice(3, 8)} / {time(length).slice(3, 8)}</small>
      </div>
      <strong>{t("字幕列表")}</strong>
    </div>
  </>;
}
