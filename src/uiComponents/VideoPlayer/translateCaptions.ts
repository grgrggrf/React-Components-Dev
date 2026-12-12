import type { VideoCaption } from "./types";

interface BrowserTranslator {
  translate(text: string, options: { signal: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface TranslatorFactory {
  create(options: { sourceLanguage: string; targetLanguage: string; signal: AbortSignal }): Promise<BrowserTranslator>;
}

export function getBrowserTranslator() {
  return (globalThis as typeof globalThis & { Translator?: TranslatorFactory }).Translator;
}

/** 让原生 WebVTT 解析器处理 cue、注释、样式和时间戳。临时轨道只用于读取。 */
function readCues(video: HTMLVideoElement, source: VideoCaption, signal: AbortSignal) {
  return new Promise<VTTCue[]>((resolve, reject) => {
    signal.throwIfAborted();
    const reader = document.createElement("track");
    reader.kind = "metadata";
    reader.src = source.src;
    function clean() {
      reader.onload = reader.onerror = null;
      signal.removeEventListener("abort", abort);
      reader.track.mode = "disabled";
      reader.remove();
    }
    function abort() { clean(); reject(signal.reason); }
    reader.onload = () => {
      const cues = Array.from(reader.track.cues ?? []).filter((cue): cue is VTTCue => "getCueAsHTML" in cue);
      clean();
      if (cues.length) resolve(cues);
      else reject(new Error("源字幕没有可翻译的字幕条目。"));
    };
    reader.onerror = () => { clean(); reject(new Error("读取源字幕失败，请检查 WebVTT 地址和跨域权限。")); };
    signal.addEventListener("abort", abort, { once: true });
    video.append(reader);
    reader.track.mode = "hidden";
  });
}

function timestamp(seconds: number) {
  const ms = Math.round(seconds * 1000);
  return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
    .map(n => String(n).padStart(2, "0")).join(":") + "." + String(ms % 1000).padStart(3, "0");
}

export async function translateCaptions(video: HTMLVideoElement, source: VideoCaption, lang: string,
  signal: AbortSignal, onProgress: (done: number, total: number) => void): Promise<Blob> {
  const factory = getBrowserTranslator();
  if (!factory) throw new Error("当前浏览器不支持本机字幕翻译。");
  // 在选择语言的点击事件中直接创建，首次下载语言包需要用户激活。
  const translator = await factory.create({ sourceLanguage: source.lang, targetLanguage: lang, signal });
  try {
    const cues = await readCues(video, source, signal);
    const translated = new Map<string, string>();
    const lines = ["WEBVTT", ""];
    onProgress(0, cues.length);
    for (const [index, cue] of cues.entries()) {
      signal.throwIfAborted();
      const original = cue.getCueAsHTML().textContent?.trim();
      if (original) {
        let text = translated.get(original);
        if (text === undefined) {
          text = await translator.translate(original, { signal });
          signal.throwIfAborted();
          if (!text.trim()) throw new Error("翻译服务返回了空字幕，请重试。");
          translated.set(original, text);
        }
        lines.push(timestamp(cue.startTime) + " --> " + timestamp(cue.endTime),
          text.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r\n?/g, "\n").replace(/\n\s*\n/g, "\n"), "");
      }
      if ((index + 1) % 10 === 0) onProgress(index + 1, cues.length);
    }
    if (lines.length === 2) throw new Error("源字幕没有可翻译的文字。");
    return new Blob([lines.join("\n") + "\n"], { type: "text/vtt;charset=utf-8" });
  } finally {
    translator.destroy();
  }
}
