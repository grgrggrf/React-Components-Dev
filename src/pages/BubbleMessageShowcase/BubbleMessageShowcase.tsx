import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useCallback, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { Button, Input, Modal, Slider, Switch } from "antd";
import { BubbleMessage, bubblePresets, useBubbleMessage } from "../../uiComponents/BubbleMessage";
import type { BubbleAnimation, BubbleEditorHandle, BubbleKind, BubbleOptions } from "../../uiComponents/BubbleMessage";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { IconPicker } from "../../components/IconPicker/IconPicker";
import { getLibraryIcon } from "../../components/IconPicker/libraryArtwork";
import { copyText } from "../../utils/copyText/copyText";
import { componentCode, iconModes, initialSettings, kinds, messageProps } from "./config";
import type { MessageSettings } from "./config";
import styles from "./studio.module.css";

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
      <DropdownSelect<T>
        id={id}
        aria-label={label}
        width="100%"
        animation="none"
        value={value}
        options={(Object.keys(options) as T[]).map((v) => ({ value: v, label: options[v] }))}
        onChange={(v) => {
          if (v !== undefined) onChange(v);
        }}
      />
    </div>
  );
}
function Range({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "px",
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between">
        <span>{label}</span>
        <span className="text-app-secondary">
          {unit === "秒" && value === 0 ? "常驻" : value + " " + unit}
        </span>
      </div>
      <Slider ariaLabelForHandle={label} value={value} min={min} max={max} step={step} disabled={disabled} onChange={onChange} />
    </div>
  );
}
const animationOptions: Record<BubbleAnimation, string> = {
  fade: "渐显 / 渐隐",
  "slide-up": "向上滑入 / 滑出",
  "slide-down": "向下滑入 / 滑出",
  scale: "缩放出现 / 消失",
};
const defaults = {
  duration: 6, placement: "bottom", merge: true, closable: true, pauseOnHover: false,
  animated: true, animation: "fade", animationDuration: 220,
} satisfies BubbleOptions;
export default function BubbleMessageShowcase() {
  const [settings, setSettings] = usePresetState("settings", initialSettings);
  const [kind, setKind] = usePresetState<BubbleKind>("kind", "custom");
  const [behavior, setBehavior] = usePresetState<Required<Omit<BubbleOptions, "getContainer">>>("behavior", defaults);
  const [picker, setPicker] = useState(false),
    [codeOpen, setCodeOpen] = useState(false),
    [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"内容" | "外观" | "弹出行为">("内容");
  const editor = useRef<BubbleEditorHandle>(null);
  const [sampleVisible, setSampleVisible] = useState(true);
  const [pickerForPopup, setPickerForPopup] = useState(false);
  const custom = kind === "custom";
  const uploadVersions = useRef<Partial<Record<BubbleKind, number>>>({});
  const stage = useRef<HTMLDivElement>(null);
  const getContainer = useCallback(() => stage.current ?? document.body, []);
  const { holder, show, refresh, clear } = useBubbleMessage({ ...behavior, getContainer });
  const id = useId();
  const s = settings[kind],
    lib = getLibraryIcon(s.library.id);
  function previewProps(showSampleOnEdit = true) {
    const props = messageProps(kind, s);
    if (!custom) return props;
    return {
      ...props,
      onTextChange: (field: "text" | "description", value: string) => patch({ [field]: value }, kind, showSampleOnEdit),
      onEditIcon: () => openIconPicker(!showSampleOnEdit),
    };
  }
  const refreshPreview = useEffectEvent(() => refresh(previewProps(false)));
  useEffect(() => {
    refreshPreview();
  }, [kind, s]);
  const usesIcon = s.mode !== "none";
  const tintable = usesIcon && s.mode !== "image" && (s.mode !== "library" || lib?.style === "business");
  function patch(p: Partial<MessageSettings>, target = kind, showSample = true) {
    if (target === "custom" && showSample) setSampleVisible(true);
    setSettings((previous) => ({ ...previous, [target]: { ...previous[target], ...p } }));
  }
  function openIconPicker(forPopup = false) {
    setPickerForPopup(forPopup);
    setPicker(true);
  }
  async function upload(file: File) {
    const target = kind,
      version = (uploadVersions.current[target] ?? 0) + 1;
    uploadVersions.current[target] = version;
    try {
      if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type))
        throw Error("请选择 PNG、JPG、WebP 或 SVG 图片。");
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(Error("图片读取失败。"));
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = src;
      await image.decode();
      if (uploadVersions.current[target] === version) patch({ image: src, filename: file.name }, target);
    } catch (e) {
      if (uploadVersions.current[target] === version)
        setNotice(
          e instanceof Error && e.message.startsWith("请选择") ? e.message : "无法读取图片，请重新选择。",
        );
    }
  }
  async function copy() {
    if (await copyText(componentCode(settings, behavior))) setNotice("已复制五种消息及弹出配置。");
    else {
      setCodeOpen(true);
      setNotice("请手动复制下方组件代码。");
    }
  }
  const iconControls = <>
          <Choice
            label="图标"
            value={s.mode}
            options={iconModes}
            onChange={(mode) => {
              patch({ mode });
              if (!custom) setPicker(mode === "library");
            }}
          />
          {s.mode === "library" && (
            <>
              {!custom && <Button aria-expanded={picker} onClick={() => setPicker(!picker)}>
                选择图标 · {lib?.label ?? "图标库"}
              </Button>}
              {(custom || picker) && (
                <IconPicker
                  searchLabel="搜索消息图标"
                  choice={s.library}
                  onChange={(library) => {
                    const item = getLibraryIcon(library.id);
                    patch(item?.style === "business" && library.color ? { library, iconColor: library.color } : { library }, kind, !pickerForPopup);
                    if (!custom) setPicker(false);
                  }}
                />
              )}
            </>
          )}
          {s.mode === "symbol" && (
            <label className="grid gap-1">
              自定义字符
              <Input value={s.symbol} maxLength={16} onChange={(e) => patch({ symbol: e.target.value })} />
            </label>
          )}
          {s.mode === "image" && (
            <label className="grid min-w-0 gap-1">
              选择图标图片
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void upload(file);
                }}
              />
              <small>{s.filename || "PNG、JPG、WebP 或 SVG"}</small>
            </label>
          )}
  </>;
  function beginEdit(field: "text" | "description" | "icon") {
    clear();
    setSampleVisible(true);
    if (field === "icon") openIconPicker();
    else editor.current?.editText(field);
  }
  return (
    <main className="mx-auto grid max-w-6xl gap-4 text-app-text">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold"><WorkbenchText>气泡消息</WorkbenchText></h1>
        <PresetButton code={() => componentCode(settings, behavior)} summary={kind}
          params={{ settings, kind, behavior }}>
          <Button type="primary" onClick={copy}>
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>
      </header>
      <div className="grid items-start rounded-xl border border-app-border bg-app-surface lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,.85fr)]">
        <section className="grid min-w-0 gap-3 p-4">
          <h2 className="font-semibold"><WorkbenchText>状态样式</WorkbenchText></h2>
          <div role="group" aria-label="选择消息状态" className="grid gap-2">
            {kinds.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                className="grid w-full cursor-pointer grid-cols-[3.5em_minmax(0,1fr)] items-center gap-2 rounded-lg border border-transparent p-1.5 text-left aria-pressed:border-app-border aria-pressed:bg-app-page"
                onClick={() => {
                  if (kind !== k) clear();
                  if (k === "custom") setSampleVisible(true);
                  setKind(k);
                  setPicker(false);
                }}
              >
                <span className="text-xs text-app-secondary">{bubblePresets[k].label}</span>
                <BubbleMessage {...messageProps(k, settings[k])} />
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <h2 className="font-semibold"><WorkbenchText>弹出预览</WorkbenchText></h2>
            <Button disabled={!s.text.trim() && !(custom && s.description.trim())} type="primary" onClick={() => {
              if (custom) setSampleVisible(false);
              show(previewProps(false));
            }}>
              弹出消息
            </Button>
          </div>
          <div ref={stage} className={styles.stage} data-placement={behavior.placement}>
            {custom && <div className={styles.sample} hidden={!sampleVisible}>
              <BubbleMessage {...previewProps()} ref={editor} onClose={behavior.closable ? () => setSampleVisible(false) : undefined} />
            </div>}
            {holder}
          </div>
          {custom && <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => beginEdit("icon")}>更换图标</Button>
            <Button onClick={() => beginEdit("text")}>编辑文字</Button>
            <span className="text-xs text-app-secondary">双击预览中的文字或图标即可编辑</span>
          </div>}
        </section>
        <aside className="grid min-w-0 gap-3 border-t border-app-border p-4 text-sm lg:border-t-0 lg:border-l">
          <h2 className="font-semibold">{bubblePresets[kind].label}消息参数</h2>
          {custom && <div className="flex flex-wrap gap-2" role="group" aria-label="自定义消息参数">
            {(["内容", "外观", "弹出行为"] as const).map(t => <Button key={t} aria-pressed={tab === t}
              type={tab === t ? "primary" : "default"} onClick={() => setTab(t)}>{t}</Button>)}
          </div>}
          <div className="grid gap-3" hidden={custom && tab !== "内容"}>
          <label className="grid gap-1">
            消息文字
            <Input value={s.text} maxLength={custom ? 180 : 120} onChange={(e) => patch({ text: e.target.value })} />
          </label>
          {custom && <label className="grid gap-1">补充说明（选填）
            <Input.TextArea value={s.description} maxLength={360} rows={2} onChange={e => patch({ description: e.target.value })} />
          </label>}
          {custom ? <Button onClick={() => openIconPicker()}>编辑图标 · {s.mode === "library" ? lib?.label : iconModes[s.mode]}</Button> : iconControls}
          {custom && usesIcon && <Choice label="图标位置" value={s.iconPosition} options={{ left: "文字左侧", right: "文字右侧" }} onChange={iconPosition => patch({ iconPosition })} />}
          </div>
          <div className="grid gap-3" hidden={custom && tab !== "外观"}>
          {usesIcon && (
            <Range
              label="图标大小"
              min={12}
              max={48}
              value={s.iconSize}
              onChange={(iconSize) => patch({ iconSize })}
            />
          )}
          <div className="flex flex-wrap gap-4">
            {(
              [
                ["color", "文字颜色"],
                ["background", "背景颜色"],
                ["borderColor", "边框颜色"],
                ["iconColor", "图标颜色"],
              ] as const
            ).map(
              ([key, name]) =>
                (key !== "iconColor" || tintable) && (key !== "borderColor" || custom) && (
                  <div key={kind + key} className="grid gap-1">
                    <label htmlFor={id + key}>{name}</label>
                    <IconColorPicker
                      id={id + key}
                      value={s[key]}
                      onCommit={(value) => patch({ [key]: value })}
                    />
                  </div>
                ),
            )}
          </div>
          <h2 className="border-t border-app-border pt-3 font-semibold"><WorkbenchText>消息框尺寸</WorkbenchText></h2>
          <Choice
            label="宽度模式"
            value={s.fixedWidth ? "fixed" : "auto"}
            options={{ auto: "随内容自适应", fixed: "自定义宽度" }}
            onChange={(v) => patch({ fixedWidth: v === "fixed" })}
          />
          {s.fixedWidth && (
            <Range
              label="宽度"
              min={140}
              max={520}
              step={4}
              value={s.width}
              onChange={(width) => patch({ width })}
            />
          )}
          <Range
            label="最小高度"
            min={32}
            max={100}
            step={custom ? 1 : 2}
            value={s.minHeight}
            onChange={(minHeight) => patch({ minHeight })}
          />
          {custom && <>
            {([["fontSize","文字大小",12,26],["gap","内容间距",0,24],["radius","圆角",0,36],["borderWidth","边框粗细",0,4]] as const).map(([key,label,min,max]) =>
              <Range key={key} label={label} min={min} max={max} value={s[key]} onChange={value => patch({ [key]: value })} />)}
            <label className="flex items-center gap-2"><Switch aria-label="投影" checked={s.shadow} onChange={shadow => patch({ shadow })} />投影</label>
          </>}
          </div>
          <div className="grid gap-3" hidden={custom && tab !== "弹出行为"}>
          <h2 className="border-t border-app-border pt-3 font-semibold"><WorkbenchText>弹出行为</WorkbenchText></h2>
          <Range
            label="停留时间"
            min={0}
            max={10}
            unit="秒"
            value={behavior.duration}
            onChange={(duration) =>
              setBehavior((b) => ({ ...b, duration, closable: duration === 0 || b.closable }))
            }
          />
          <Choice
            label="弹出位置"
            value={behavior.placement}
            options={{ top: "顶部居中", bottom: "底部居中" }}
            onChange={(placement) => setBehavior((b) => ({ ...b, placement }))}
          />
          <label className="flex items-center gap-2">
            <Switch
              aria-label="显示关闭按钮"
              checked={behavior.closable}
              disabled={behavior.duration === 0}
              onChange={(closable) => setBehavior((b) => ({ ...b, closable }))}
            />
            显示关闭按钮
          </label>
          <label className="flex items-center gap-2">
            <Switch
              aria-label="合并相同消息并重新计时"
              checked={behavior.merge}
              onChange={(merge) => setBehavior((b) => ({ ...b, merge }))}
            />
            合并相同消息并重新计时
          </label>
          <label className="flex items-center gap-2"><Switch aria-label="悬停时暂停计时" checked={behavior.pauseOnHover}
            onChange={pauseOnHover => setBehavior(b => ({ ...b, pauseOnHover }))} />悬停时暂停计时</label>
          <h2 className="border-t border-app-border pt-3 font-semibold"><WorkbenchText>出现与消失动画</WorkbenchText></h2>
          <label className="flex items-center gap-2"><Switch aria-label="启用气泡动画" checked={behavior.animated}
            onChange={animated => setBehavior(b => ({ ...b, animated }))} />启用动画</label>
          <Choice label="动画效果" value={behavior.animation} options={animationOptions}
            onChange={animation => setBehavior(b => ({ ...b, animation }))} />
          <Range label="动画时长" min={0} max={1000} step={20} unit="ms" disabled={!behavior.animated}
            value={behavior.animationDuration} onChange={animationDuration => setBehavior(b => ({ ...b, animationDuration }))} />
          </div>
        </aside>
      </div>
      {custom && <Modal title="编辑气泡图标" open={picker} onCancel={() => { setPicker(false); setPickerForPopup(false); }}
        maskClosable footer={<Button type="primary" onClick={() => { setPicker(false); setPickerForPopup(false); }}>完成</Button>}>
        <div className="grid gap-3">{picker && iconControls}</div>
      </Modal>}
      {notice && (
        <p role="status" className="text-sm text-app-secondary">
          {notice}
        </p>
      )}
      <details
        className="rounded-lg border border-app-border bg-app-surface p-3"
        open={codeOpen}
        onToggle={(e) => setCodeOpen(e.currentTarget.open)}
      >
        <summary className="cursor-pointer">查看当前组件代码</summary>
        {codeOpen && (
          <textarea
            readOnly
            aria-label="当前组件代码"
            value={componentCode(settings, behavior)}
            className="mt-2 h-60 w-full rounded bg-app-page p-2 font-mono text-xs"
          />
        )}
      </details>
    </main>
  );
}
