export interface BrowserTranslator {
  translate(text: string, options: { signal: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface TranslatorFactory {
  create(options: { sourceLanguage: string; targetLanguage: string; signal: AbortSignal }): Promise<BrowserTranslator>;
  availability?(options: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
}
export function getBrowserTranslator() {
  return (globalThis as typeof globalThis & { Translator?: TranslatorFactory }).Translator;
}
