import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { ConfigProvider, Progress, Slider } from "antd";
import styles from "./ProgressBar.module.css";

export type ProgressMode = "simulated" | "seek" | "measured" | "buffer" | "indeterminate" | "stages";
export type ProgressTaskStatus = "idle" | "running" | "paused" | "success" | "error";

export interface ProgressBarProps {
  mode?: ProgressMode;
  label?: string;
  color?: string;
  trackColor?: string;
  thickness?: number;
  shape?: "line" | "circle";
  /** 已完成量。滑动与缓冲模式支持传入 value + onChange 或 defaultValue。 */
  value?: number;
  defaultValue?: number;
  total?: number;
  unit?: string;
  /** 实际进度模式下是否展示数量与传输状态，默认展示。 */
  showDetails?: boolean;
  step?: number;
  buffered?: number;
  formatValue?: (value: number) => string;
  onChange?: (value: number) => void;
  stages?: readonly string[];
  status?: ProgressTaskStatus;
  rate?: number;
  /** 每秒新增的百分点，最多 15 项。省略时使用固定速率。 */
  schedule?: readonly number[];
  cap?: number;
  runId?: string | number;
  onSimulationTick?: (elapsed: number, percent: number, waiting: boolean) => void;
}

function clamp(n: number, max: number) {
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
}

const phaseNames = { idle: "待开始", running: "处理中", paused: "已暂停", success: "已完成", error: "任务失败" };
const formatPercent = (value: number) => Number(value.toFixed(2)) + "%";

function Meter({ percent, label, color, trackColor, thickness, shape = "line" }: ProgressBarProps & { percent: number }) {
  const circle = shape === "circle";
  return <div className={circle ? styles.circle : undefined}>
    {!circle && <strong className={styles.value}>{formatPercent(percent)}</strong>}
    <Progress aria-label={label || "任务进度"} type={circle ? "circle" : "line"} percent={percent}
      size={circle ? 112 : ["100%", thickness ?? 8]} {...(circle && { strokeWidth: (thickness ?? 8) / 112 * 100 })}
      showInfo={circle} format={() => formatPercent(percent)} strokeColor={color} railColor={trackColor} />
  </div>;
}

function Simulation(props: ProgressBarProps) {
  const { status = "running", rate = 15, cap = 99, schedule, onSimulationTick } = props;
  const ceiling = clamp(cap, 99.99);
  const speed = clamp(rate, 100);
  const sums: number[] = [0];
  for (const delta of schedule?.slice(0, 15) ?? []) sums.push(Math.min(100, sums[sums.length - 1] + clamp(delta, 100)));
  const [elapsed, setElapsed] = useState(0);
  const reached = sums.findIndex(value => value >= ceiling);
  const end = schedule ? (reached < 0 ? sums.length - 1 : reached) : (speed ? Math.ceil(ceiling / speed) : 0);
  const seconds = Math.min(elapsed, end);
  const waiting = seconds >= end && status === "running";
  const percent = status === "success" ? 100 : Math.min(ceiling, schedule ? sums[seconds] : seconds * speed);

  useEffect(() => {
    if (status !== "running" || elapsed >= end) return;
    const start = performance.now();
    const timer = window.setTimeout(() => {
      const ticks = Math.max(1, Math.floor((performance.now() - start) / 1000));
      setElapsed(previous => Math.min(end, previous + ticks));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [elapsed, end, status]);
  useEffect(() => { onSimulationTick?.(seconds, percent, waiting); }, [seconds, percent, waiting, onSimulationTick]);

  return <>
    <Meter {...props} percent={percent} color={status === "error" ? "var(--pg-error, #c74344)" : props.color} />
    <div className={styles.axis}><span>{schedule ? `已执行 ${seconds} / ${sums.length - 1} 秒` : "预估进度"}</span><span>未完成上限 {formatPercent(ceiling)}</span></div>
    <p role="status" className={styles.status}>{waiting ? "等待任务确认" : phaseNames[status]}</p>
  </>;
}

const defaultStages = ["校验", "构建", "上传", "发布"];

export function ProgressBar({ mode = "measured", label = "任务进度", color = "#2864dc", trackColor = "#d8e3ef",
  thickness = 8, ...props }: ProgressBarProps) {
  const [local, setLocal] = useState(props.defaultValue ?? 0);
  const total = Math.max(0, Number.isFinite(props.total ?? 100) ? props.total ?? 100 : 0);
  const amount = clamp(props.value ?? local, total);
  const percent = total ? 100 * (amount / total) : 0;
  const height = Math.max(1, clamp(thickness, 32));
  const shared = { ...props, color, trackColor, thickness: height, label };
  const vars = { "--pg-color": color, "--pg-track": trackColor, "--pg-thick": height + "px" } as CSSProperties;

  if (mode === "simulated") {
    // 修改推进规则或开始新任务时清除旧秒数；暂停和继续沿用同一实例。
    const taskKey = JSON.stringify([props.runId, props.status === "idle", props.schedule?.slice(0, 15), props.schedule ? null : props.rate]);
    return <Simulation key={taskKey} {...shared} />;
  }
  if (mode === "indeterminate" || (mode === "measured" && total === 0)) {
    const phase = props.status ?? "running";
    const done = phase === "success";
    return <div style={vars}><strong className={styles.value}>{phaseNames[phase]}</strong>
      <div className={styles.rail} role="progressbar" aria-label={label} aria-valuenow={done ? 100 : undefined}>
        {done || phase === "running" ? <span className={done ? styles.complete : styles.moving} /> : null}</div></div>;
  }
  if (mode === "stages") {
    const stages = props.stages ?? defaultStages;
    if (!stages.length) return <p className={styles.status} role="status" style={vars}>暂无阶段</p>;
    const completed = Math.floor(clamp(props.value ?? 0, stages.length));
    return <div style={vars}>
      <strong className={styles.value}>{completed} / {stages.length}</strong>
      <ol className={styles.stages} aria-label={label}>
        {stages.map((name, i) => <li key={i} data-done={i < completed} aria-current={i === completed ? "step" : undefined}>
          {name}<span className={styles.sr}>{i < completed ? "，已完成" : i === completed ? "，当前阶段" : "，待处理"}</span></li>)}
      </ol><p className={styles.status} role="status">{completed === stages.length ? "已完成" : "当前阶段 · " + stages[completed]}</p>
    </div>;
  }
  if (mode === "seek" || mode === "buffer") {
    const format = props.formatValue ?? ((n: number) => n + (props.unit ?? "%"));
    const cached = Math.max(amount, clamp(props.buffered ?? amount, total));
    const bufferPercent = total ? cached / total * 100 : 0;
    const rail = mode === "buffer" ? `linear-gradient(to right, color-mix(in srgb, ${color} 45%, ${trackColor}) ${bufferPercent}%, ${trackColor} ${bufferPercent}%)` : trackColor;
    return <div><strong className={styles.value}>{format(amount)}</strong>
      <ConfigProvider theme={{ components: { Slider: { railSize: height, trackBg: color, trackHoverBg: color, handleColor: color } } }}>
        <Slider ariaLabelForHandle={label} ariaValueTextFormatterForHandle={n => format(n ?? 0)}
          value={amount} max={total || 1} disabled={!total} step={props.step && props.step > 0 ? props.step : 1}
          styles={{ rail: { background: rail } }} tooltip={{ formatter: n => format(n ?? 0) }}
          onChange={n => { if (props.value === undefined) setLocal(n); props.onChange?.(n); }} />
      </ConfigProvider>
      <div className={styles.axis}>{mode === "buffer" ? <><span>已播放 {formatPercent(percent)}</span><span>已缓冲 {formatPercent(bufferPercent)}</span></> :
        <><span>{format(0)}</span><span>{format(total)}</span></>}</div>
    </div>;
  }
  return <><Meter {...shared} percent={percent} />{props.showDetails !== false && <div className={styles.axis}>
    <span>{amount}{props.unit} / {total}{props.unit}</span><span>{amount === total ? "已完成" : "传输中"}</span>
  </div>}</>;
}
