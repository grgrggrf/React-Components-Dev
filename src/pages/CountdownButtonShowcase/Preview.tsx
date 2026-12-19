import { useState, type ReactNode } from "react";
import { Button } from "antd";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import {
  CountdownButton,
  type CountdownButtonProps,
  type CountdownStatus,
} from "../../uiComponents/CountdownButton";
import { appearance, type Settings } from "./config";
import { createScenario, probes, type Decision, type Probe } from "./scenario";
import styles from "./showcase.module.css";

const phaseLabels = {
  opening: "正在读取任务",
  counting: "倒计时中",
  ready: "可申请放行",
  claiming: "正在申请放行",
  checking: "正在核对结果",
  retry: "等待重试",
  empty: "暂无广告素材",
  done: "已完成",
};

function decision(status: CountdownStatus, config: Settings): Decision {
  const local = config.mode === "local";
  if (status.phase === "done")
    return {
      title: local ? "本地动画已结束" : "模拟服务端已确认",
      reason: local
        ? "本次没有访问服务端。"
        : config.mode === "reward"
          ? "模拟平台回执有效，同一任务只发放一次。"
          : "已收到本次任务的放行回执。",
      tone: "ok",
    };
  if (status.message) return { title: phaseLabels[status.phase], reason: status.message, tone: "warning" };
  if (status.phase === "counting")
    return {
      title: local ? "仅本地计时" : "等待服务端放行",
      reason: local ? "仅适合可跳过的开场动画。" : "试着修改页面显示，再对照模拟服务端剩余时间。",
      tone: "normal",
    };
  return {
    title: status.phase === "ready" && local ? "可以结束动画" : phaseLabels[status.phase],
    reason: status.phase === "ready" ? "点击画面上的按钮继续。" : "请等待本次请求返回。",
    tone: "normal",
  };
}

function Meter({
  label,
  value,
  total,
  text,
}: {
  label: string;
  value: number;
  total: number;
  text?: string;
}) {
  return (
    <div className={styles.meter}>
      <div className={styles.row}>
        <span>{label}</span>
        <output>{text ?? "剩余 " + value + " 秒"}</output>
      </div>
      <div className={styles.track}>
        <span style={{ width: (text ? 0 : (value / total) * 100) + "%" }} />
      </div>
    </div>
  );
}

function Artwork({
  config,
  children,
  hidden,
  playing,
  done,
  empty,
}: {
  config: Settings;
  children: ReactNode;
  hidden: boolean;
  playing: boolean;
  done: boolean;
  empty: boolean;
}) {
  const reward = config.scene === "reward";
  const intro = config.scene === "intro";
  return (
    <div className={styles.frame} data-scene={config.scene}>
      <div className={styles.art} data-playing={playing && config.motion} data-side={config.side}>
        {hidden || empty || done ? (
          <div className={styles.cover}>
            <CommonIcon name={done ? "shield-check" : "timer"} size={34} />
            <strong>
              {done ? appearance(config).completedText : empty ? "暂无广告素材" : "动画层已隐藏"}
            </strong>
            <span>
              {done
                ? config.mode === "local"
                  ? "仅本地结束"
                  : "已收到模拟回执"
                : empty
                  ? "未生成放行任务"
                  : config.mode === "local"
                    ? "没有服务端校验"
                    : "受保护内容尚未下发"}
            </span>
          </div>
        ) : (
          <>
            <div className={styles.landscape} />
            <span className={styles.ad}>广告</span>
            <div className={styles.hero}>
              <small>NORDIC ESCAPES</small>
              <strong>{reward ? "看完领 10 积分" : "极光来信"}</strong>
              {!intro && <span>{reward ? "每次任务仅可领取一次" : "今冬，去北极圈追光"}</span>}
            </div>
            {config.scene === "splash" && (
              <div className={styles.brand}>
                <svg width="36" height="31" viewBox="0 0 36 31" aria-hidden="true">
                  <path
                    d="m2 27 13-24 7 13 4-7 9 18H2Z"
                    fill="none"
                    stroke="white"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  <path d="m8 26 7-13 8 14Z" fill="#a3fce2" />
                </svg>
                <span>
                  北纬漫游<small>NORTHBOUND</small>
                </span>
                <span>69° 39′ N</span>
              </div>
            )}
          </>
        )}
        <div className={styles.action} style={{ visibility: hidden || done ? "hidden" : undefined }}>
          {children}
        </div>
      </div>
      {intro && (
        <div className={styles.info}>
          <small>{done ? "可以播放正片" : "视频片头"} · 追光手记</small>
          <strong>第一集　极夜启程</strong>
          <small>时长 24 分钟</small>
        </div>
      )}
      {reward && (
        <div className={styles.info}>
          <div className={styles.row}>
            <span>平台验签 · 模拟</span>
            <span>{done ? "已确认" : empty ? "无任务" : "待确认"}</span>
          </div>
          <div className={styles.row}>
            <span>本次积分</span>
            <strong>{done ? 10 : 0}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export function Preview({
  config,
  reset,
  children,
}: {
  config: Settings;
  reset: () => void;
  children: ReactNode;
}) {
  const [scenario] = useState(() => createScenario(config));
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<CountdownStatus>({ phase: "opening", remaining: 0 });
  const [serverSeconds, setServerSeconds] = useState(config.seconds);
  const [probe, setProbe] = useState<Probe>();
  const [result, setResult] = useState<Decision>();
  const [receiptId, setReceiptId] = useState("");
  const [received, setReceived] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const local = config.mode === "local";
  const counting = status.phase === "counting";
  const done = status.phase === "done";
  const empty = status.phase === "empty";
  const info = result ?? decision(status, config);
  const props: CountdownButtonProps = local
    ? { mode: "local", allowEarly: config.allowEarly }
    : {
        mode: config.mode === "reward" ? "reward" : "server",
        taskId: scenario.taskId,
        source: scenario.source,
      };

  function record(entry: string) {
    setHistory((list) => [entry, ...list].slice(0, 10));
  }
  function toggle() {
    setResult(undefined);
    setProbe(undefined);
    if (playing) scenario.pause();
    else scenario.play();
    setPlaying(!playing);
  }
  function update(next: CountdownStatus) {
    setStatus(next);
    // 按秒读取独立演示时钟，不从可变的页面数字反推服务端剩余时间。
    if (!local) setServerSeconds(scenario.remaining());
    if (next.phase !== "counting") {
      setPlaying(false);
      setProbe(undefined);
      setResult(undefined);
      record(next.message || phaseLabels[next.phase]);
    }
  }
  async function simulate(action: Probe) {
    scenario.pause();
    setPlaying(false);
    setServerSeconds(scenario.remaining());
    setProbe(action);
    try {
      const outcome = await scenario.probe(action);
      setResult(outcome);
      record(action.label + " · " + outcome.title);
    } catch {
      setResult({ title: "模拟失败", reason: "请重播后重试。", tone: "warning" });
    }
  }
  async function requestAgain() {
    try {
      const outcome = await scenario.repeat(receiptId);
      setResult(outcome);
      record("再次请求 · " + outcome.title);
    } catch {
      setResult({ title: "无法核对回执", reason: "请重播后重试。", tone: "warning" });
    }
  }

  const altered = probe && probe.id !== "old" && probe.id !== "hide";
  const displayZero = probe?.id === "zero" || probe?.id === "clock" || probe?.id === "fake";
  const unavailable =
    empty || status.phase === "opening" || (status.phase === "retry" && serverSeconds === config.seconds);
  const look = appearance(config);
  return (
    <div className={styles.preview}>
      <section className={styles.stage} aria-label="广告预览">
        <Artwork config={config} playing={playing} hidden={probe?.id === "hide"} done={done} empty={empty}>
          <div className={altered ? styles.masked : undefined}>
            <CountdownButton
              {...props}
              {...look}
              seconds={config.seconds}
              auto={config.auto}
              paused={!playing}
              onStatusChange={update}
              onComplete={(reply) => {
                if (reply.status === "granted") setReceiptId(reply.receiptId);
              }}
            />
          </div>
          {altered && (
            <span className={styles.forged}>
              {probe.id === "fake"
                ? look.completedText
                : probe.id === "enable"
                  ? look.readyText
                  : "0 " + look.waitingText}
            </span>
          )}
        </Artwork>
        <div className={styles.actions}>
          <Button
            type="primary"
            size="large"
            disabled={!counting}
            onClick={toggle}
            icon={<CommonIcon name={playing ? "pause" : "play"} size={16} />}
          >
            {playing
              ? "暂停预览"
              : probe
                ? "恢复并继续"
                : status.remaining < config.seconds
                  ? "继续播放"
                  : "播放预览"}
          </Button>
          <Button size="large" icon={<CommonIcon name="refresh" size={16} />} onClick={reset}>
            重播
          </Button>
        </div>
        <small>演示暂停会冻结两个时钟，真实服务端独立计时。</small>
      </section>
      <section className={styles.panel} aria-label="倒计时与安全校验">
        {children}
        <div className={styles.meters}>
          <Meter
            label="页面显示"
            value={displayZero ? 0 : status.remaining}
            total={config.seconds}
            text={probe?.id === "hide" ? "已隐藏" : !counting ? phaseLabels[status.phase] : undefined}
          />
          <Meter
            label="服务端计时 · 模拟"
            value={serverSeconds}
            total={config.seconds}
            text={local ? "未启用" : unavailable ? "未取得任务" : undefined}
          />
        </div>
        <div className={styles.row}>
          <h3>
            <CommonIcon name="shield-check" size={18} /> JS 篡改模拟
          </h3>
          <small>仅限本页 Mock</small>
        </div>
        <div className={styles.choices}>
          {probes.map((item) => (
            <Button
              key={item.id}
              aria-pressed={probe?.id === item.id}
              disabled={(!counting && !(done && item.id === "old")) || (item.id === "old" && local)}
              onClick={() => void simulate(item)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className={styles.result} data-tone={info.tone} role="status">
          <b>{info.title}</b>
          <span>{info.reason}</span>
          {done && receiptId && <Button onClick={() => void requestAgain()}>再次请求</Button>}
          {config.response === "missing" && !done && (
            <Button
              disabled={received}
              onClick={() => {
                scenario.receive();
                setReceived(true);
                record("模拟平台回执已送达");
              }}
            >
              {received ? "已收到回执，点击画面按钮重试" : "模拟收到平台回执"}
            </Button>
          )}
        </div>
        <details>
          <summary>判定记录（最近 10 条）</summary>
          {history.length ? (
            <ol>
              {history.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ol>
          ) : (
            <small>尚无操作</small>
          )}
        </details>
      </section>
    </div>
  );
}
