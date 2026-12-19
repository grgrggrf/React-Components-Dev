import { useRequest } from "../../shared/network/context";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getBrowserTranslator, translateCaptions } from "./translateCaptions";
import type { CaptionLanguage, VideoCaption } from "./types";
import styles from "./VideoPlayer.module.css";



interface Props {
  expanded?: boolean;
  timeoutMs?: number;
  video: HTMLVideoElement | null;
  tracks: readonly VideoCaption[];
  source?: VideoCaption;
  mockSpeech: boolean;
  speechEndpoint?: string;
  mediaId: string;
  mediaUrl?: string;
  targets: readonly CaptionLanguage[];
  badge: string;
  preferred: string;
  onSelect: (id: string) => void;
}

function captionOptions(tracks: readonly VideoCaption[]) {
  const occurrences = new Map<string, number>();
  return tracks.map(track => {
    const key = JSON.stringify([track.lang.toLowerCase(), track.origin === "machine-translated"]);
    const index = occurrences.get(key) ?? 0;
    occurrences.set(key, index + 1);
    return { ...track, id: key + index };
  });
}

export function VideoCaptions({ timeoutMs = 300000, expanded, video, tracks, source: suppliedSource, mockSpeech, speechEndpoint, mediaId, mediaUrl, targets, badge, preferred, onSelect }: Props) {
  const run = useRequest();
  const [transcript, setTranscript] = useState<(VideoCaption & { id: string }) | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const source = transcript ?? suppliedSource;
  const [generated, setGenerated] = useState<(VideoCaption & { id: string }) | null>(null);
  const [note, setNote] = useState("");
  const request = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, string>());
  const originals = captionOptions(tracks);
  if (transcript) originals.push(transcript);
  const options = generated ? [...originals, generated] : originals;
  const selected = options.find(track => track.id === preferred);
  const selectedId = selected?.id;
  useLayoutEffect(() => {
    const urls = cache.current;
    return () => {
      request.current?.abort();
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);
  useLayoutEffect(() => {
    if (!video) return;
    function sync() {
      for (const el of Array.from(video!.querySelectorAll<HTMLTrackElement>("track[data-caption-id]"))) {
        const mode = el.dataset.captionId === selectedId ? "showing" : "disabled";
        if (el.track.mode !== mode) el.track.mode = mode;
      }
    }
    sync();
    video.addEventListener("loadedmetadata", sync);
    video.textTracks.addEventListener("addtrack", sync);
    return () => {
      video.removeEventListener("loadedmetadata", sync);
      video.textTracks.removeEventListener("addtrack", sync);
    };
  }, [video, selectedId, generated, tracks]);

  function select(id: string) {
    request.current?.abort();
    request.current = null;
    setTranscribing(false);
    setNote("");
    onSelect(id);
  }
  async function transcribe() {
    if ((!speechEndpoint && !mockSpeech) || !mediaUrl || transcribing) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setTranscribing(true);
    setNote(mockSpeech ? "正在载入示例字幕…" : "正在识别视频原声，完成后可选择翻译语言…");
    try {
      const result = await run("转写字幕", async signal => {
      if (speechEndpoint) {
        const { transcribeCaptions } = await import("./transcribeCaptions");
        controller.signal.throwIfAborted();
        signal.throwIfAborted();
        return transcribeCaptions(speechEndpoint, mediaId, mediaUrl, signal, timeoutMs);
      } else {
        const vtt = [
          "WEBVTT", "", "00:00:00.000 --> 00:00:04.000", "这是模拟转写的字幕。",
          "", "00:00:04.000 --> 00:00:09.000", "可以切换语言，预览翻译效果。", "",
        ].join("\n");
        return { lang: "zh", blob: new Blob([vtt], { type: "text/vtt;charset=utf-8" }) };
      }
      }, {signal:controller.signal, timeoutMs});
      controller.signal.throwIfAborted();
      const src = URL.createObjectURL(result.blob);
      cache.current.set("transcript", src);
      setTranscript({ id: "transcript", src, lang: result.lang,
        label: mockSpeech ? "模拟转写 · 中文" : "原声 · " + result.lang,
        origin: mockSpeech ? undefined : "machine-transcribed" });
      onSelect("transcript");
      setNote("");
    } catch (error) {
      if (!controller.signal.aborted) setNote(error instanceof Error ? error.message : "转写失败，请重试。");
    } finally {
      if (request.current === controller && !controller.signal.aborted) {
        request.current = null;
        setTranscribing(false);
      }
    }
  }
  async function translate(target: CaptionLanguage) {
    if (!video || !source) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const id = "translated:" + target.lang.toLowerCase();
    try {
      let url = cache.current.get(id);
      if (!url) {
        setNote("正在准备翻译，首次使用可能需要下载语言包…");
        const blob = await run("翻译字幕", signal => translateCaptions(video, source, target.lang, signal, (done, total) => {
          if (!signal.aborted) setNote("正在翻译：" + done + " / " + total);
        }), {signal: controller.signal, timeoutMs});
        controller.signal.throwIfAborted();
        url = URL.createObjectURL(blob);
        cache.current.set(id, url);
      }
      setGenerated({ ...target, id, src: url, origin: "machine-translated" });
      onSelect(id);
      setNote("");
    } catch (error) {
      if (controller.signal.aborted) return;
      setNote(error instanceof Error && !(error instanceof DOMException) ? error.message :
        "未能完成翻译，请检查浏览器是否支持此语言对、语言包能否下载，然后重新选择。");
    } finally {
      if (request.current === controller) request.current = null;
    }
  }
  const machineBadge = <span className={styles.captionBadge} aria-label="自动翻译">{badge}</span>;
  function originBadge(track?: VideoCaption) {
    if (track?.origin === "machine-transcribed") return <span className={styles.captionBadge}>自动转写</span>;
    return track?.origin === "machine-translated" ? machineBadge : null;
  }
  const existing = new Set(originals.filter(t => t.origin === "machine-translated").map(t => t.lang.toLowerCase()));
  if (source) existing.add(source.lang.toLowerCase());
  const languages = targets.filter(t => {
    const lang = t.lang.trim().toLowerCase();
    if (!lang || existing.has(lang)) return false;
    existing.add(lang);
    return true;
  });
  return <>
    {video && createPortal(options.map(track => <track key={track.id + track.src} data-caption-id={track.id} kind="subtitles"
      src={track.src} srcLang={track.lang} label={track.label} />), video)}
    <details className={styles.captionMenu} open={expanded || undefined}>
      <summary>字幕 · {selected?.label ?? "关闭"} {originBadge(selected)}</summary>
      <div role="group" aria-label="字幕语言">
        <button type="button" aria-pressed={!selected} onClick={() => select("")}>关闭</button>
        {originals.map(track => <button key={track.id} type="button" aria-pressed={selectedId === track.id}
          onClick={() => select(track.id)}>{track.label} {originBadge(track)}</button>)}
        {(mockSpeech || speechEndpoint) && !transcript && <button type="button" disabled={transcribing || !mediaUrl}
          onClick={() => void transcribe()}>{mockSpeech ? "载入模拟转写字幕" : transcribing ? "正在转写…" : "从视频原声生成字幕"}</button>}
        {transcribing && <button type="button" onClick={() => select(selectedId ?? "")}>取消转写</button>}
        {source && languages.map(target => <button key={target.lang} type="button" disabled={!getBrowserTranslator()}
          aria-pressed={selectedId === "translated:" + target.lang.toLowerCase()} onClick={() => void translate(target)}>
          {target.label} {machineBadge}
        </button>)}
      </div>
      {source && languages.length > 0 && !getBrowserTranslator() && <small>当前浏览器不支持本机字幕翻译，可选择已有字幕。</small>}
      {note && <small role="status">{note}</small>}
    </details>
  </>;
}
