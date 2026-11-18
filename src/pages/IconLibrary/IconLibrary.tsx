import { memo, useState } from "react";
import { Button, Empty, InputNumber, Select, Slider, Switch, message, theme } from "antd";
import {
  CartoonLoader,
  CommonIcon,
  ResponsiveTabs,
  SearchInput,
  loaderStyles,
} from "../../uiComponents";
import type {
  LoaderStyle,
} from "../../uiComponents";
import { iconLibraryCatalog } from "./iconLibraryCatalog";
import type { CatalogIcon, IconScene } from "./iconLibraryCatalog";

type IconState = "normal" | "unselected" | "animated" | "unselectedAnimated";
const scenes: Record<IconScene, string> = {
  common: "常用操作",
  video: "视频影音",
  shopping: "电商购物",
  reading: "小说阅读",
  theme: "主题切换",
  social: "互动反馈",
  ai: "AI 智能",
  comics: "漫画网站",
  art: "插画设计",
  automotive: "汽车出行",
  normal: "页面加载",
  loading: "按钮加载",
  error: "加载失败",
};
const states: {
  value: IconState;
  label: string;
  animated: boolean;
  muted: boolean;
}[] = [
  { value: "normal", label: "正常", animated: false, muted: false },
  { value: "unselected", label: "未选中", animated: false, muted: true },
  { value: "animated", label: "动画效果", animated: true, muted: false },
  {
    value: "unselectedAnimated",
    label: "未选中动画",
    animated: true,
    muted: true,
  },
];
const panel = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-3 sm:p-4";

/** 页面专用预览：未选中只改变外观；失败图标的动效使用轻柔呼吸。 */
const IconPreview = memo(function IconPreview({
  icon,
  scene,
  state,
  size,
  color,
  opacity,
  strokeWidth,
  nonScalingStroke,
}: {
  icon: CatalogIcon;
  scene: IconScene;
  state: IconState;
  size: number;
  color: string;
  opacity: number;
  strokeWidth?: number;
  nonScalingStroke: boolean;
}) {
  const appearance = states.find((item) => item.value === state)!;
  if (icon.kind === "common") return <CommonIcon
    name={icon.name} visualStyle={icon.style} size={size} color={color}
    selected={!appearance.muted} unselectedOpacity={opacity}
    animated={appearance.animated} label={icon.label}
    strokeWidth={strokeWidth} nonScalingStroke={nonScalingStroke}
  />;
  return (
    <div
      style={{
        opacity: appearance.muted ? opacity : 1,
        filter: appearance.muted ? "grayscale(1)" : "none",
      }}
    >
      <div
        className={
          appearance.animated && scene === "error"
            ? "motion-safe:animate-pulse"
            : undefined
        }
      >
        <CartoonLoader
          visualStyle={icon.style}
          shape={icon.value}
          status={scene === "loading" || scene === "error" ? scene : "normal"}
          size={size}
          color={color}
          strokeWidth={strokeWidth}
          nonScalingStroke={nonScalingStroke}
          animated={appearance.animated && scene !== "error"}
          showLabel={false}
          label={icon.label}
        />
      </div>
    </div>
  );
});

/** 统一展示加载器和常用图标，筛选、预览与复制都使用同一份目录。 */
export default function IconLibrary() {
  const { token } = theme.useToken();
  const [messageApi, messageContext] = message.useMessage();
  const [style, setStyle] = useState<"all" | LoaderStyle>("all");
  const [scene, setScene] = useState<"all" | IconScene>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CatalogIcon["value"]>("planet");
  const [state, setState] = useState<IconState>("normal");
  const [size, setSize] = useState(48);
  const [strokeWidth, setStrokeWidth] = useState<number>();
  const [nonScalingStroke, setNonScalingStroke] = useState(false);
  const [color, setColor] = useState<string>();
  const [opacity, setOpacity] = useState(0.4);
  const [backgroundColors, setBackgroundColors] = useState<Partial<Record<CatalogIcon["value"], string>>>({});
  const [showScrollbar, setShowScrollbar] = useState(true);
  const [feedback, setFeedback] = useState({ code: "", text: "" });
  const keyword = query.trim().toLowerCase();
  const icons = iconLibraryCatalog.filter(
    (icon) =>
      (style === "all" || icon.style === style) &&
      (scene === "all" ||
        (icon.scenes as readonly IconScene[]).includes(scene)) &&
      `${icon.label} ${icon.value} ${icon.description}`
        .toLowerCase()
        .includes(keyword),
  );
  // 筛选后选中项不在结果里时直接展示第一项，避免详情与列表不一致。
  const current = icons.find((icon) => icon.value === selected) ?? icons[0];
  const currentScene =
    scene === "all" ? (current?.scenes[0] ?? "normal") : scene;
  const currentColor = color ?? current?.color ?? "#1677ff";
  const appearance = states.find((item) => item.value === state)!;
  /** 每个图标单独保存背景色；恢复原色后，白色图标自动使用深色底。 */
  function background(icon: CatalogIcon, iconColor: string) {
    return backgroundColors[icon.value] ??
      (iconColor.toLowerCase() === "#ffffff" ? "#334155" : token.colorBgLayout);
  }
  /** 直接用本次点击的图标生成代码，不等待选中状态更新，避免复制到上一个图标。 */
  function buildCode(icon: CatalogIcon, iconColor: string) {
    if (icon.kind === "common") return [
      'import { CommonIcon } from "./uiComponents";',
      "",
      "// 放在组件的 JSX 中；未选中只改变外观，不禁用按钮。",
      `<div style={{ background: ${JSON.stringify(background(icon, iconColor))}, padding: 16 }}>`,
      "  <CommonIcon",
      `    name="${icon.name}"`,
      `    visualStyle="${icon.style}"`,
      `    size={${size}}`,
      ...(strokeWidth === undefined ? [] : [`    strokeWidth={${strokeWidth}}`]),
      `    nonScalingStroke={${nonScalingStroke}}`,
      `    color=${JSON.stringify(iconColor)}`,
      `    selected={${!appearance.muted}}`,
      `    unselectedOpacity={${opacity}}`,
      `    animated={${appearance.animated}}`,
      `    label=${JSON.stringify(icon.label)}`,
      "  />",
      "</div>",
    ].join("\n");
    const iconScene = scene === "all" ? icon.scenes[0]
      : scene === "loading" || scene === "error" ? scene : "normal";
    const pulse = appearance.animated && iconScene === "error";
    return [
      'import { CartoonLoader } from "./uiComponents";',
      "",
      "// 放在组件的 JSX 中；未选中为灰度外观，不会禁用点击。",
      ...(pulse
        ? ["// 呼吸动画使用项目已有的 Tailwind CSS，并遵循减少动画设置。"]
        : []),
      `<div style={{ background: ${JSON.stringify(background(icon, iconColor))}, padding: 16 }}>`,
      `  <div style={{ opacity: ${appearance.muted ? opacity : 1}, filter: "${appearance.muted ? "grayscale(1)" : "none"}" }}>`,
      `    <div${pulse ? ' className="motion-safe:animate-pulse"' : ""}>`,
      "      <CartoonLoader",
      `        visualStyle="${icon.style}"`,
      `        shape="${icon.value}"`,
      `        status="${iconScene}"`,
      `        size={${size}}`,
      ...(strokeWidth === undefined ? [] : [`        strokeWidth={${strokeWidth}}`]),
      `        nonScalingStroke={${nonScalingStroke}}`,
      `        color=${JSON.stringify(iconColor)}`,
      `        animated={${appearance.animated && iconScene !== "error"}}`,
      "        showLabel={false}",
      `        label=${JSON.stringify(icon.label)}`,
      "      />",
      "    </div>",
      "  </div>",
      "</div>",
    ].join("\n");
  }
  const code = current ? buildCode(current, currentColor) : "";

  async function copyCode(icon: CatalogIcon, iconColor: string) {
    const copiedCode = buildCode(icon, iconColor);
    try {
      await navigator.clipboard.writeText(copiedCode);
      setFeedback({
        code: copiedCode,
        text: `已复制「${icon.label}」的组件代码`,
      });
      messageApi.success({
        key: "icon-copy",
        content: `已复制「${icon.label}」`,
        duration: 2,
      });
    } catch {
      const text = "自动复制不可用，请展开下方代码手动复制。";
      setFeedback({ code: copiedCode, text });
      messageApi.error({ key: "icon-copy", content: text });
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-3 p-1 text-app-text sm:p-3">
      {messageContext}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">图标库</h1>
          <p className="mt-1 text-xs text-app-secondary">
            点击图标立即复制组件代码；当前尺寸与状态会一起复制。
          </p>
        </div>
        <span className="rounded-full bg-app-selected px-3 py-1 text-xs text-app-primary">
          {iconLibraryCatalog.length} 个图标 · 2 种风格
        </span>
      </header>

      <section className={panel} aria-label="图标筛选">
        <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_160px_160px]">
          <SearchInput
            value={query}
            onChange={setQuery}
            size="middle"
            allowClear
            placeholder="搜索图标名称、英文标识或描述…"
            ariaLabel="搜索图标"
          />
          <Select
            aria-label="按用途分类"
            value={scene}
            onChange={setScene}
            className="w-full"
            options={[
              { value: "all", label: "全部用途" },
              ...Object.entries(scenes).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
          <Select
            aria-label="图标展示状态"
            value={state}
            onChange={setState}
            className="w-full"
            options={states.map(({ value, label }) => ({ value, label }))}
          />
        </div>
        <div className="mt-2">
          <ResponsiveTabs
            activeKey={style}
            onChange={(key) => setStyle(key as typeof style)}
            variant="pill"
            size="small"
            items={[
              { key: "all", label: `全部风格 ${iconLibraryCatalog.length}` },
              ...Object.entries(loaderStyles).map(([key, value]) => ({
                key,
                label: `${value.label} ${iconLibraryCatalog.filter((icon) => icon.style === key).length}`,
              })),
            ]}
          />
        </div>
        <span className="text-xs text-app-secondary" aria-live="polite">
          找到 {icons.length} 个图标
        </span>
      </section>

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className={panel} aria-label="图标分类列表">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">图标分类列表</h2>
            <Button
              size="small"
              className="ml-auto"
              aria-controls="icon-catalog-scroll"
              onClick={() => setShowScrollbar(value => !value)}
            >
              {showScrollbar ? "隐藏滚动条" : "显示滚动条"}
            </Button>
          </div>
          {/* 只隐藏滚动条外观，鼠标滚轮、触摸和键盘滚动始终保留。 */}
          <div
            id="icon-catalog-scroll"
            role="region"
            aria-label="可上下滚动的图标列表"
            tabIndex={0}
            className={`max-h-[60dvh] space-y-4 overflow-x-hidden overflow-y-scroll rounded p-1 focus-visible:outline-2 focus-visible:outline-app-primary ${showScrollbar ? "[scrollbar-gutter:stable]" : "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}`}
          >
          {icons.length === 0 && (
            <Empty description="没有匹配的图标，请更换关键词或分类。" />
          )}
          {(Object.keys(loaderStyles) as LoaderStyle[]).map((group) => {
            const groupIcons = icons.filter((icon) => icon.style === group);
            if (!groupIcons.length) return null;
            return (
              <div key={group}>
                <h2 className="text-sm font-semibold">
                  {loaderStyles[group].label}{" "}
                  <span className="text-xs font-normal text-app-secondary">
                    {groupIcons.length}
                  </span>
                </h2>
                <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
                  {groupIcons.map((icon) => (
                    <button
                      key={icon.value}
                      type="button"
                      aria-pressed={current?.value === icon.value}
                      aria-label={`复制${icon.label}的组件代码`}
                      title={`${icon.label} · ${icon.value}\n${icon.scenes.map((use) => scenes[use]).join(" / ")}\n点击复制组件代码`}
                      onClick={() => {
                        const iconColor =
                          current?.value === icon.value
                            ? currentColor
                            : icon.color;
                        setSelected(icon.value);
                        if (current?.value !== icon.value) setColor(undefined);
                        void copyCode(icon, iconColor);
                      }}
                      className={`group min-w-0 cursor-pointer rounded-lg border p-1.5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-primary ${current?.value === icon.value ? "border-app-primary bg-app-selected" : "border-app-border hover:border-blue-400 hover:bg-app-selected"}`}
                    >
                      <div
                        className="flex h-14 items-center justify-center rounded"
                        style={{
                          background: background(
                            icon,
                            current?.value === icon.value
                              ? currentColor
                              : icon.color,
                          ),
                        }}
                        aria-hidden="true"
                      >
                        <IconPreview
                          icon={icon}
                          scene={scene === "all" ? icon.scenes[0] : scene}
                          state={state}
                          size={36}
                          strokeWidth={strokeWidth}
                          nonScalingStroke={nonScalingStroke}
                          color={
                            current?.value === icon.value
                              ? currentColor
                              : icon.color
                          }
                          opacity={opacity}
                        />
                      </div>
                      <p className="mt-1 truncate text-xs font-medium group-hover:text-app-primary">
                        {icon.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          </div>
        </section>

        {current && (
          <aside className={`${panel} space-y-3`} aria-label="当前图标配置">
            <div>
              <span className="text-xs text-app-primary">
                {loaderStyles[current.style].label} / {scenes[currentScene]}
              </span>
              <h2 className="mt-1 text-base font-semibold">{current.label}</h2>
              <p className="mt-1 break-all text-xs text-app-secondary">
                {current.value}
              </p>
              <p className="mt-1 text-xs text-app-secondary">
                {current.description}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {states.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => setState(option.value)}
                  aria-pressed={state === option.value}
                  className={`min-w-0 cursor-pointer overflow-hidden rounded-[var(--app-radius)] border p-2 focus-visible:outline-2 focus-visible:outline-app-primary ${state === option.value ? "border-app-primary" : "border-app-border"}`}
                >
                  <div
                    className="flex min-h-28 items-center justify-center rounded-lg"
                    style={{ background: background(current, currentColor) }}
                    aria-hidden="true"
                  >
                    <IconPreview
                      icon={current}
                      scene={currentScene}
                      state={option.value}
                      size={size}
                      strokeWidth={strokeWidth}
                      nonScalingStroke={nonScalingStroke}
                      color={currentColor}
                      opacity={opacity}
                    />
                  </div>
                  <span className="mt-2 block text-xs">{option.label}</span>
                </button>
              ))}
            </div>
            <p className="text-xs leading-5 text-app-secondary">
              未选中采用灰度与透明度，仍可点击。常用图标有各自的动画，加载失败使用呼吸动画。系统设置为减少动画时停止播放。
            </p>
            <div>
              <label htmlFor="icon-size" className="text-sm">
                图标大小 · {size}px
              </label>
              <Slider
                id="icon-size"
                min={24}
                max={96}
                value={size}
                onChange={setSize}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="icon-stroke-width" className="block text-sm">
                描边宽度（Stroke width）
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <InputNumber<number>
                  id="icon-stroke-width"
                  min={0}
                  max={12}
                  step={0.1}
                  placeholder="原始线宽"
                  value={strokeWidth ?? null}
                  onChange={value => setStrokeWidth(value ?? undefined)}
                  className="min-w-0 flex-1"
                />
                <Button size="small" onClick={() => {
                  setStrokeWidth(undefined);
                  setNonScalingStroke(false);
                }}>恢复默认</Button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="icon-non-scaling-stroke" className="min-w-0 text-sm">
                固定描边宽度
                <span className="block text-xs text-app-secondary">Non-scaling stroke</span>
              </label>
              <Switch id="icon-non-scaling-stroke" checked={nonScalingStroke} onChange={setNonScalingStroke} />
            </div>
            <p className="text-xs leading-5 text-app-secondary">
              {nonScalingStroke
                ? "开启后线宽按屏幕像素固定，放大或缩小图标时不变。"
                : "关闭时线宽随图标大小缩放，数字使用图形自身的坐标单位。"}
              留空保留原始线宽；0 隐藏描边。仅影响线条，不改变填充色块。
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="icon-color" className="text-sm">
                当前图标颜色
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="icon-color"
                  type="color"
                  value={currentColor}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-8 w-10 cursor-pointer"
                />

                <Button size="small" onClick={() => setColor(undefined)}>
                  恢复原色
                </Button>
              </div>
            </div>
            <div>
              <label htmlFor="icon-opacity" className="text-sm">
                未选中透明度 · {Math.round(opacity * 100)}%
              </label>
              <Slider
                id="icon-opacity"
                min={0.1}
                max={1}
                step={0.05}
                value={opacity}
                onChange={setOpacity}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="icon-background-color" className="text-sm">
                当前图标背景颜色
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="icon-background-color"
                  type="color"
                  value={background(current, currentColor)}
                  onChange={(event) => setBackgroundColors({
                    ...backgroundColors,
                    [current.value]: event.target.value,
                  })}
                  className="h-8 w-10 cursor-pointer"
                />
                <Button size="small" onClick={() => setBackgroundColors(previous => {
                  const next = { ...previous };
                  delete next[current.value];
                  return next;
                })}>
                  恢复原色
                </Button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {current && (
        <section className={panel}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">直接用在你的项目里</h2>
            <Button
              size="small"
              type="primary"
              onClick={() => void copyCode(current, currentColor)}
            >
              复制当前配置
            </Button>
          </div>
          <p className="mb-2 text-xs text-app-secondary">
            {current.label} · {appearance.label}
            ；导入路径按项目位置调整。外层样式也一并复制。
          </p>
          <details>
            <summary className="cursor-pointer text-sm text-app-primary">
              查看当前组件代码
            </summary>
            <pre className="max-h-96 overflow-auto rounded-[var(--app-radius)] bg-app-elevated p-4 text-xs leading-6 text-app-text sm:text-sm">
              <code>{code}</code>
            </pre>
          </details>
          <p role="status" className="mt-2 text-sm text-app-primary">
            {feedback.code === code ? feedback.text : ""}
          </p>
        </section>
      )}
    </div>
  );
}
