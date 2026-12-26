import type { TextTranslatorProps, TranslationItem } from "../../uiComponents/TextTranslator/types";
import { examples } from "../../uiComponents/TextTranslator/phrases.ts";
import type { Language } from "../../shared/language/locales";

export const variants = { text: "文本翻译", comments: "评论区", chat: "客服对话", subtitles: "双语字幕", reading: "小说阅读", product: "商品详情" };
type Variant = keyof typeof variants;
export type Options = Pick<TextTranslatorProps, "from" | "to" | "defaultText" | "tone" | "autoTranslate" | "delayMs" |
  "maxLength" | "accent" | "fontSize" | "radius" | "showHistory" | "showSpeech" | "showSamples" | "theme" |
  "timeoutMs" | "items" | "replies" | "interfaceLanguage"> & { variant: Variant };

const languages: Language[] = ["zh", "en", "ja", "ko", "fr", "es"];
function phrase(row: number, column: number, label?: string): TranslationItem {
  return { id: String(row), text: examples[row][column], from: languages[column], label };
}

export function initial(variant: Variant): Options {
  const config: Options = { variant, from: "auto", to: "zh", autoTranslate: true, tone: "natural", fontSize: 18,
    accent: "#1769e8", radius: 18, delayMs: 360, maxLength: 2000, timeoutMs: 30000,
    theme: "auto", showSpeech: true, showHistory: true, showSamples: true };
  switch (variant) {
    case "text": return { ...config, to: "en", defaultText: examples[0][0] };
    case "comments": return { ...config, autoTranslate: false, items: [
      phrase(14, 2, "Aoi"), phrase(15, 1, "Alex"), phrase(16, 3, "민지"),
    ] };
    case "chat": return { ...config, items: [phrase(10, 2, "ゆき")], from: "zh", to: "ja",
      defaultText: examples[11][0], replies: [11, 12, 13].map(n => examples[n][0]) };
    case "subtitles": return { ...config, items: [17, 18, 19, 20].map((n, i) =>
      ({ ...phrase(n, 2), start: 5 * i, end: 5 * i + 5 })) };
    case "reading": return { ...config, items: [17, 18, 19, 20].map(n => phrase(n, 1)) };
    case "product": return { ...config, items: [40, 41, 42].map(n => phrase(n, 4)) };
  }
}

export function generateCode(config: Options, browser = false) {
  return 'import { TextTranslator' + (browser ? ', browserTranslation' : '') + ' } from "./uiComponents/TextTranslator";\n\n' +
    'const config = ' + JSON.stringify(config, null, 2) + ' as const;\n\n' +
    'export default function Example() {\n  return <TextTranslator {...config}' +
    (browser ? ' source={browserTranslation}' : '') + ' />;\n}';
}
