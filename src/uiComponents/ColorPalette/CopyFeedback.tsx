import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Modal } from "antd";
import { copyText } from "../../utils/copyText/copyText";
import type { ColorPaletteProps } from "./types";
import styles from "./ColorPalette.module.css";

export function usePaletteCopy(onCopy: ColorPaletteProps["onCopy"]) {
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const sequence = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => {
    sequence.current++;
    window.clearTimeout(timer.current);
  }, []);

  const copy = useCallback(async (text: string) => {
    const request = ++sequence.current;
    const success = await copyText(text);
    if (request !== sequence.current) return;
    window.clearTimeout(timer.current);
    if (success) {
      setNotice(text.includes("\n") ? "已复制整组 CSS" : "已复制 " + text);
      timer.current = window.setTimeout(() => setNotice(""), 1800);
    } else {
      setNotice("");
      setManual(text);
    }
    onCopy?.(text, success);
  }, [onCopy]);
  function select() {
    input.current?.focus();
    input.current?.select();
  }
  const feedback = <>
    <div role="status" aria-live="polite" className={styles.notice}>{notice}</div>
    <Modal title="手动复制" open={!!manual} onCancel={() => setManual("")}
      afterOpenChange={open => { if (open) select(); }}
      footer={<><Button onClick={select}>全选内容</Button><Button type="primary" onClick={() => setManual("")}>关闭</Button></>}>
      <p>浏览器未允许自动复制。请按 Ctrl+C 或 ⌘C，手机可长按复制。</p>
      <textarea ref={input} readOnly value={manual} aria-label="待复制内容" rows={manual.includes("\n") ? 12 : 2}
        className={styles.manual} onFocus={event => event.currentTarget.select()} />
    </Modal>
  </>;
  return { copy, feedback };
}
