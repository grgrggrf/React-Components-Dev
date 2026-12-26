import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { ConfirmDialog, type ConfirmDialogProps, type ConfirmGate, type ConfirmRequest, type ConfirmResult } from "../../uiComponents/ConfirmDialog";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";

export type Artwork = { name: CommonIconName | "none" | "poster" | "avatar"; color?: string; size?: number };
export type SceneConfig = {
  id: string;
  words: Record<string, string>;
  art: Record<string, Artwork>;
  detail: "scene" | "text" | "none";
  gate: ConfirmGate["type"];
  minimum: number;
  seconds: number;
  appearance: Pick<ConfirmDialogProps, "accent" | "width" | "radius" | "roundIcon" | "layout" | "theme" |
    "primaryFirst" | "showClose" | "mask" | "maskClosable">;
  summary?: "subject" | "merge" | "compare" | "progress";
  choices?: { id: string; selected?: boolean; locked?: boolean; cents?: number }[];
  multiple?: boolean;
  suggestions?: string[];
};
export interface Selection {
  scene: string;
  selectedIds: string[];
  amountCents?: number;
  overwrite: boolean;
}
export type Decorate = (key: string, node: ReactNode, kind: "text" | "icon") => ReactNode;
type SceneProps = Pick<ConfirmDialogProps, "inline" | "timeoutMs" | "onPhaseChange" | "onCheck" | "onCancel"> & {
  open?: boolean;
  config: SceneConfig;
  decorate?: Decorate;
  onSubmit: (request: ConfirmRequest, selection: Selection) => ConfirmResult | Promise<ConfirmResult>;
  onDone: (selection: Selection) => void;
  onExtra: () => void;
};

function Poster() {
  return <span style={{ position: "relative", width: "min(94px, 30cqw)", display: "block", borderRadius: 8, overflow: "hidden" }}>
    <svg style={{ width: "100%", display: "block" }} viewBox="0 0 260 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path fill="#94cadc" d="M0 0h260v150H0z"/>
      <path fill="#efdcaf" d="M0 49q118-21 260 3v98H0z"/><circle fill="#fff6cb" cx="175" cy="46" r="18"/>
      <path fill="#6896aa" d="M0 62 50 30l25 26 35-28 65 52 46-39 39 21v88H0z"/>
      <path fill="#336982" d="M0 41 54 81l24-18 58 28 67-20 57-42v121H0z"/>
      <path fill="#87c5c4" d="M0 97h260v53H0z"/>
      <path fill="#387a6c" d="m0 67 39 23 92 14-131 11zm260-12-48 35-71 14 119 3Z"/>
      <path fill="#31515a" d="M0 101h260v6H0zm47 0h6v31h-6zm95 0h6v25h-6zm78 0h6v24h-6z"/>
      <path fill="#f9e9cd" d="M48 86h119q12 0 16 15H48z"/>
      <path fill="#ce4a30" d="M48 86h121l6 3H48zm0 11h134l1 4H48z"/>
      <path stroke="#34475b" strokeWidth="5" strokeDasharray="8 4" d="M53 93h124"/>
      <path fill="#154c46" d="m0 78 30 29 85 25 79-9 66-28v55H0z"/>
      <path fill="#1a3839" d="m0 95 82 44 127-1 51-29v41H0z"/>
      <path fill="#183f3c" d="m9 98 13-39 13 39h-7l11 18H4l12-18zm201 12 15-39 14 39h-7l13 20h-41l14-20z"/></svg>
    <small style={{ position: "absolute", bottom: 3, right: 3, background: "#000a", borderRadius: 3, color: "white", padding: "0 4px" }}>04:26</small>
  </span>;
}

export function ArtworkView({ art, size = 20 }: { art?: Artwork; size?: number }) {
  if (!art || art.name === "none") return null;
  if (art.name === "poster") return <Poster />;
  if (art.name === "avatar") return <span style={{ display: "grid", placeItems: "center", width: 40, height: 40,
    color: art.color ?? "#3450b4", background: "#e2e9ff", borderRadius: "50%" }}>周</span>;
  return <IconGlyph name={art.name} color={art.color} size={art.size ?? size} />;
}

const row: CSSProperties = { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" };
const box: CSSProperties = { ...row, background: "var(--cd-tint)", borderRadius: 12, padding: 13 };
const note: CSSProperties = { fontSize: 13, color: "var(--cd-note)" };
const field: CSSProperties = { ...row, padding: "9px 0", cursor: "pointer", lineHeight: 1.55 };
const control: CSSProperties = { margin: 0, width: 16, height: 16, flex: "none" };
const money = (cents: number) => "¥" + (cents / 100).toFixed(2);

export function SceneDialog({ open = true, config, decorate, onSubmit, onDone, onExtra, ...props }: SceneProps) {
  const group = useId();
  const { id, words, art, appearance, detail } = config;
  const show = detail === "scene";
  const rows = show ? config.choices ?? [] : [];
  const [selected, select] = useState(() => rows.filter(x => x.selected && !x.locked).map(x => x.id));
  const [agreed, agree] = useState(false);
  const picked = rows.filter(item => !item.locked && selected.includes(item.id));
  const count = picked.length;
  const amount = picked.reduce((sum, x) => sum + (x.cents ?? 0), 0);
  const overwrite = show && id === "conflict" && selected.includes("replace");
  const selection: Selection = { scene: id, selectedIds: picked.map(item => item.id), overwrite,
    amountCents: show && id === "refund" ? amount : undefined };

  function text(key: string, value = words[key]) {
    return decorate ? decorate(key, value, "text") : value;
  }
  function icon(key: string, size?: number) {
    if (!art[key] || art[key].name === "none") return null;
    const node = <ArtworkView art={art[key]} size={size} />;
    return decorate ? decorate(key, node, "icon") : node;
  }
  const gate = (): ConfirmGate => {
    switch (config.gate) {
      case "phrase": return { type: "phrase", phrase: words.phrase,
        label: <>{text("prefix")}「<b>{text("phrase")}</b>」{text("suffix")}</> };
      case "check": return { type: "check", label: text("ack") };
      case "reason": return { type: "reason", minimum: config.minimum, label: text("reason"),
        suggestions: config.suggestions?.map(key => ({ label: text(key), value: words[key] })) };
      case "wait": return { type: "wait", seconds: config.seconds };
      default: return { type: "none" };
    }
  };
  function summary() {
    if (detail === "none") return null;
    const kind = show ? config.summary : "subject";
    if (!kind) return null;
    if (kind === "merge" || kind === "compare") {
      const columns = kind === "compare" ? ["before", "after"] : ["local", "cloud", "merged"];
      return <>
        <div style={{ ...box, justifyContent: "space-around", gap: 6, textAlign: "center" }}>
          {columns.map((key, index) => <div key={key} style={{ ...row, flex: 1, flexWrap: "nowrap", gap: 6 }}>
            {index > 0 && icon("connector" + index, 16)}
            <div style={{ flex: 1 }}>{icon(key)}<div style={note}>{text(key)}</div><b>{text(key + "Value")}</b></div>
          </div>)}
        </div>
        {words.tip && <div style={note}>{text("tip")}</div>}
      </>;
    }
    const name = show ? "subject" : "custom";
    return <div style={box}>
      {icon(name, 28)}
      <div style={{ flex: "1 1 110px", minWidth: 0 }}>
        <b>{text(name)}</b><div style={note}>{text(name + "Info")}</div>
      </div>
      {show && words.folder && <span style={{ ...row, ...note, gap: 5 }}>{icon("folder", 15)}{text("folder")}</span>}
      {kind === "progress" && <><b>68%</b><progress value={68} max={100} style={{ width: "100%", height: 8 }} /></>}
    </div>;
  }
  function change(key: string, checked: boolean) {
    agree(false);
    select(previous => config.multiple
      ? checked ? [...previous, key] : previous.filter(item => item !== key)
      : [key]);
  }
  const tally = id === "refund" ? money(amount) : count + (id === "devices" ? " 台设备" : " 件");
  const primary = overwrite ? "replaceAction" : show && id === "upload" && selected.includes("drop") ? "dropAction" : "yes";
  const quantity = id === "history" ? selected.includes("week") ? 3 : 4 : count;
  const action = !show && words[primary].includes("{数量}") ? words.trigger : words[primary].replaceAll("{数量}", String(quantity));
  return <ConfirmDialog {...appearance} {...props} open={open} title={text("title")} icon={icon("symbol", 24)}
    description={words.body && text("body")} gate={gate()} scopeKey={selection.selectedIds.join(",")}
    closeIcon={icon("close", 16)} submittingText={words.busy}
    retryText={<>{icon("retry", 16)}{text("retry")}</>} failureTitle={<>{icon("failed", 16)}{text("failed")}</>}
    disabled={(rows.length > 0 && !count) || (overwrite && !agreed)}
    cancelText={<>{icon("no", 16)}{text("no")}</>}
    confirmText={<>{icon("yes", 16)}{text(primary, action)}</>}
    extraAction={words.alt.trim() ? { label: <>{icon("alt", 16)}{text("alt")}</>, onClick: onExtra } : undefined}
    onConfirm={request => onSubmit(request, selection)} onSuccess={() => onDone(selection)}>
    {summary()}
    {!!rows.length && <div role="group" aria-label={words.group}>
      {words.group && <div style={note}>{text("group")}</div>}
      <div style={id === "access" ? { ...row, marginTop: 7 } : { display: "grid" }}>
        {rows.map(item => {
          const key = item.id;
          const chosen = selected.includes(key);
          return <label key={key} style={id === "access" ? { ...field, justifyContent: "center", padding: "7px",
            borderRadius: 8, background: "var(--cd-tint)", flex: "1 1 auto", border: "1px solid " +
              (chosen ? "var(--cd-accent)" : "var(--cd-line)") } : { ...field, opacity: item.locked ? .6 : 1,
              cursor: item.locked ? "not-allowed" : "pointer", borderBottom: "1px solid var(--cd-line)" }}>
            <input name={group} type={config.multiple ? "checkbox" : "radio"} style={control} checked={chosen}
              disabled={item.locked} onChange={e => change(key, e.target.checked)} />
            <span style={id === "access" ? undefined : { flex: "1 1 95px" }}>{text(key)}</span>
            {item.cents !== undefined ? money(item.cents) : words[key + "Meta"] && <span style={note}>{text(key + "Meta")}</span>}
          </label>;
        })}
      </div>
      {config.multiple && <div style={{ ...row, justifyContent: "space-between", paddingTop: 12 }} aria-live="polite">
        {text("tally")}<strong>{tally}</strong>
      </div>}
      {overwrite && <label style={field}><input style={control} type="checkbox" checked={agreed}
        onChange={e => agree(e.target.checked)} /><span style={{ flex: 1 }}>{text("overwrite")}</span></label>}
    </div>}
  </ConfirmDialog>;
}
