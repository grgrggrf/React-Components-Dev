import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRequest } from "../../shared/network/context";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { demoTranslation, failureOf, parseResult } from "./source";
import type { TranslationIssue, TranslationRequest, TranslationResult, TranslatorProps } from "./types";

type Response = { issue?: TranslationIssue; result?: TranslationResult; loading?: boolean };
export function useTranslation(props: TranslatorProps, input: TranslationRequest, active: boolean) {
  const { text, from, to, tone } = input;
  const { source = demoTranslation, delayMs = 360, timeoutMs = 30000 } = props;
  const run = useRequest();
  const task = useRef<AbortController | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [response, update] = useState<Response>({});
  const cancel = useCallback(() => {
    window.clearTimeout(timer.current);
    task.current?.abort();
    task.current = null;
  }, []);
  const translate = useCallback(async () => {
    cancel();
    if (!text.trim()) return update({});
    if (from === to) return update({ issue: "same" });
    const controller = new AbortController();
    task.current = controller;
    update({ loading: true });
    const request = { text, from, to, tone };
    let result: TranslationResult;
    try {
      const raw = await run("翻译文本", signal => source(request, signal), {
        signal: controller.signal, read: true, timeoutMs: clampFinite(timeoutMs, 100, 180000, 30000),
      });
      result = parseResult(raw);
    } catch (error) {
      if (!controller.signal.aborted) update({ issue: failureOf(error) });
      return;
    } finally {
      if (task.current === controller) task.current = null;
    }
    if (!controller.signal.aborted) {
      update({ result });
    }
  }, [cancel, from, run, source, text, timeoutMs, to, tone]);

  const notify = useEffectEvent((result: TranslationResult) => props.onTranslate?.(input, result));
  useEffect(() => { if (response.result) notify(response.result); }, [response.result]);
  useEffect(() => {
    cancel();
    update({});
    if (active && text.trim()) {
      timer.current = window.setTimeout(() => void translate(), clampFinite(delayMs, 0, 3000, 360));
    }
    return cancel;
  }, [active, cancel, delayMs, text, translate]);
  return {
    ...response, translate,
    clear() { cancel(); update({}); },
  };
}
