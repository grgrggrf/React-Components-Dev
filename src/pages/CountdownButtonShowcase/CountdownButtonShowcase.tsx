import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useState } from "react";
import { Button, ColorPicker, Input, InputNumber, Segmented, Switch } from "antd";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { CountdownVariant } from "../../uiComponents/CountdownButton";
import guide from "../../uiComponents/CountdownButton/README.md?raw";
import { copyText } from "../../utils/copyText/copyText";
import { defaults, generateCode, scenes, type ResponseMode, type Scene, type Settings } from "./config";
import { Preview } from "./Preview";
import styles from "./showcase.module.css";

type Controls = { config: Settings; patch: (changes: Partial<Settings>) => void };
const durations = Array.from({ length: 60 }, (_, i) => ({ value: i + 1, label: i + 1 + " 秒" }));

function Timing({ config, patch }: Controls) {
  const reward = config.scene === "reward";
  const local = config.mode === "local";
  return (
    <>
      <div className={styles.fields}>
        <label>
          等待时长
          <DropdownSelect<number>
            appearance="theme"
            aria-label="等待时长"
            searchable
            options={durations}
            value={config.seconds}
            onChange={(value) => patch({ seconds: value ?? config.seconds })}
          />
        </label>
        <label>
          模拟响应
          <DropdownSelect<ResponseMode>
            appearance="theme"
            width="100%"
            aria-label="模拟响应"
            disabled={local}
            value={config.response}
            options={[
              { value: "normal", label: local ? "本地运行" : "正常" },
              { value: "empty", label: "无广告素材" },
              ...(reward ? [{ value: "missing" as const, label: "缺少平台回执" }] : []),
            ]}
            onChange={(value) => patch({ response: value ?? "normal" })}
          />
        </label>
        <label>
          校验方式
          <DropdownSelect<Settings["mode"]>
            appearance="theme"
            width="100%"
            aria-label="校验方式"
            value={config.mode}
            disabled={reward}
            options={
              reward
                ? [{ value: "reward", label: "平台回执" }]
                : [
                    { value: "server", label: "服务端校验" },
                    { value: "local", label: "仅本地计时" },
                  ]
            }
            onChange={(value) => patch({ mode: value ?? "server", response: "normal", allowEarly: false })}
          />
        </label>
        <label>
          到时操作
          <DropdownSelect<"auto" | "manual">
            appearance="theme"
            width="100%"
            aria-label="到时操作"
            value={config.auto ? "auto" : "manual"}
            options={[
              { value: "manual", label: local ? "点击结束" : "点击后验证" },
              { value: "auto", label: local ? "自动结束" : "自动验证" },
            ]}
            onChange={(value) => patch({ auto: value === "auto" })}
          />
        </label>
      </div>
      {local ? (
        <div className={styles.row}>
          允许提前跳过
          <Switch
            aria-label="允许提前跳过"
            checked={config.allowEarly}
            onChange={(allowEarly) => patch({ allowEarly })}
          />
        </div>
      ) : (
        <small>断网、超时、服务错误和回执丢失可在上方「网络与异常模拟」设置。</small>
      )}
    </>
  );
}

function Appearance({ config, patch }: Controls) {
  const preset = defaults(config.scene);
  return (
    <section className={styles.block}>
      <div className={styles.row}>
        <h3>按钮外观与文案</h3>
        <Button type="link" onClick={() => patch(preset)}>
          恢复场景默认值
        </Button>
      </div>
      <div className={styles.edit}>
        <label>
          按钮样式
          <DropdownSelect<CountdownVariant>
            appearance="theme"
            aria-label="按钮样式"
            width="100%"
            value={config.variant}
            options={[
              { value: "ring", label: "环形进度" },
              { value: "bar", label: "底部进度条" },
              { value: "wide", label: "通栏按钮" },
            ]}
            onChange={(value) => patch({ variant: value ?? preset.variant })}
          />
        </label>
        <label>
          等待文案
          <Input
            maxLength={16}
            value={config.waitingText}
            placeholder={preset.waitingText}
            onChange={(e) => patch({ waitingText: e.target.value })}
          />
        </label>
        <label>
          到时文案
          <Input
            maxLength={16}
            value={config.readyText}
            placeholder={preset.readyText}
            onChange={(e) => patch({ readyText: e.target.value })}
          />
        </label>
        <label>
          完成文案
          <Input
            maxLength={16}
            value={config.completedText}
            placeholder={preset.completedText}
            onChange={(e) => patch({ completedText: e.target.value })}
          />
        </label>
        <label>
          圆角（px）
          <InputNumber
            style={{ width: "100%" }}
            value={config.radius}
            min={0}
            max={48}
            onChange={(value) => patch({ radius: value ?? preset.radius })}
          />
        </label>
        <label>
          背景不透明度（%）
          <InputNumber
            style={{ width: "100%" }}
            value={Math.round(config.opacity * 100)}
            min={0}
            max={100}
            onChange={(value) => patch({ opacity: (value ?? 70) / 100 })}
          />
        </label>
        <label>
          进度与完成色
          <ColorPicker
            disabledAlpha
            showText
            value={config.accent}
            onChangeComplete={(color) => patch({ accent: color.toHexString() })}
          />
        </label>
        <div className={styles.toggles}>
          <div className={styles.row}>
            靠左显示
            <Switch
              aria-label="靠左显示"
              disabled={config.variant === "wide"}
              checked={config.side === "left"}
              onChange={(left) => patch({ side: left ? "left" : "right" })}
            />
          </div>
          <div className={styles.row}>
            播放动画
            <Switch aria-label="播放动画" checked={config.motion} onChange={(motion) => patch({ motion })} />
          </div>
        </div>
      </div>
    </section>
  );
}

function CopyPanel({ config }: { config: Settings }) {
  const [live, setLive] = usePresetState("live", false);
  const [last, setLast] = useState<{ code: string; ok: boolean }>();
  const local = config.mode === "local";
  const code = generateCode(config, live);
  return (
    <section className={styles.block}>
      <div className={styles.row}>
        <h3>接入业务项目</h3>
        {!local && (
          <Segmented
            aria-label="复制数据源"
            value={live ? "live" : "mock"}
            options={[
              { value: "mock", label: "Mock 示例" },
              { value: "live", label: "业务接口" },
            ]}
            onChange={(value) => setLive(value === "live")}
          />
        )}
        <PresetButton code={generateCode({ ...config, response: "normal" }, live)} summary={config.mode}
          params={{ live, config: { ...config, response: "normal" } }}>
          <Button
            type="primary"
            icon={<CommonIcon name="copy" size={16} />}
            onClick={async () => setLast({ code, ok: await copyText(code) })}
          >
            <WorkbenchText>复制组件</WorkbenchText>
          </Button>
        </PresetButton>
      </div>
      {last?.code === code && (
        <span role="status">{last.ok ? "已复制" : "复制失败，请展开 TSX 手动复制。"}</span>
      )}
      <p>
        {local
          ? "只在页面本地计时，适合装饰性开场。"
          : live
            ? "由调用方传入任务 ID 和稳定的 CountdownSource。请先接入服务端。"
            : "包含当前模拟响应。模拟回执不能授权业务操作。"}{" "}
        复制内容仅含按钮及接入示例，广告画面和篡改面板留在调试页。
      </p>
      <details>
        <summary>直接用在你的项目里 · TSX</summary>
        <pre>{code}</pre>
      </details>
      <details>
        <summary><WorkbenchText>组件开发指南</WorkbenchText></summary>
        <pre>{guide}</pre>
      </details>
    </section>
  );
}

export default function CountdownButtonShowcase() {
  const [config, setConfig] = usePresetState("config", () => defaults("splash"));
  const [run, setRun] = useState(0);
  const patch = (changes: Partial<Settings>) => setConfig((current) => ({ ...current, ...changes }));
  const { scene, seconds, mode, response } = config;
  return (
    <div className={styles.studio}>
      <header className={styles.row}>
        <h2>
          <CommonIcon name="timer" size={23} /> 倒计时按钮 <small>CountdownButton</small>
        </h2>
        <Segmented<Scene>
          aria-label="广告场景"
          value={scene}
          options={[...scenes]}
          onChange={(value) => setConfig(defaults(value))}
        />
      </header>
      <Preview
        config={config}
        key={[scene, seconds, mode, response, run].join("/")}
        reset={() => setRun((value) => value + 1)}
      >
        <Timing config={config} patch={patch} />
      </Preview>
      <p className={styles.notice}>
        浏览器可以隐藏画面。要保护内容，业务服务端应校验当前用户、任务与截止时间，再返回受保护资源。等待时长无法证明用户看完了广告，发奖还需核验平台回执。
      </p>
      <Appearance config={config} patch={patch} />
      <CopyPanel config={config} />
    </div>
  );
}
