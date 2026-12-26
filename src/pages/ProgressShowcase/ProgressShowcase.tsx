import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useCallback, useRef, useState } from "react";
import { Button, ColorPicker, Segmented, Slider, Switch, message } from "antd";
import { DropdownSelect, ProgressBar } from "../../uiComponents";
import type { ProgressBarProps, ProgressMode, ProgressTaskStatus } from "../../uiComponents";
import { copyText } from "../../utils/copyText/copyText";
import styles from "./ProgressShowcase.module.css";

const examples = {
  simulated: ["模拟进度", "导出报表"], seek: ["滑动进度", "视频预览"], measured: ["真实进度", "上传素材包.zip"],
  buffer: ["缓冲进度", "在线播放"], indeterminate: ["不定进度", "查找可用设备"], stages: ["分阶段", "发布新版本"],
} satisfies Record<ProgressMode, string[]>;
const modes = Object.keys(examples) as ProgressMode[];
const stageNames = ["校验", "构建", "上传", "发布"];
const lengths = Array.from({ length: 15 }, (_, i) => ({ value: i + 1, label: (i + 1) + " 秒" }));
const box = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-5";
const row = "flex flex-wrap items-center justify-between gap-2";
function playback(percent: number) {
  const seconds = Math.round(percent * 3);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function RangeField({ label, value, max, min = 0, unit, onChange }: {
  label: string; value: number; max: number; min?: number; unit: string; onChange: (n: number) => void;
}) {
  return <div><div className={row}><span>{label}</span><output>{value}{unit}</output></div>
    <Slider ariaLabelForHandle={label} value={value} min={min} max={max} onChange={onChange} /></div>;
}

function usage(config: ProgressBarProps, current: number) {
  const interactive = config.mode === "seek" || config.mode === "buffer";
  const task = config.mode === "simulated" || config.mode === "indeterminate";
  const hasStages = config.mode === "stages" && !!config.stages?.length;
  const adjustable = interactive || config.mode === "measured" || hasStages;
  const lines = [
    ...(adjustable || task ? ['import { useState } from "react";'] : []),
    `import { ProgressBar${task ? ", type ProgressTaskStatus" : ""} } from "./uiComponents/ProgressBar/ProgressBar";`,
    "", "export default function ProgressExample() {",
  ];
  if (adjustable) lines.push(`  const [value, setValue] = useState(${current});`);
  if (config.mode === "buffer") lines.push(`  const [buffered, setBuffered] = useState(${config.buffered});`);
  if (task) lines.push(`  const [status, setStatus] = useState<ProgressTaskStatus>("${config.mode === "simulated" ? "idle" : "running"}");`);
  if (config.mode === "simulated") lines.push("  const [runId, setRunId] = useState(0);");
  if (interactive) lines.push("  function formatValue(percent: number) {",
    "    const seconds = Math.round(percent * 3);",
    '    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");', "  }");
  lines.push("  return <div>", "    <ProgressBar");
  for (const [key, value] of Object.entries(config)) {
    lines.push(`      ${key}={${key === "buffered" ? "buffered" : JSON.stringify(value)}}`);
  }
  if (adjustable) lines.push("      value={value}");
  if (interactive) {
    lines.push("      formatValue={formatValue}", config.mode === "buffer"
      ? "      onChange={next => { setValue(next); setBuffered(previous => Math.max(previous, next)); }}"
      : "      onChange={setValue}");
  }
  if (task) lines.push("      status={status}");
  if (config.mode === "simulated") lines.push("      runId={runId}");
  lines.push("    />");
  if (config.mode === "simulated") lines.push(
    '    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 24 }}>',
    '      <button onClick={() => { setRunId(n => n + 1); setStatus("running"); }}>开始或重试</button>',
    '      <button disabled={status !== "running"} onClick={() => setStatus("paused")}>暂停</button>',
    '      <button disabled={status !== "paused"} onClick={() => setStatus("running")}>继续</button>',
    '      {/* 业务接入时，在任务的成功和失败回调中设置相应状态。 */}',
    '      <button onClick={() => setStatus("success")}>任务成功</button>',
    '      <button onClick={() => setStatus("error")}>任务失败</button>',
    '    </div>');
  if (config.mode === "indeterminate") lines.push('    <button onClick={() => setStatus(status === "success" ? "running" : "success")}>{status === "success" ? "重新查找" : "收到结果"}</button>');
  if (config.mode === "measured") lines.push(`    <input aria-label="已传输量" type="range" min={0} max={${config.total}} value={value} onChange={e => setValue(Number(e.target.value))} />`);
  if (hasStages) lines.push(`    <button onClick={() => setValue(n => n >= ${config.stages?.length} ? 0 : n + 1)}>{value >= ${config.stages?.length} ? "重新发布" : "下一阶段"}</button>`);
  lines.push("  </div>;", "}");
  return lines.join("\n");
}

export default function ProgressShowcase() {
  const [mode, setMode] = usePresetState<ProgressMode>("mode", "simulated");
  const [pattern, setPattern] = usePresetState<"fixed" | "schedule">("pattern", "schedule");
  const [schedule, setSchedule] = usePresetState("schedule", [5, 20, 25, 25, 25]);
  const [showScrollbar, setShowScrollbar] = usePresetState("showScrollbar", false);
  const [rate, setRate] = usePresetState("rate", 15), [cap, setCap] = usePresetState("cap", 99);
  const [shape, setShape] = usePresetState<"line" | "circle">("shape", "line");
  const [status, setStatus] = useState<ProgressTaskStatus>("idle");
  const [runId, setRunId] = useState(0);
  const [tick, setTick] = useState({ elapsed: 0, waiting: false });
  const [seek, setSeek] = usePresetState("seek", 35), [played, setPlayed] = usePresetState("played", 25), [cached, setCached] = usePresetState("cached", 70);
  const [step, setStep] = usePresetState("step", 1), [bytes, setBytes] = usePresetState("bytes", 32), [stage, setStage] = usePresetState("stage", 0);
  const [color, setColor] = usePresetState("color", "#2864dc"), [trackColor, setTrackColor] = usePresetState("trackColor", "#d8e3ef");
  const [thickness, setThickness] = usePresetState("thickness", 8);
  const [emptyStages, setEmptyStages] = usePresetState("emptyStages", false);
  const [messageApi, messages] = message.useMessage();
  const details = useRef<HTMLDetailsElement>(null);
  const total = schedule.reduce((sum, n) => sum + n, 0);
  const simulated = mode === "simulated", media = mode === "seek" || mode === "buffer";
  const current = mode === "seek" ? seek : mode === "buffer" ? played : mode === "stages" ? stage : bytes;
  const config: ProgressBarProps = { mode, label: examples[mode][1], color, trackColor, thickness };
  if (simulated || mode === "measured") config.shape = shape;
  if (simulated) {
    config.cap = cap;
    if (pattern === "schedule") config.schedule = schedule; else config.rate = rate;
  }
  if (media) { config.step = step; config.total = 100; }
  if (mode === "buffer") config.buffered = cached;
  if (mode === "measured") { config.total = 80; config.unit = " MB"; }
  if (mode === "stages") config.stages = emptyStages ? [] : stageNames;
  const snippet = usage(config, current);
  const onTick = useCallback((elapsed: number, _percent: number, waiting: boolean) => {
    setTick(previous => previous.elapsed === elapsed && previous.waiting === waiting ? previous : { elapsed, waiting });
  }, []);
  function reset(next: ProgressTaskStatus = "idle") {
    setStatus(next); setRunId(n => n + 1); setTick({ elapsed: 0, waiting: false });
  }
  function updatePlan(values: number[]) { setSchedule(values); reset(); }
  async function copy() {
    if (await copyText(snippet)) messageApi.success("已复制当前配置的进度条");
    else { if (details.current) details.current.open = true; messageApi.warning("请手动复制下方代码。"); }
  }

  return <main className="mx-auto max-w-6xl space-y-4 p-2 text-app-text sm:p-4">
    {messages}<h1 className="text-2xl font-semibold"><WorkbenchText>进度条</WorkbenchText></h1>
    <div role="group" aria-label="进度类型" className="flex flex-wrap gap-2">
      {modes.map(m => <Button key={m} aria-pressed={mode === m} type={mode === m ? "primary" : "default"}
        onClick={() => { if (mode !== m) { setMode(m); reset(m === "indeterminate" ? "running" : "idle"); } }}>{examples[m][0]}</Button>)}
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,1fr)]">
      <section className={box + " space-y-5"}><h2 className="font-semibold">{examples[mode][1]}</h2>
        <ProgressBar {...config} value={current} status={status} runId={runId} onSimulationTick={onTick}
          formatValue={media ? playback : undefined} onChange={n => {
            if (mode === "seek") setSeek(n);
            if (mode === "buffer") { setPlayed(n); setCached(old => Math.max(old, n)); }
          }} />
        {simulated && <div className="flex flex-wrap gap-2 pt-[24px]">
          {(status === "idle" || status === "success" || status === "error" || tick.waiting || status === "paused") &&
            <Button type="primary" onClick={() => reset("running")}>{status === "idle" ? "开始任务" : status === "error" ? "重试" : "重新开始"}</Button>}
          {(status === "running" || status === "paused") && <>
            <Button onClick={() => setStatus("success")}>任务成功</Button>
            {!tick.waiting && <Button onClick={() => setStatus(status === "paused" ? "running" : "paused")}>{status === "paused" ? "继续" : "暂停"}</Button>}
            <Button danger onClick={() => setStatus("error")}>任务失败</Button>
          </>}
        </div>}
        {mode === "indeterminate" && <Button onClick={() => setStatus(status === "success" ? "running" : "success")}>{status === "success" ? "重新查找" : "收到结果"}</Button>}
        {mode === "stages" && !emptyStages && <Button onClick={() => setStage(stage >= stageNames.length ? 0 : stage + 1)}>{stage >= stageNames.length ? "重新发布" : "下一阶段"}</Button>}
      </section>
      <section className={box + " space-y-4"}><h2 className="font-semibold"><WorkbenchText>参数</WorkbenchText></h2>
        {mode === "stages" && <label className={row}>模拟暂无阶段
          <Switch aria-label="模拟暂无阶段" checked={emptyStages} onChange={setEmptyStages} /></label>}
        {simulated && <>
          <Segmented<typeof pattern> block aria-label="模拟推进方式" value={pattern} options={[{ value: "fixed", label: "每秒固定" }, { value: "schedule", label: "逐秒设置" }]}
            onChange={v => { setPattern(v); reset(); }} />
          {pattern === "fixed" ? <RangeField label="每秒增加" value={rate} min={1} max={30} unit=" 个百分点" onChange={n => { setRate(n); reset(); }} /> : <>
            <div className={row}><label htmlFor="pg-seconds">计划时长</label><DropdownSelect<number> id="pg-seconds" animation="none" width={110}
              value={schedule.length} options={lengths} onChange={n => { if (n) updatePlan(Array.from({ length: n }, (_, i) => schedule[i] ?? 0)); }} /></div>
            <div className={row}><span>显示滚动条</span><Switch aria-label="显示滚动条" aria-controls="pg-rows" checked={showScrollbar} onChange={setShowScrollbar} /></div>
            <div className={row}><strong>已分配 {total}%</strong><span>剩余 {100 - total}%</span></div>
            <div aria-hidden="true" className="h-1 overflow-hidden rounded bg-app-divider"><div className="h-full bg-app-primary" style={{ width: total + "%" }} /></div>
            <p id="pg-help" className="text-sm text-app-secondary">{total === 100 ? "额度已满，调低任一正值即可重新分配。" : "每行设置该秒新增的百分点。"} 调整计划会重置预览。</p>
            <div id="pg-rows" role="group" aria-label="逐秒增量，可上下滚动" aria-describedby="pg-help" tabIndex={0} className={styles.schedule} data-scrollbar={showScrollbar}>
              {schedule.map((n, i) => {
                const limit = n + 100 - total;
                return <div key={i} className="border-b border-app-divider px-2 py-1" data-current={tick.elapsed === i + 1}>
                  <div className={row}><span>第 {i + 1} 秒</span><output>+{n}%</output></div>
                  <input type="range" className="my-1 block h-6 w-full accent-app-primary" min={0} max={100} value={n} disabled={limit === 0}
                    aria-label={`第 ${i + 1} 秒增加的百分点`} aria-valuetext={`${n} 个百分点，最多 ${limit} 个百分点`}
                    onChange={event => {
                      const slider = event.currentTarget;
                      const next = Math.min(slider.valueAsNumber, limit);
                      if (slider.valueAsNumber > limit) slider.value = String(limit);
                      if (next !== n) updatePlan(schedule.map((value, index) => index === i ? next : value));
                    }} />
                </div>;
              })}
            </div>
          </>}
          <RangeField label="未完成上限" min={50} max={99} value={cap} unit="%" onChange={setCap} />
        </>}
        {media && <div className={row}><label htmlFor="pg-step">调整步长</label><DropdownSelect<number> id="pg-step" animation="none" width={100} value={step}
          options={[1,5,10].map(n => ({ value: n, label: n + "%" }))} onChange={n => n && setStep(n)} /></div>}
        {mode === "measured" && <RangeField label="已传输" unit=" MB" max={80} value={bytes} onChange={setBytes} />}
        {mode === "buffer" && <RangeField label="已缓冲" unit="%" max={100} value={cached} onChange={v => setCached(Math.max(played, v))} />}
        {(simulated || mode === "measured") && <div className={row}><span>外观</span><Segmented<typeof shape> aria-label="外观" value={shape} onChange={setShape}
          options={[{ value:"line", label:"线形" },{ value:"circle", label:"圆环" }]} /></div>}
        {([["进度颜色", color, setColor], ["轨道颜色", trackColor, setTrackColor]] as const).map(([label, hex, change]) =>
          <div key={label} className={row}><span>{label}</span><ColorPicker disabledAlpha value={hex} onChangeComplete={v => change(v.toHexString())}>
            <button type="button" aria-label={label} className="h-8 w-10 rounded border border-app-border" style={{ backgroundColor: hex }} />
          </ColorPicker></div>)}
        <RangeField label="轨道粗细" min={4} max={16} unit=" px" value={thickness} onChange={setThickness} />
      </section>
    </div>
    <section className={box}><div className={row}><h2 className="font-semibold">当前配置的 React 用法</h2>
      <PresetButton code={snippet} summary={examples[mode][1]}
        params={{
          mode, pattern, schedule, showScrollbar, rate, cap, shape, seek, played, cached, step, bytes,
          stage, color, trackColor, thickness, emptyStages,
        }}>
        <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
      </PresetButton></div>
      <details ref={details}><summary className="mt-2 cursor-pointer">查看组件代码</summary>
        <pre className="mt-2 max-h-96 overflow-auto rounded bg-app-elevated p-3 text-xs"><code>{snippet}</code></pre></details>
    </section>
  </main>;
}
