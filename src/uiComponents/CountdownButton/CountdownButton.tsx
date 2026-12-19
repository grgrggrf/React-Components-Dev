import { useId, type CSSProperties } from "react";
import { Button } from "antd";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { isHexColor6 } from "../../utils/isHexColor6/isHexColor6";
import { useCountdown } from "./useCountdown";
import type { CountdownButtonProps } from "./types";
import styles from "./countdown.module.css";

export function CountdownButton(props: CountdownButtonProps) {
  const ms = Math.round(1000 * clampFinite(props.seconds, 0, 86400, 5));
  // 切换业务任务时销毁旧时钟和请求。样式更新不改变校验进度。
  const identity = JSON.stringify([
    props.mode ?? "local",
    props.taskId,
    props.mode && props.mode !== "local" ? null : ms,
  ]);
  return <SessionButton key={identity} config={props} duration={ms} />;
}

function SessionButton({ config, duration }: { config: CountdownButtonProps; duration: number }) {
  const {
    variant = "ring",
    waitingText = "秒后跳过",
    readyText = "跳过",
    completedText = "已完成",
    paused,
  } = config;
  const { step, phase, seconds, early, message, click } = useCountdown(config, duration);
  const messageId = useId();
  const counting = step.phase === "counting";
  const showBar = variant === "bar" || (counting && step.ms > 99000);
  const busy = step.phase === "request";
  const label = {
    opening: "加载中",
    checking: "核对中",
    claiming: "验证中",
    done: completedText,
    empty: "重新加载",
    retry: step.phase === "retry" && step.operation === "check" ? "核对结果" : "重试",
    counting: early ? readyText : waitingText,
    ready: readyText,
  }[phase];
  const accent = isHexColor6(config.accent) ? config.accent : "#b6ffdb";
  const rgb = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
  const darkInk = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 146;
  const style = {
    "--cd-radius": clampFinite(config.radius, 0, 48, variant === "bar" ? 8 : 26) + "px",
    "--cd-ink": darkInk ? "#082439" : "#fff",
    "--cd-accent": accent,
    "--cd-opacity": clampFinite(config.opacity, 0, 1, 0.7),
    "--cd-ms": (counting ? step.ms : 0) + "ms",
    "--cd-fraction": counting ? Math.min(1, step.ms / Math.max(1, duration)) : 0,
    "--cd-play": paused ? "paused" : "running",
  } as CSSProperties;
  const accessible = counting
    ? early
      ? readyText + "，剩余 " + seconds + " 秒"
      : seconds + waitingText
    : label;
  return (
    <span
      className={[styles.root, config.className].filter(Boolean).join(" ")}
      data-variant={variant}
      data-motion={config.motion !== false}
      style={style}
    >
      <Button
        htmlType="button"
        className={styles.control}
        autoInsertSpace={false}
        data-ready={phase === "ready" || phase === "retry" || phase === "empty"}
        disabled={busy || phase === "done" || (counting && !early)}
        aria-label={accessible}
        aria-busy={busy}
        aria-describedby={message ? messageId : undefined}
        loading={busy}
        onClick={click}
      >
        <span className={styles.face} aria-hidden="true" data-bar={showBar}>
          {counting && (
            <span className={styles.number}>
              <svg className={styles.ring} viewBox="0 0 32 32" fill="none" strokeWidth="2.6">
                <circle cx="16" cy="16" r="14" stroke="#ffffff55" />
                <circle
                  className={styles.arc}
                  cx="16"
                  cy="16"
                  r="14"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeLinecap="round"
                />
              </svg>
              {seconds}
            </span>
          )}
          <span className={styles.word}>{label}</span>
          {counting && <span className={styles.line} />}
        </span>
      </Button>
      {message && (
        <span className={styles.message} role="status" id={messageId}>
          {message}
        </span>
      )}
    </span>
  );
}
