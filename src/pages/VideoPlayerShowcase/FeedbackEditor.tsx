import { useState } from "react";
import { Button, Input, InputNumber, Segmented, Switch } from "antd";
import { IconPicker } from "../../components/IconPicker/IconPicker";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { videoActionDefaults, videoStatusDefaults } from "../../uiComponents/VideoPlayer/feedback";
import { actionNames, isStatus, stateNames, type CustomItem, type EditKey, type FeedbackDraft, type Scene } from "./feedbackConfig";

const names = { ...stateNames, ...actionNames };
const items = (Object.keys(names) as EditKey[]).map(value => ({
  value, label: (isStatus(value) ? "状态 · " : "按钮 · ") + names[value],
}));
const controls = [
  ["delayMs", "提示延迟 (ms)", 0, 3000, 50],
  ["timeoutMs", "跳转超时 (ms)", 1000, 120000, 1000],
  ["metadataTimeoutMs", "首次加载超时 (ms)", 1000, 120000, 1000],
  ["iconSize", "图标大小 (px)", 24, 96, 2],
  ["maskOpacity", "加载遮罩 (%)", 0, 100, 1],
] as const;

export function FeedbackEditor({ value, change, simulate }: {
  value: FeedbackDraft; change: (next: FeedbackDraft) => void; simulate: (scene: Scene) => void;
}) {
  const [key, setKey] = useState<EditKey>("loading");
  const current = value.custom[key] ?? {};
  const label = isStatus(key) ? videoStatusDefaults[key].title : videoActionDefaults[key];
  const iconMode = current.icon === null ? "隐藏" : current.icon ? "图标库" : "默认";
  function update(patch: CustomItem) {
    change({ ...value, custom: { ...value.custom, [key]: { ...current, ...patch } } });
  }
  function preview() {
    const actionScene = { retry: "timeout", back: "timeout", author: "damaged", support: "missing", next: "removed" } as const;
    simulate(isStatus(key) ? key : actionScene[key]);
  }
  return <details open className="border-t border-app-border pt-4">
    <summary className="cursor-pointer font-semibold">加载与异常提示</summary>
    <div className="mt-3 grid gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <DropdownSelect<EditKey> aria-label="要编辑的状态或按钮" value={key} options={items} animation="none"
          onChange={next => { if (next) setKey(next); }} />
        <Button onClick={preview}>预览此项</Button>
      </div>
      <label className="grid gap-1">{isStatus(key) ? "提示标题" : "按钮文字"}
        <Input placeholder={label} value={current.title ?? ""} onChange={e => update({ title: e.target.value || undefined })} />
      </label>
      {isStatus(key) && <label className="grid gap-1">说明文字
        <Input.TextArea rows={2} placeholder={current.description === "" ? "已隐藏说明" : videoStatusDefaults[key].description || "可选说明"}
          value={current.description ?? ""} onChange={e => update({ description: e.target.value })} />
      </label>}
      <p className="text-xs leading-5">{"可插入 {from} 原进度、{target} 目标进度和 {seconds} 超时秒数。清空说明可隐藏该行。"}</p>
      <Segmented block aria-label="提示图标" options={["默认", "图标库", "隐藏"]} value={iconMode}
        onChange={mode => update({ icon: mode === "隐藏" ? null : mode === "图标库" ? { id: "common-cartoon-star" } : undefined })} />
      {current.icon && <IconPicker key={key} choice={current.icon} searchLabel="搜索提示图标" onChange={icon => update({ icon })} />}
      <Button onClick={() => change({ ...value, custom: { ...value.custom, [key]: undefined } })}>恢复此项默认图标与文字</Button>
      <div className="grid grid-cols-2 gap-2">
        {controls.map(([name, text, min, max, step]) => <label key={name} className="grid min-w-0 gap-1 text-sm">
          {text}<InputNumber min={min} max={max} step={step} precision={0} value={value[name]} style={{ width: "100%" }}
            onChange={next => { if (typeof next === "number") change({ ...value, [name]: next }); }} />
        </label>)}
      </div>
      {([["showTime", "显示跳转起止时间"], ["contactAuthor", "提供联系作者入口"], ["contactSupport", "提供联系客服入口"]] as const)
        .map(([name, text]) => <label key={name} className="flex justify-between gap-2">{text}
          <Switch aria-label={text} checked={value[name]} onChange={checked => change({ ...value, [name]: checked })} />
        </label>)}
    </div>
  </details>;
}
