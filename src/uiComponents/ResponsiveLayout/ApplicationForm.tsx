import { useRequest } from "../../shared/network/context";
import { useEffect, useRef, useState } from "react";
import { Button, Input, Select } from "antd";
import { CheckCircleOutlined, PaperClipOutlined } from "@ant-design/icons";
import type { LandingBlock, LandingPageProps } from "./landing";
import s from "./AppBlocks.module.css";

type Props = Pick<LandingPageProps, "slots" | "onSubmit"> & {
  block: LandingBlock; form: NonNullable<LandingBlock["form"]>; brand: string; done: () => void;
};

export function ApplicationForm({ block, form, brand, slots, onSubmit, done }: Props) {
  const run = useRequest();
  const pending = useRef<AbortController | null>(null);
  const requestId = useRef("");
  useEffect(() => () => pending.current?.abort(), []);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [values, setValues] = useState<Record<string, string | File>>({});
  const Steps = slots?.steps;
  const { texts } = block;
  function update(key: string, value: string | File) {
    requestId.current = "";
    setValues(prev => ({ ...prev, [key]: value }));
    setError("");
  }
  async function submit() {
    if (sending || step > 1) return;
    if (!step) {
      for (const field of form.fields) {
        const value = values[field.key];
        if (field.required && !String(value ?? "").trim()) return setError("请填写" + field.label);
        if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) return setError("请检查邮箱格式");
      }
      setStep(1);
      return;
    }
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setSending(true);
    setError("");
    try {
      requestId.current ||= Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
      const id = requestId.current;
      await run("提交表单", signal => onSubmit?.(form.route, values, block, {signal, requestId:id}),
        { signal:controller.signal, timeoutMs:60000 });
      if (controller.signal.aborted) return;
      requestId.current = "";
      setStep(2);
      done();
    } catch (error) { if (!controller.signal.aborted) setError((error instanceof Error ? error.message : "提交未确认。") + " 已保留填写的内容。"); }
    finally { pending.current = null; setSending(false); }
  }
  return <form className={s.form} noValidate onSubmit={event => { event.preventDefault(); void submit(); }}>
    <h2 data-landing-text={0}>{texts[0]}</h2>
    {Steps && <Steps items={[texts[1], texts[2], "完成"].map(title => ({ title }))} current={step} color={brand} clickable={false} />}
    {!onSubmit && <small>本地演示，请使用虚构资料。附件不会上传。</small>}
    {step < 2 ? form.fields.map(field => {
      const value = values[field.key] ?? "";
      const label = field.label;
      const input = { "aria-label": label, value: String(value), maxLength: 2000 };
      return <div className={s.field} key={field.key}>
        <strong>{label}{field.required && " *"}</strong>
        {step === 1 ? <span>{typeof value === "string" ? value || "—" : value.name}</span> :
          field.type === "file" ? <label className={s.upload}><PaperClipOutlined />
            {typeof value === "string" ? "选择附件" : value.name}
            <input aria-label={label} type="file" onChange={e => {
              const file = e.currentTarget.files?.[0];
              if (file) update(field.key, file);
              e.currentTarget.value = "";
            }} /></label> : field.type === "select" ?
            <Select aria-label={label} placeholder="请选择" options={field.options?.map(v => ({ value: v, label: v }))}
              value={String(value) || undefined} onChange={v => update(field.key, v)} /> :
            field.type === "textarea" ? <Input.TextArea {...input} rows={3} onChange={e => update(field.key, e.target.value)} /> :
              <Input {...input} type={field.type} onChange={e => update(field.key, e.target.value)} />}
        {step === 0 && field.type === "file" && value && <Button type="link" onClick={() => update(field.key, "")}>移除附件</Button>}
      </div>;
    }) : <div className={s.line}><CheckCircleOutlined /><strong data-landing-text={4}>{texts[4]}</strong></div>}
    {error && <div role="alert">{error}</div>}
    <div className={s.line}>
      {step === 1 && <Button disabled={sending} onClick={() => { setStep(0); setError(""); }}>上一步</Button>}
      {step < 2 ? <Button type="primary" htmlType="submit" loading={sending} style={{ background: brand }}>
        {step ? <span data-landing-text={3}>{texts[3]}</span> : "下一步"}</Button> :
        <Button onClick={() => { setValues({}); setStep(0); }}>再填一份</Button>}
    </div>
  </form>;
}
