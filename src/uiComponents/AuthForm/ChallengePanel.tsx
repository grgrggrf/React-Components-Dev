import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import { pointLabels } from "./adapter";
import type { AuthAnswer, AuthChallenge } from "./adapter";
import { challengeNames } from "./config";
import type { AuthConfig } from "./config";
import styles from "./auth.module.css";

export interface ManagedProps {
  challenge: Extract<AuthChallenge, { method: "managed" }>;
  onProof: (proof: string) => void;
}
interface Props {
  challenge: AuthChallenge;
  config: AuthConfig;
  demo?: boolean;
  working: boolean;
  failure: string;
  onAnswer: (answer: AuthAnswer) => void;
  renew: () => void;
  renderManaged?: (props: ManagedProps) => ReactNode;
}
const cells = ["山", "月", "林", "海", "星", "川"];
export function ChallengePanel({
  challenge: t,
  config,
  demo,
  working,
  failure,
  onAnswer,
  renew,
  renderManaged,
}: Props) {
  const [marks, setMarks] = useState<string[]>([]),
    [letters, setLetters] = useState("");
  const [visible, setVisible] = useState(config.visibility.code.visible);
  const [lit, setLit] = useState(-1),
    [play, setPlay] = useState(0),
    [ready, setReady] = useState(false);
  const [sequence, setSequence] = useState<number[]>([]),
    [stops, setStops] = useState<number[]>([]),
    [moving, setMoving] = useState(false);
  const cursor = useRef<HTMLSpanElement>(null),
    start = useRef(0);
  function position() {
    return 100 * (1 - Math.abs(((performance.now() - start.current) % 2600) / 1300 - 1));
  }
  useEffect(() => {
    if (t.method !== "sequence" || !play || failure) return;
    const timers = t.frames.flatMap((n, i) => [
      window.setTimeout(() => setLit(n), 900 * i),
      window.setTimeout(() => setLit(-1), 900 * i + 650),
    ]);
    timers.push(window.setTimeout(() => setReady(true), 900 * t.frames.length));
    return () => timers.forEach(clearTimeout);
  }, [t, play, failure]);
  useEffect(() => {
    if (!moving || failure) return;
    let id = 0;
    function tick() {
      if (cursor.current) cursor.current.style.left = position() + "%";
      id = requestAnimationFrame(tick);
    }
    tick();
    return () => cancelAnimationFrame(id);
  }, [moving, failure]);
  const style = config.visibility.code.style;
  return (
    <section className={styles.challenge} aria-label={challengeNames[t.method]}>
      <strong>{challengeNames[t.method]}</strong>
      {failure ? (
        <p role="alert">{failure}</p>
      ) : (
        <>
          {t.method === "point" && (
            <>
              <p>请依次选择 {t.order.map((x) => pointLabels[x] ?? x).join(" → ")}</p>
              <div className={styles.scene}>
                {t.tiles.map((x, i) => (
                  <button
                    key={x}
                    type="button"
                    aria-label={pointLabels[x] ?? x}
                    disabled={working || marks.includes(x) || marks.length >= t.order.length}
                    style={{ left: [15, 48, 83, 30, 70][i] + "%", top: [34, 21, 32, 77, 75][i] + "%" }}
                    onClick={() => setMarks([...marks, x])}
                  >
                    {x in pointLabels ? <IconGlyph name={x as CommonIconName} /> : x}
                    {marks.includes(x) && <b>{marks.indexOf(x) + 1}</b>}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={working || marks.length !== t.order.length}
                onClick={() => onAnswer(marks)}
              >
                确认顺序
              </button>
            </>
          )}
          {t.method === "managed" &&
            (renderManaged ? (
              renderManaged({ challenge: t, onProof: onAnswer })
            ) : demo ? (
              <button type="button" disabled={working} onClick={() => onAnswer("demo-confirm")}>
                完成模拟验证
              </button>
            ) : (
              <p role="alert">请接入托管验证服务。</p>
            ))}
          {t.method === "letters" && (
            <>
              {t.imageUrl ? (
                <img className={styles.letters} src={t.imageUrl} alt="字符验证码" />
              ) : (
                <span className={styles.letters}>{t.sample}</span>
              )}
              <label>
                输入图中字符
                <span className={styles.inputShell}>
                  <input
                    aria-label="图片字符码"
                    value={letters}
                    type={visible ? "text" : "password"}
                    autoComplete="off"
                    onChange={(e) => setLetters(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        onAnswer(letters.trim().toUpperCase());
                      }
                    }}
                  />
                  {style !== "none" && (
                    <button
                      type="button"
                      aria-label="显示图片字符码"
                      aria-pressed={visible}
                      onClick={() => setVisible(!visible)}
                    >
                      {style !== "text" && <IconGlyph size={16} name={visible ? "eye-off" : "eye"} />}{" "}
                      {style !== "icon" &&
                        (visible ? config.appearance.hideLabel : config.appearance.showLabel)}
                    </button>
                  )}
                </span>
              </label>
              <button
                type="button"
                disabled={working || !letters.trim()}
                onClick={() => onAnswer(letters.trim().toUpperCase())}
              >
                确认字符
              </button>
            </>
          )}
          {t.method === "sequence" && (
            <>
              <p>播放灯序，然后按相同顺序选择。</p>
              <div className={styles.cells}>
                {cells.map((n, i) => (
                  <button
                    type="button"
                    key={n}
                    disabled={!ready || working}
                    data-lit={lit === i}
                    onClick={() => {
                      const next = [...sequence, i];
                      setSequence(next);
                      if (next.length === t.frames.length) {
                        setReady(false);
                        onAnswer(next);
                      }
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={working || (!ready && play > 0)}
                onClick={() => {
                  setReady(false);
                  setSequence([]);
                  setPlay(play + 1);
                }}
              >
                {" "}
                {play ? "重播灯序" : "播放灯序"}
              </button>
              <small role="status">
                已选择 {sequence.length} / {t.frames.length}
              </small>
            </>
          )}
          {t.method === "timing" && (
            <>
              <p>光标进入斜纹区时截停，共两轮。</p>
              <div className={styles.rail}>
                <i style={{ left: (t.zones[stops.length] ?? 0) + "%" }} />
                <span ref={cursor} />
              </div>
              <button
                type="button"
                disabled={working}
                onClick={() => {
                  if (!moving) {
                    start.current = performance.now();
                    setMoving(true);
                    return;
                  }
                  const next = [...stops, position()];
                  setMoving(false);
                  setStops(next);
                  if (next.length === t.zones.length) onAnswer(next);
                }}
              >
                {moving ? "截停光标" : stops.length ? "开始第二轮" : "开始移动"}
              </button>
            </>
          )}
        </>
      )}
      {(failure || t.method !== "managed") && (
        <button type="button" disabled={working} onClick={renew}>
          换一题
        </button>
      )}
    </section>
  );
}
