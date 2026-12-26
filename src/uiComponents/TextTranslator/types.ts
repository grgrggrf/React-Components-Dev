import type { Language, LanguageChoice } from "../../shared/language/locales";

export type TranslationTone = "natural" | "formal" | "casual";
export interface TranslationRequest {
  text: string;
  from: LanguageChoice;
  to: Language;
  tone: TranslationTone;
}
export interface TranslationResult {
  text: string;
  detected?: Language;
}
export type TranslationSource = (request: TranslationRequest, signal: AbortSignal) => Promise<TranslationResult>;
export type TranslationIssue = "empty" | "demo" | "offline" | "timeout" | "server" | "quota" | "unsupported" | "same" | "unknown";
export interface TranslationItem {
  id: string;
  text: string;
  from?: LanguageChoice;
  label?: string;
  start?: number;
  end?: number;
}
export interface TranslatorProps {
  source?: TranslationSource;
  from?: LanguageChoice;
  to?: Language;
  interfaceLanguage?: Language;
  autoTranslate?: boolean;
  delayMs?: number;
  timeoutMs?: number;
  maxLength?: number;
  defaultText?: string;
  tone?: TranslationTone;
  showSpeech?: boolean;
  showHistory?: boolean;
  showSamples?: boolean;
  accent?: string;
  fontSize?: number;
  radius?: number;
  theme?: "auto" | "light" | "dark";
  onTranslate?: (request: TranslationRequest, result: TranslationResult) => void;
  onSettingsChange?: (values: Partial<Pick<TranslatorProps, "from" | "to" | "tone" | "autoTranslate" | "defaultText">>) => void;
}
export interface TextTranslatorProps extends TranslatorProps {
  variant?: "text" | "comments" | "chat" | "subtitles" | "reading" | "product";
  items?: readonly TranslationItem[];
  title?: string;
  replies?: readonly string[];
  currentTime?: number;
  onSeek?: (seconds: number) => void;
  onSend?: (message: TranslationRequest & { translation: string }, signal: AbortSignal) => Promise<void> | void;
}
