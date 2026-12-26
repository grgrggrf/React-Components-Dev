import { useEffect, useState, type CSSProperties } from "react";
import { Button, InputNumber, Segmented } from "antd";
import { MediaIcon } from "../../shared/icons/MediaIcon";
import { videoPlayerDemoPoster, type VideoPlayerProps, type VideoUnavailable } from "../../uiComponents/VideoPlayer";
import { VideoFeedback } from "../../uiComponents/VideoPlayer/VideoFeedback";
import { RestrictedDownloadMenu } from "../../uiComponents/VideoPlayer/VideoDownloadMenu";
import { videoActionColor, videoFeedbackDefaults } from "../../uiComponents/VideoPlayer/feedback";
import { VideoProgress } from "../../uiComponents/VideoPlayer/VideoTimeline";
import type { VideoStatus } from "../../uiComponents/VideoPlayer/playback";
import styles from "../../uiComponents/VideoPlayer/VideoPlayer.module.css";
import { stateNames, type Scene } from "./feedbackConfig";

const start = 60;
const target = 15 * 60 + 23;
const duration = 24 * 60 + 36;
type PlaybackScene = Exclude<Scene, "real" | VideoUnavailable>;
type Jump = { from: number; target: number; timeout: boolean; preparing?: boolean };

// 样片长度各异。只在工作台以封面和本地时钟演示长视频，共用播放器的提示层和进度条。
export function FeedbackPreview({ options, scene, portrait, loadMs }: {
  options: VideoPlayerProps; scene: PlaybackScene; portrait: boolean; loadMs: number;
}) {
  const delay = options.feedback?.delayMs ?? videoFeedbackDefaults.delayMs;
  const timeoutMs = options.feedback?.timeoutMs ?? videoFeedbackDefaults.timeoutMs;
  const demo = scene === "successDemo" || scene === "timeoutDemo";
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(true);
  const [jump, setJump] = useState<Jump | undefined>(() =>
    demo ? { from: start, target, timeout: scene === "timeoutDemo", preparing: true } : undefined);
  const [status, setStatus] = useState<VideoStatus | undefined>(() =>
    scene === "successDemo" || scene === "timeoutDemo" ? undefined : { kind: scene, from: start, target });
  const [rate, setRate] = useState(options.defaultRate ?? 1);
  const variants = options.source.kind === "file" ? options.source.variants : [];
  const [quality, setQuality] = useState(options.source.kind === "file" ? options.source.defaultIndex ?? 0 : 0);

  useEffect(() => {
    if (!jump) return;
    if (jump.preparing) {
      // 先展示起点，再移动进度条。超时从实际跳转时开始计算。
      const timer = setTimeout(() => setJump({ ...jump, preparing: false }), 600);
      return () => clearTimeout(timer);
    }
    const { from, target } = jump;
    const timeout = jump.timeout || loadMs >= timeoutMs;
    const wait = timeout ? timeoutMs : loadMs;
    const show = delay < wait ? setTimeout(() => setStatus({ kind: "loading", from, target }), delay) : undefined;
    const done = setTimeout(() => {
      setJump(undefined);
      setStatus(timeout ? { kind: "timeout", from, target } : undefined);
      if (!timeout) setTime(target);
    }, wait);
    return () => { clearTimeout(show); clearTimeout(done); };
  }, [jump, delay, timeoutMs, loadMs]);
  useEffect(() => {
    if (!playing || status || jump || time >= duration) return;
    const timer = setTimeout(() => setTime(Math.min(duration, time + rate)), 1000);
    return () => clearTimeout(timer);
  }, [time, playing, status, jump, rate]);

  function seek(next: number) {
    setStatus(undefined);
    setJump({ from: time, target: next, timeout: false });
  }
  function retry(back = false) {
    if (back) {
      setStatus(undefined);
      setJump(undefined);
      setTime(status?.from ?? time);
    } else seek(status?.target ?? target);
  }
  const paused = !playing || time >= duration;
  const failed = status && status.kind !== "loading";
  const scale = (options.buttonScale ?? 125) / 100;
  const rates = options.rates?.length ? options.rates : [1];
  const rateButton = <button type="button" aria-label="切换演示倍速"
    onClick={() => setRate(rates[(rates.indexOf(rate) + 1) % rates.length])}>{rate}×</button>;
  const shownTime = jump?.preparing ? time : jump?.target ?? status?.target ?? time;
  const css = {
    "--vp-accent": options.accentColor, "--vp-radius": (options.borderRadius ?? 12) + "px",
    "--vp-on-accent": videoActionColor(options.accentColor),
    "--vp-button-bg": options.buttonBackground, "--vp-button-color": options.buttonColor,
    "--vp-tool-size": 34 * scale + "px", "--vp-text-size": 14 * scale + "px",
    "--vp-controls-height": portrait ? "94px" : "80px",
  } as CSSProperties;
  return <section className={styles.player} style={css} aria-label="长视频跳转模拟">
    <div className={styles.stage} data-portrait={portrait || undefined}>
      <div className={styles.surface} style={portrait ? { width: "100%", aspectRatio: "9/16" } : undefined}>
        <img className={styles.video} src={videoPlayerDemoPoster} alt="" style={{ height: "100%", objectFit: "cover", cursor: "default" }} />
        {portrait && <div className={styles.portraitHead}><strong>{options.title}</strong>{rateButton}</div>}
        {status && <VideoFeedback status={{ ...status, timeoutMs }} options={options} retry={retry} />}
        <div className={styles.controls}>
          <VideoProgress start={0} end={duration} time={shownTime} buffer={time} live={false}
            icon={options.progressThumbIcon} iconSize={options.progressThumbSize ?? 24} seek={seek} splitTime={portrait} />
          <div className={styles.transport}>
            <button type="button" aria-label={failed ? "重试" : paused ? "播放" : "暂停"}
              onClick={() => {
                if (failed) return retry();
                if (time >= duration) setTime(0);
                setPlaying(paused);
              }}><MediaIcon name={failed || paused ? "play" : "pause"} size={19} /></button>
            {options.onNext && <button type="button" aria-label="下一集" onClick={() => options.onNext?.(playing)}>
              <MediaIcon name="skip-forward" size={18} /></button>}
          </div>
          <div className={styles.options}>
            {variants.length > 1 && <button type="button" aria-label="切换演示清晰度" onClick={() => {
              setQuality((quality + 1) % variants.length);
              if (failed) retry();
            }}>{variants[quality]?.label ?? "清晰度"}</button>}
            {!portrait && rateButton}
            <RestrictedDownloadMenu reason={options.authorAllowsDownload === false
              ? "作者未开放本集下载。" : "播放状态模拟不提供下载，请切回真实播放。"} />
          </div>
        </div>
      </div>
    </div>
  </section>;
}

export function SceneControls({ scene, simulate, portrait, setPortrait, loadMs, setLoadMs, timeoutMs }: {
  scene: Scene; simulate: (value: Scene) => void; portrait: boolean; setPortrait: (value: boolean) => void;
  loadMs: number; setLoadMs: (value: number) => void; timeoutMs: number;
}) {
  const choices = { real: "真实播放", ...stateNames };
  return <div className="mt-3 grid gap-3 border-t border-app-border pt-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>播放状态模拟</strong>
      {scene !== "real" && <Segmented options={["横屏", "竖屏"]} value={portrait ? "竖屏" : "横屏"}
        onChange={value => setPortrait(value === "竖屏")} aria-label="模拟画面方向" />}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm tabular-nums">01:00 → 15:23</span>
      <Button type={scene === "successDemo" ? "primary" : "default"} onClick={() => simulate("successDemo")}>
        {loadMs >= timeoutMs ? "演示慢速跳转" : "演示跳转成功"}
      </Button>
      <Button type={scene === "timeoutDemo" ? "primary" : "default"} onClick={() => simulate("timeoutDemo")}>演示跳转超时</Button>
      <label className="flex items-center gap-1 text-sm">模拟耗时
        <InputNumber size="small" min={0.1} max={3} step={0.1} precision={1} value={loadMs / 1000}
          onChange={seconds => { if (seconds != null) setLoadMs(Math.round(seconds * 1000)); }} /> 秒
      </label>
    </div>
    <div className="flex flex-wrap gap-2">
      {(Object.keys(choices) as (keyof typeof choices)[]).map(key => <Button key={key} size="small" aria-pressed={scene === key}
        type={scene === key ? "primary" : "default"} onClick={() => simulate(key)}>{choices[key]}</Button>)}
    </div>
    <p className="text-sm">{scene === "real" ? "正在使用本集实际片源。切换到模拟会停止播放，返回时重新加载本集。" :
      "模拟仅影响本集。长视频使用封面与模拟时钟，状态按钮可定格预览，重试按模拟耗时加载。切换分集退出模拟。"}</p>
  </div>;
}
