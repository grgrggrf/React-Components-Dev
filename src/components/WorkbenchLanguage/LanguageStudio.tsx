import { useState, type ReactNode } from "react";
import { Button, ColorPicker, Segmented, Select, Switch } from "antd";
import { PresetButton } from "../WorkbenchPresets/PresetButton";
import { copyText } from "../../utils/copyText/copyText";
import { useWorkbenchText } from "./text";
import { languageNames, supportedLanguages } from "../../shared/language/locales";

export const languageOptions = supportedLanguages.map(value => ({ value, label: languageNames[value] }));
export function Field({ label, children }: { label: string; children: ReactNode }) {
  const t = useWorkbenchText();
  return <div className="grid min-w-0 gap-1.5 text-sm"><span className="text-app-secondary">{t(label)}</span>{children}</div>;
}
export function Toggle({ label, value, change }: { label: string; value?: boolean; change: (value: boolean) => void }) {
  const t = useWorkbenchText();
  return <label className="flex items-center justify-between gap-2 text-sm">{t(label)}
    <Switch checked={value} onChange={change} aria-label={t(label)} /></label>;
}
export function Pick<T extends string>({ label, value, options, change, disabled }: {
  label: string; value: T; options: Record<T, string>; change: (value: T) => void; disabled?: boolean;
}) {
  const t = useWorkbenchText();
  return <Field label={label}><Select<T> value={value} aria-label={t(label)} disabled={disabled}
    options={(Object.keys(options) as T[]).map(id => ({ value: id, label: t(options[id]) }))} onChange={change} /></Field>;
}
export function Appearance({ accent, theme, change }: {
  accent?: string; theme?: "auto" | "dark" | "light"; change: (options: { accent?: string; theme?: "auto" | "dark" | "light" }) => void;
}) {
  return <div className="grid grid-cols-2 gap-3">
    <Field label="主题色"><ColorPicker key={accent} defaultValue={accent} disabledAlpha showText
      onChangeComplete={v => change({ accent: v.toHexString() })} /></Field>
    <Pick label="主题" options={{ auto: "跟随系统", dark: "黑夜", light: "白天" }} value={theme ?? "auto"}
      change={theme => change({ theme })} />
  </div>;
}

export function LanguageStudio({ title, params, code, controls, toolbar, reset, children }: {
  title: string; params: Record<string, unknown>; code: string; controls: ReactNode;
  toolbar?: ReactNode; reset: () => void; children: ReactNode;
}) {
  const t = useWorkbenchText();
  const [width, resize] = useState(0);
  const [feedback, report] = useState<{ code: string; ok: boolean }>();
  const panel = "min-w-0 rounded-2xl border border-app-border bg-app-surface p-3 sm:p-5";
  return <main className="mx-auto grid max-w-[1400px] min-w-0 gap-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-app-heading">{t(title)}</h1>
      <PresetButton params={params} code={code}>
        <Button type="primary" onClick={async () => report({ code, ok: await copyText(code) })}>{t("复制组件")}</Button>
      </PresetButton>
    </header>
    {feedback?.code === code && <span role="status" className="text-right text-sm">{t(feedback.ok ? "已复制" : "请手动复制")}</span>}
    {toolbar}
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
      <section className={panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{t("实时预览")}</h2>
          <Segmented<number> options={["电脑","平板","手机"].map((label,i) => ({ value: i, label: t(label) }))}
            value={width} onChange={resize} />
        </div>
        <div className="mx-auto w-full min-w-0" style={{ maxWidth: ["100%", 650, 375][width] }}>{children}</div>
      </section>
      <aside className={panel + " grid gap-4"}>
        <div className="flex items-center justify-between"><h2 className="font-semibold">{t("参数设置")}</h2>
          <Button size="small" onClick={reset}>{t("重置")}</Button></div>
        {controls}
      </aside>
    </div>
    <details className={panel} open={feedback?.code === code && !feedback.ok || undefined}>
      <summary className="cursor-pointer">{t("直接用在你的项目里 · TSX")}</summary>
      <pre className="mt-4 max-h-96 overflow-auto text-sm">{code}</pre>
    </details>
  </main>;
}
