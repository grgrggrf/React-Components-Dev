import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState, PresetPart } from "../../components/WorkbenchPresets/PresetScope";
import { useState } from "react";
import {
  Button,
  ConfigProvider,
  InputNumber,
  Segmented,
  Switch,
  Typography,
} from "antd";
import {
  ResponsiveLayout,
  ResponsiveTabs,
  type LayoutVariant,
} from "../../uiComponents";
import styles from "./LayoutShowcase.module.css";
import { diagramTheme, regionLabel as label } from "./layoutDiagram";
import { layouts, Thumbnail } from "./LayoutOptions";
import { LayoutRecoveryDemo } from "./LayoutRecoveryDemo";
import { LandingStudio } from "./LandingStudio";
const devices = { 电脑: "100%", 平板: "768px", 手机: "375px" };

export default function LayoutShowcase() {
  const [mode, setMode] = usePresetState("mode", "页面搭建");
  return <div className={styles.page}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 style={{ marginBottom: 0 }}><WorkbenchText>布局</WorkbenchText></h1>
      <Segmented<string> options={["页面搭建", "基础布局", "异常演示"]} value={mode} onChange={setMode} />
    </div>
    {mode === "异常演示" && <LayoutRecoveryDemo />}
    <div hidden={mode !== "页面搭建"}>
      <PresetPart group="landing" active={mode === "页面搭建"}><LandingStudio /></PresetPart>
    </div>
    <div hidden={mode !== "基础布局"}>
      <PresetPart group="basic" active={mode === "基础布局"}><BasicLayout /></PresetPart>
    </div>
  </div>;
}

/** 预览和复制代码共用当前参数；设备选择仅调整预览容器宽度。 */
function BasicLayout() {
  const [variant, setVariant] = usePresetState<LayoutVariant>("variant", "stack");
  const [device, setDevice] = useState<keyof typeof devices>("电脑");
  const [headerHeight, setHeaderHeight] = usePresetState("headerHeight", 64);
  const [footerHeight, setFooterHeight] = usePresetState("footerHeight", 56);
  const [siderWidth, setSiderWidth] = usePresetState("siderWidth", 200);
  const [showFooter, setShowFooter] = usePresetState("showFooter", true);
  const [feedback, setFeedback] = useState({ code: "", message: "" });
  const hasSider = variant !== "stack";
  const dimensions = {
    variant,
    headerHeight,
    footerHeight,
    ...(hasSider ? { siderWidth } : {}),
  };
  const code = [
    'import { ConfigProvider } from "antd";',
    'import { ResponsiveLayout } from "./uiComponents/ResponsiveLayout";',
    "",
    `const theme = ${JSON.stringify(diagramTheme, null, 2)};`,
    "",
    `const region = (name: string) => <span style={{ display: "grid", width: "100%", height: "100%", placeItems: "center", color: "#fff" }}>{name}</span>;`,
    "",
    "export default function Example() {",
    "  return (",
    "    <ConfigProvider theme={theme}>",
    "      <ResponsiveLayout",
    `        variant="${variant}"`,
    `        headerHeight={${headerHeight}}`,
    ...(showFooter
      ? [
          `        footerHeight={${footerHeight}}`,
          '        footer={region("Footer")}',
        ]
      : []),
    ...(hasSider
      ? [
          `        siderWidth={${siderWidth}}`,
          '        sider={region("Sider")}',
        ]
      : []),
    '        header={region("Header")}',
    "      >",
    '        {region("Content")}',
    "      </ResponsiveLayout>",
    "    </ConfigProvider>",
    "  );",
    "}",
  ].join("\n");
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ code, message: "已复制" });
    } catch {
      setFeedback({ code, message: "请选中下方代码手动复制" });
    }
  }
  return (
    <div>
      <ResponsiveTabs
        activeKey={variant}
        onChange={(key) => setVariant(key as LayoutVariant)}
        items={layouts.map(({ value, label }) => ({
          key: value,
          label: (
            <span className={styles.tab}>
              <Thumbnail variant={value} />
              {label}
            </span>
          ),
        }))}
      />
      <section className={styles.card} aria-label="布局预览">
        <div className={styles.heading}>
          <h2><WorkbenchText>布局预览</WorkbenchText></h2>
          <Segmented
            value={device}
            options={Object.keys(devices)}
            onChange={(value) => setDevice(value as keyof typeof devices)}
          />
        </div>
        <div className={styles.stage}>
          <div className={styles.frame} style={{ width: devices[device] }}>
            <ConfigProvider theme={diagramTheme}>
              <ResponsiveLayout
                {...dimensions}
                header={label("Header")}
                footer={showFooter ? label("Footer") : undefined}
                sider={hasSider ? label("Sider") : undefined}
              >
                {label("Content")}
              </ResponsiveLayout>
            </ConfigProvider>
          </div>
        </div>
      </section>
      <section className={styles.card}>
        <h2><WorkbenchText>布局参数</WorkbenchText></h2>
        <div className={styles.controls}>
          <label>
            顶栏高度（px）
            <InputNumber
              min={32}
              max={200}
              value={headerHeight}
              onChange={(n) => n !== null && setHeaderHeight(n)}
            />
          </label>
          <label>
            底栏高度（px）
            <InputNumber
              min={24}
              max={160}
              disabled={!showFooter}
              value={footerHeight}
              onChange={(n) => n !== null && setFooterHeight(n)}
            />
          </label>
          {hasSider && (
            <label>
              侧栏宽度（px）
              <InputNumber
                min={80}
                max={400}
                value={siderWidth}
                onChange={(n) => n !== null && setSiderWidth(n)}
              />
            </label>
          )}
          <label>
            显示底栏
            <Switch
              aria-label="显示底栏"
              checked={showFooter}
              onChange={setShowFooter}
            />
          </label>
        </div>
      </section>
      <section className={styles.card}>
        <div className={styles.heading}>
          <h2><WorkbenchText>直接用在你的项目里</WorkbenchText></h2>
          <PresetButton code={code} group="basic" title="基础布局" summary={variant}
            params={{ mode: "基础布局", variant, headerHeight, footerHeight, siderWidth, showFooter }}>
            <Button type="primary" onClick={copyCode}>
              <WorkbenchText>复制组件</WorkbenchText>
            </Button>
          </PresetButton>
        </div>
        <span role="status">{feedback.code === code && feedback.message}</span>
        <pre className={styles.code}>
          <code>{code}</code>
        </pre>
        <Typography.Text type="secondary">
          将导入路径改为你项目中组件所在的位置。
        </Typography.Text>
      </section>
    </div>
  );
}
