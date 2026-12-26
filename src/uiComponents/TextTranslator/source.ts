import { getBrowserTranslator } from "../../shared/language/browserTranslator";
import { localized, normalizeLanguage, supportedLanguages, type Language } from "../../shared/language/locales";
import { delay } from "../../utils/delay/delay";
import { networkError } from "../../utils/network/request";
import { examples } from "./phrases";
import type { TranslationIssue, TranslationSource } from "./types";

export class TranslationFailure extends Error {
  readonly issue: TranslationIssue;
  constructor(issue: TranslationIssue) {
    super(issue);
    this.issue = issue;
  }
}

export function failureOf(error: unknown): TranslationIssue {
  if (error instanceof TranslationFailure) return error.issue;
  const code = networkError(error)?.code;
  if (code === "offline" || code === "network") return "offline";
  if (code === "timeout" || code === 504) return "timeout";
  if (code === 429) return "quota";
  return "server";
}

function key(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s。！？!?,.，、’'¿¡:：]/gu, "");
}

const index = new Map<string, { row: number; language: Language }>();
examples.forEach((row, n) => row.forEach((text, i) => {
  const id = key(text);
  if (!index.has(id)) index.set(id, { row: n, language: supportedLanguages[i] });
}));
for (const [alias, text] of Object.entries({ "hi": "hello", thanks: "thank you", "谢谢你": "谢谢",
  "您好": "你好", "你好啊": "你好", "ありがとう": "ありがとうございます", "早安": "早上好", "今天天气很好": "今天天气真好" })) {
  const entry = index.get(key(text));
  if (entry) index.set(key(alias), entry);
}

export function detectTextLanguage(value: string): Language | undefined {
  const hit = index.get(key(value));
  if (hit) return hit.language;
  if (/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(value)) return "ja";
  if (/\p{Script=Hangul}/u.test(value)) return "ko";
  if (/\p{Script=Han}/u.test(value)) return "zh";
  if (/[¿¡ñ]|\b(hola|gracias|buenos|días|buenas|puedo|cómo|una|está)\b/i.test(value)) return "es";
  if (/[çèêœà]|\b(bonjour|merci|vous|comment|pour|je|une|suis|le|les)\b/i.test(value)) return "fr";
  if (/\b(the|we|you|your|he|is|are|what|where|how|they|have|was|my|it|this|can|please|and)\b/i.test(value)) return "en";
}

export type TranslationSimulation = "normal" | "loading" | Exclude<TranslationIssue, "same" | "unknown" | "demo">;
export function createTranslationDemo(simulation: TranslationSimulation = "normal"): TranslationSource {
  let first = true;
  return async ({ text, from, to, tone }, signal) => {
    await delay(simulation === "loading" && first ? 3000 : 170, { signal });
    if (first && simulation !== "normal" && simulation !== "loading") {
      first = false;
      throw new TranslationFailure(simulation);
    }
    first = false;
    const detected = from === "auto" ? detectTextLanguage(text) : from;
    if (detected === to) throw new TranslationFailure("same");
    function line(value: string) {
      const match = index.get(key(value));
      if (!match || (match.language !== detected && (!detected || key(localized(examples[match.row], detected)) !== key(value)))) {
        throw new TranslationFailure("demo");
      }
      const row = match.row < 9 ? match.row - match.row % 3 + ({ natural: 0, formal: 1, casual: 2 })[tone] : match.row;
      return localized(examples[row], to);
    }
    if (!text.trim()) throw new TranslationFailure("empty");
    const result = index.has(key(text)) ? line(text) :
      text.split(/(?<=[。！？!?])|[\r\n]+/u).filter(part => part.trim()).map(line).join(to === "zh" || to === "ja" ? "" : " ");
    return { text: result, detected };
  };
}

export const demoTranslation = createTranslationDemo();

// 按需创建，失败时保留用户原文。浏览器可能要求通过点击「翻译」安装语言包。
export const browserTranslation: TranslationSource = async ({ text, from, to }, signal) => {
  const factory = getBrowserTranslator();
  if (!factory) throw new TranslationFailure("unsupported");
  const detected = from === "auto" ? detectTextLanguage(text) : from;
  if (!detected) throw new TranslationFailure("unknown");
  if (detected === to) throw new TranslationFailure("same");
  const pair = { sourceLanguage: detected, targetLanguage: to };
  if (await factory.availability?.(pair) === "unavailable") throw new TranslationFailure("unsupported");
  signal.throwIfAborted();
  try {
    const session = await factory.create({ ...pair, signal });
    try {
      return { text: await session.translate(text, { signal }), detected };
    } finally {
      session.destroy();
    }
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof DOMException && ["NotSupportedError", "NotAllowedError"].includes(error.name)) {
      throw new TranslationFailure("unsupported");
    }
    throw error;
  }
};

export function parseResult(result: unknown) {
  if (!result || typeof result !== "object" || !("text" in result) || typeof result.text !== "string") {
    throw new TranslationFailure("server");
  }
  if (!result.text.trim()) throw new TranslationFailure("empty");
  const detected = "detected" in result && typeof result.detected === "string" ? normalizeLanguage(result.detected) : undefined;
  return { text: result.text, detected };
}
