import { useState } from "react";
import { Button, Input, Segmented, Slider, Switch } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import type { SceneConfig } from "./Example";
import { editLabel, optional, wordLimit, type Field } from "./fields";
import { simulations, type Simulation } from "./mock";

function Range({ name, value, min, max, change }: {
  name: string; value: number; min: number; max: number; change: (value: number) => void;
}) {
  const [local, setLocal] = useState<number>();
  return <div>{name} · {local ?? value} px
    <Slider aria-label={name} min={min} max={max} value={local ?? value}
      onChange={setLocal} onChangeComplete={v => { change(v); setLocal(undefined); }} />
  </div>;
}

function Word({ field, value, onChange }: { field: string; value: string; onChange: (value: string) => void }) {
  const [empty, setEmpty] = useState(false);
  const props = {
    value: empty ? "" : value, maxLength: wordLimit(field),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const text = e.target.value;
      const invalid = !optional(field) && !text.trim();
      setEmpty(invalid);
      if (!invalid) onChange(text);
    },
    onBlur: () => setEmpty(false),
  };
  return <label className="grid min-w-0 gap-1">{editLabel(field)}
    {field === "body" ? <Input.TextArea {...props} rows={3} /> : <Input {...props} />}
  </label>;
}

const toggles = [
  ["showClose", "显示关闭按钮"],
  ["mask", "显示遮罩"], ["maskClosable", "点击遮罩关闭"], ["primaryFirst", "确认按钮在左"],
] as const;

export function Settings({ config, update, edit, flow, setFlow, latency, setLatency, locked, stage }: {
  config: SceneConfig; update: (config: SceneConfig) => void; edit: (field: Field) => void;
  flow: Simulation; setFlow: (flow: Simulation) => void; latency: number; setLatency: (ms: number) => void;
  locked: boolean; stage: string;
}) {
  const [tab, setTab] = useState("文案");
  const { words, appearance, gate, detail } = config;
  const setLook = (patch: Partial<typeof appearance>) => update({ ...config, appearance: { ...appearance, ...patch } });
  const word = (field: string) => <Word key={field} field={field} value={words[field]}
    onChange={text => update({ ...config, words: { ...words, [field]: text } })} />;
  return <div className="grid min-w-0 content-start gap-4 text-sm">
    <Segmented block value={tab} onChange={setTab} options={["文案", "交互", "外观", "模拟"]} />
    <div className="grid min-w-0 gap-3" inert={locked}>
      {tab === "文案" && <>
        {word("title")}{word("body")}
        <div className="grid grid-cols-2 gap-2">{word("no")}{word("yes")}</div>
        {word("alt")}{word("busy")}
        <span>内容区</span>
        <Segmented<SceneConfig["detail"]> block value={detail} onChange={next => update({ ...config, detail: next })}
          options={[{ value: "scene", label: "业务示例" }, { value: "text", label: "自定义卡片" }, { value: "none", label: "仅文案" }]} />
        {detail === "text" && <>{word("custom")}{word("customInfo")}</>}
        {detail === "scene" && words.subject && <>{word("subject")}{word("subjectInfo")}</>}
        <div className="flex flex-wrap gap-2">
          {["symbol", "yes", "no", ...(words.alt ? ["alt"] : [])].map(key =>
            <Button size="small" key={key} onClick={() => edit({ kind: "icon", key })}>
              {key === "symbol" ? "标题图标" : editLabel(key) + "图标"}
            </Button>)}
        </div>
      </>}
      {tab === "交互" && <>
        <span>确认条件</span>
        <DropdownSelect<SceneConfig["gate"]> aria-label="确认条件" value={gate} onChange={next => { if (next) update({ ...config, gate: next }); }}
          options={[{ value: "none", label: "直接确认" }, { value: "check", label: "勾选确认" }, { value: "phrase", label: "输入指定文字" },
            { value: "reason", label: "填写理由" }, { value: "wait", label: "倒计时解锁" }]} />
        {gate === "check" && word("ack")}
        {gate === "phrase" && word("phrase")}
        {gate === "reason" && <><span>最少字数</span>
          <Segmented block options={[1, 4, 6, 10, 20]} value={config.minimum} onChange={minimum => update({ ...config, minimum })} /></>}
        {gate === "wait" && <><span>等待秒数 · 结束后仍需手动确认</span>
          <Segmented block options={[2, 3, 5, 10]} value={config.seconds} onChange={seconds => update({ ...config, seconds })} /></>}
        <span>弹窗位置</span>
        <Segmented<"center" | "sheet"> block value={appearance.layout} onChange={layout => setLook({ layout })}
          options={[{ label: "居中弹窗", value: "center" }, { label: "底部弹出", value: "sheet" }]} />
        {toggles.map(([key, label]) => (key !== "primaryFirst" || appearance.layout === "center") &&
          <label key={key} className="flex justify-between gap-2">{label}
            <Switch aria-label={label} checked={appearance[key]} disabled={key === "maskClosable" && !appearance.mask}
              onChange={v => setLook({ [key]: v })} />
          </label>)}
      </>}
      {tab === "外观" && <>
        <Segmented<"auto" | "light" | "dark"> block value={appearance.theme} onChange={theme => setLook({ theme })}
          options={[{ label: "跟随", value: "auto" }, { label: "白天", value: "light" }, { label: "夜间", value: "dark" }]} />
        <div className="flex items-center justify-between"><label htmlFor="dialog-color">主题色</label>
          <IconColorPicker id="dialog-color" value={appearance.accent ?? "#206ce7"} onCommit={accent => setLook({ accent })} />
        </div>
        <Range name="宽度" value={appearance.width ?? 442} min={300} max={660} change={width => setLook({ width })} />
        <Range name="圆角" value={appearance.radius ?? 17} min={0} max={36} change={radius => setLook({ radius })} />
        <label className="flex justify-between">圆形标题图标
          <Switch aria-label="圆形标题图标" checked={appearance.roundIcon} onChange={roundIcon => setLook({ roundIcon })} />
        </label>
      </>}
      {tab === "模拟" && <>
        <span>首次提交结果</span>
        <DropdownSelect<Simulation> aria-label="首次提交结果" options={[...simulations]} value={flow}
          onChange={v => { if (v) setFlow(v); }} />
        <span>模拟处理时间</span>
        <Segmented block value={latency} options={[{ value: 300, label: "快" }, { value: 850, label: "常规" },
          { value: 2000, label: "慢" }]} onChange={setLatency} />
        <p className="rounded-xl bg-app-page p-3 leading-6">{simulations.find(x => x.value === flow)?.info}</p>
        <p className="text-app-secondary">故障只在每轮演示首次提交时触发。模拟设置不会写入复制代码或收藏。</p>
      </>}
    </div>
    <p role="status" className="rounded-xl bg-app-page px-3 py-2 text-app-secondary">当前进度 · {stage}</p>
  </div>;
}
