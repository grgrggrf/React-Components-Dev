import { memo, useEffect, useMemo, useState } from "react";
import type { ComponentProps } from "react";
import { Button, Empty, InputNumber, Segmented, Slider, Switch, message, theme } from "antd";
import {
  CartoonLoader,
  CommonIcon,
  DropdownSelect,
  FloatingIcon,
  ResponsiveTabs,
  SearchInput,
} from "../../uiComponents";
import type { PriorityLevel, WebsiteIconName, WebsiteIconPalette } from "../../uiComponents";
import { throttle } from "../../utils/throttle/throttle";
import { IconColorPicker } from "./IconColorPicker";
import { iconGroups, iconLibraryCatalog, searchLibraryIcons } from "./iconLibraryCatalog";
import type { CatalogIcon, IconScene } from "./iconLibraryCatalog";
import { WebsiteIconPreview } from "./WebsiteIconPreview";

type IconState = "normal" | "unselected" | "animated" | "unselectedAnimated";
const priorityLevels = { low: "低", normal: "普通", high: "高" } as const;
const scenes: Record<IconScene, string> = {
  floating: "悬浮按钮",
  common: "常用操作",
  task: "任务管理",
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
const statePresets: {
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
const normalAppearance = statePresets[0];
const styleTabs = [
  { key: "all", label: `全部 ${iconLibraryCatalog.length}` },
  ...Object.entries(iconGroups).map(([key, { label }]) => ({
    key, label: `${label} ${iconLibraryCatalog.filter(icon => icon.style === key).length}`,
  })),
];

function OpacityControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<number>();
  const updatePreview = useMemo(() => throttle(onChange, 80), [onChange]);
  useEffect(() => () => {
    // 切换工作台页面可能先隐藏滑块，此时也提交最后一次拖动值。
    updatePreview.flush();
    updatePreview.cancel();
  }, [updatePreview]);
  const displayed = draft ?? value;

  return <div>
    <label htmlFor="icon-opacity" className="text-sm">未选中透明度 · {Math.round(displayed * 100)}%</label>
    <Slider id="icon-opacity" min={0.1} max={1} step={0.05} value={displayed}
      onChange={next => {
        setDraft(next);
        updatePreview(next);
      }}
      onChangeComplete={() => {
        updatePreview.flush();
        setDraft(undefined);
      }}
    />
  </div>;
}

/** 页面专用预览：未选中只改变外观；失败图标的动效使用轻柔呼吸。 */
const IconPreview = memo(function IconPreview({
  icon,
  scene,
  appearance,
  size,
  color,
  opacity,
  strokeWidth,
  nonScalingStroke,
  websitePalette,
  backgroundColor,
  level,
}: {
  icon: CatalogIcon;
  scene?: IconScene;
  appearance: (typeof statePresets)[number];
  size: number;
  color: string;
  opacity: number;
  strokeWidth?: number;
  nonScalingStroke: boolean;
  websitePalette?: WebsiteIconPalette;
  backgroundColor?: string;
  level?: PriorityLevel;
}) {
  if (icon.kind === "illustration") return <CommonIcon name={icon.name} size={size} label={icon.label}
    backgroundColor={backgroundColor} animated={appearance.animated} selected={!appearance.muted} unselectedOpacity={opacity} />;
  if (icon.kind === "floating") return <span role="img" aria-label={icon.label}
    className={appearance.animated ? "inline-flex motion-safe:animate-pulse" : "inline-flex"}
    style={{ fontSize: size, color, opacity: appearance.muted ? opacity : 1 }}>
    <FloatingIcon name={icon.name} variant={icon.variant} />
  </span>;
  if (icon.kind === "common") return <CommonIcon
    name={icon.name} visualStyle={icon.style === "website" ? undefined : icon.style} size={size}
    color={icon.style === "website" ? undefined : color} websitePalette={websitePalette}
    selected={!appearance.muted} unselectedOpacity={opacity}
    animated={appearance.animated} level={level}
    label={icon.name === "priority" ? `${priorityLevels[level ?? "normal"]}优先级` : icon.label}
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

const CatalogCard = memo(function CatalogCard({ active, background, ...preview }: ComponentProps<typeof IconPreview> & {
  active: boolean;
  background: string;
}) {
  const { icon } = preview;
  return <button
    type="button"
    data-icon-value={icon.value}
    aria-pressed={active}
    aria-label={`复制${icon.label}的组件代码`}
    title={`${icon.label} · ${icon.value}\n${[iconGroups[icon.style].label, ...icon.scenes.map(use => scenes[use])].join(" / ")}\n点击复制组件代码`}
    className={`group min-w-0 cursor-pointer rounded-lg border p-1.5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-primary ${active ? "border-app-primary bg-app-selected" : "border-app-border hover:border-blue-400 hover:bg-app-selected"}`}
  >
    <div className="flex h-14 items-center justify-center rounded" aria-hidden="true"
      style={{ background: icon.kind === "illustration" ? undefined : background }}>
      <IconPreview {...preview} backgroundColor={icon.kind === "illustration" ? background : undefined} />
    </div>
    <p className="mt-1 truncate text-xs font-medium group-hover:text-app-primary">{icon.label}</p>
  </button>;
});

/** 统一展示加载器和常用图标，筛选、预览与复制都使用同一份目录。 */
export default function IconLibrary() {
  const { token } = theme.useToken();
  const [messageApi, messageContext] = message.useMessage();
  const [style, setStyle] = useState<"all" | keyof typeof iconGroups>("all");
  const [selectedScene, setScene] = useState<"all" | IconScene>("all");
  const scene = style === "website" ? "all" : selectedScene;
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CatalogIcon["value"]>("planet");
  const [state, setState] = useState<IconState>("normal");
  const [animationEnabled, setAnimationEnabled] = useState(true);
  const states = useMemo(() => statePresets.map(preset => ({
    ...preset, animated: animationEnabled && preset.animated,
  })), [animationEnabled]);
  const [priorityLevel, setPriorityLevel] = useState<PriorityLevel>("normal");
  const [standardSize, setStandardSize] = useState(48);
  const [siteSize, setSiteSize] = useState(24);
  const [strokeWidth, setStrokeWidth] = useState<number>();
  const [nonScalingStroke, setNonScalingStroke] = useState(false);
  const [color, setColor] = useState<string>();
  const [sitePalettes, setSitePalettes] = useState<Partial<Record<WebsiteIconName, WebsiteIconPalette>>>({});
  const [opacityOverride, setOpacity] = useState<number>();
  const [backgroundColors, setBackgroundColors] = useState<Partial<Record<CatalogIcon["value"], string>>>({});
  const [backgroundEnabled, setBackgroundEnabled] = useState<Partial<Record<CatalogIcon["value"], boolean>>>({});
  const [showScrollbar, setShowScrollbar] = useState(true);
  const [feedback, setFeedback] = useState({ code: "", text: "" });
  const matches = useMemo(() => searchLibraryIcons(query), [query]);
  const icons = useMemo(() => matches.filter(
    (icon) =>
      (style === "all" || icon.style === style) &&
      (scene === "all" ||
        (icon.scenes as readonly IconScene[]).includes(scene)),
  ), [matches, style, scene]);
  const groups = useMemo(() => Object.entries(iconGroups).map(([key, { label }]) => ({
    key, label, items: icons.filter(icon => icon.style === key),
  })).filter(group => group.items.length > 0), [icons]);
  // 筛选后选中项不在结果里时直接展示第一项，避免详情与列表不一致。
  const current = icons.find((icon) => icon.value === selected) ?? icons[0];
  function opacityFor(icon?: CatalogIcon) {
    return opacityOverride ?? (icon?.kind === "illustration" && icon.style !== "cartoon" ? 1 : 0.4);
  }
  const opacity = opacityFor(current);
  const siteName = current?.style === "website" ? current.name : undefined;
  const sitePalette = current?.style === "website" ? sitePalettes[current.name] ?? current.palette : undefined;
  const size = siteName ? siteSize : standardSize;
  const currentScene =
    scene === "all" ? (current?.scenes[0] ?? "normal") : scene;
  const currentColor = color ?? current?.color ?? "#1677ff";
  const appearance = states.find((item) => item.value === state)!;
  /** 每个图标单独保存背景色；恢复原色后，白色图标自动使用深色底。 */
  function backgroundSwatch(icon: CatalogIcon, iconColor: string) {
    return backgroundColors[icon.value] ??
      (iconColor.toLowerCase() === "#ffffff" ? "#334155" : token.colorBgLayout);
  }
  function hasBackground(icon: CatalogIcon) {
    return backgroundEnabled[icon.value] ?? (icon.kind !== "illustration");
  }
  function background(icon: CatalogIcon, iconColor: string) {
    return hasBackground(icon) ? backgroundSwatch(icon, iconColor) : "transparent";
  }
  /** 直接用本次点击的图标生成代码，不等待选中状态更新，避免复制到上一个图标。 */
  function buildCode(icon: CatalogIcon, iconColor: string) {
    const opacity = opacityFor(icon);
    if (icon.kind === "illustration") return [
      'import { CommonIcon } from "./uiComponents";', "",
      "export default function IllustrationIcon() {",
      "  return <CommonIcon",
      `    name="${icon.name}" label="${icon.label}" size={${standardSize}}`,
      ...(hasBackground(icon) ? [`    backgroundColor="${backgroundSwatch(icon, iconColor)}"`] : []),
      `    selected={${!appearance.muted}} unselectedOpacity={${opacity}} animated={${appearance.animated}}`,
      "  />;", "}",
    ].join("\n");
    if (icon.kind === "floating") return [
      'import { FloatingIcon } from "./uiComponents";', "",
      "export default function ActionIcon() {",
      `  return <span role="img" aria-label="${icon.label}" className="${appearance.animated ? "inline-flex motion-safe:animate-pulse" : "inline-flex"}"`,
      `    style={{ fontSize: ${standardSize}, color: "${iconColor}", background: "${background(icon, iconColor)}", opacity: ${appearance.muted ? opacity : 1} }}>`,
      `    <FloatingIcon name="${icon.name}" variant="${icon.variant}" />`,
      "  </span>;", "}",
    ].join("\n");
    if (icon.style === "website") return [
      'import { CommonIcon } from "./uiComponents";',
      "",
      "export default function SiteMark() {",
      "  return (",
      "    <CommonIcon",
      `      name="${icon.name}"`,
      `      label="${icon.label}"`,
      `      size={${siteSize}}`,
      ...(strokeWidth === undefined ? [] : [`      strokeWidth={${strokeWidth}}`]),
      `      nonScalingStroke={${nonScalingStroke}}`,
      `      selected={${!appearance.muted}}`,
      `      unselectedOpacity={${opacity}}`,
      `      animated={${appearance.animated}}`,
      "      websitePalette={{",
      ...Object.entries(sitePalettes[icon.name] ?? icon.palette).map(([key, value]) => `        ${key}: "${value}",`),
      "      }}",
      "    />",
      "  );",
      "}",
    ].join("\n");
    if (icon.kind === "common") return [
      'import { CommonIcon } from "./uiComponents";',
      "",
      "// 放在组件的 JSX 中；未选中只改变外观，不禁用按钮。",
      `<div style={{ background: ${JSON.stringify(background(icon, iconColor))}, padding: 16 }}>`,
      "  <CommonIcon",
      `    name="${icon.name}"`,
      ...(icon.name === "priority" ? [`    level="${priorityLevel}"`] : []),
      `    visualStyle="${icon.style}"`,
      `    size={${standardSize}}`,
      ...(strokeWidth === undefined ? [] : [`    strokeWidth={${strokeWidth}}`]),
      `    nonScalingStroke={${nonScalingStroke}}`,
      `    color=${JSON.stringify(iconColor)}`,
      `    selected={${!appearance.muted}}`,
      `    unselectedOpacity={${opacity}}`,
      `    animated={${appearance.animated}}`,
      `    label=${JSON.stringify(icon.name === "priority" ? priorityLevels[priorityLevel] + "优先级" : icon.label)}`,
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
      `        size={${standardSize}}`,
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
            展示状态只作用于当前图标。点击图标即可复制包含当前尺寸与状态的组件代码。
          </p>
        </div>
        <span className="rounded-full bg-app-selected px-3 py-1 text-xs text-app-primary">
          {iconLibraryCatalog.length} 个图标 · {Object.keys(iconGroups).length} 个分类
        </span>
      </header>

      <section className={panel} aria-label="图标筛选">
        <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_160px_160px]">
          <SearchInput
            value={query}
            onChange={setQuery}
            size="middle"
            allowClear
            placeholder="搜名称、拼音、首字母或英文，如 xxx、star"
            ariaLabel="搜索图标"
          />
          <DropdownSelect<IconScene | "all">
            appearance="theme"
            className="contents"
            aria-label="按用途分类"
            value={scene}
            onChange={next => { if (next !== undefined) setScene(next); }}
            disabled={style === "website"}
            options={[
              { value: "all", label: "全部用途" },
              ...(Object.keys(scenes) as IconScene[]).map(value => ({
                value,
                label: scenes[value],
              })),
            ]}
          />
          <DropdownSelect<IconState>
            appearance="theme"
            className="contents"
            aria-label="当前图标展示状态"
            value={state}
            onChange={next => { if (next !== undefined) setState(next); }}
            options={states.map(({ value, label }) => ({ value, label }))}
          />
        </div>
        <div className="mt-2">
          <ResponsiveTabs
            activeKey={style}
            onChange={(key) => setStyle(key as typeof style)}
            variant="pill"
            size="small"
            items={styleTabs}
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
            onClick={event => {
              if (!(event.target instanceof Element)) return;
              const value = event.target.closest<HTMLButtonElement>("button[data-icon-value]")?.dataset.iconValue;
              const icon = icons.find(item => item.value === value);
              if (!icon) return;
              const active = current?.value === icon.value;
              setSelected(icon.value);
              if (!active) setColor(undefined);
              void copyCode(icon, active ? currentColor : icon.color);
            }}
            className={`max-h-[60dvh] space-y-4 overflow-x-hidden overflow-y-scroll rounded p-1 focus-visible:outline-2 focus-visible:outline-app-primary ${showScrollbar ? "[scrollbar-gutter:stable]" : "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}`}
          >
          {icons.length === 0 && (
            <Empty description="没有匹配的图标，请更换关键词或分类。" />
          )}
          {groups.map(({ key: group, label, items: groupIcons }) => {
            return (
              <div key={group}>
                <h2 className="text-sm font-semibold">
                  {label}{" "}
                  <span className="text-xs font-normal text-app-secondary">
                    {groupIcons.length}
                  </span>
                </h2>
                <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
                  {groupIcons.map(icon => {
                    const active = current?.value === icon.value;
                    const iconColor = active ? currentColor : icon.color;
                    return <CatalogCard
                      key={icon.value}
                      icon={icon}
                      active={active}
                      background={background(icon, iconColor)}
                      appearance={active ? appearance : normalAppearance}
                      scene={scene === "all" ? icon.scenes[0] : scene}
                      size={36}
                      color={iconColor}
                      opacity={active && appearance.muted ? opacity : 1}
                      strokeWidth={active ? strokeWidth : undefined}
                      nonScalingStroke={active && nonScalingStroke}
                      level={active && icon.kind === "common" && icon.name === "priority" ? priorityLevel : undefined}
                      websitePalette={icon.style === "website" ? sitePalettes[icon.name] : undefined}
                    />;
                  })}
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
                {iconGroups[current.style].label}{siteName ? "" : ` / ${scenes[currentScene]}`}
              </span>
              <h2 className="mt-1 text-base font-semibold">{current.label}</h2>
              <p className="mt-1 break-all text-xs text-app-secondary">
                {current.value}
              </p>
              <p className="mt-1 text-xs text-app-secondary">
                {current.description}
              </p>
            </div>
            {current.kind === "common" && current.name === "priority" && <div className="space-y-1">
              <div className="text-sm" id="priority-level-label">优先级档位</div>
              <Segmented<PriorityLevel> block aria-labelledby="priority-level-label" value={priorityLevel} onChange={setPriorityLevel}
                options={(Object.keys(priorityLevels) as PriorityLevel[]).map(level => ({
                  value: level,
                  label: <span className="inline-flex items-center gap-1"><CommonIcon name="priority" level={level} size={16} />{priorityLevels[level]}</span>,
                }))} />
            </div>}
            {current.style === "website" && <WebsiteIconPreview name={current.name}
              label={current.label} palette={sitePalettes[current.name] ?? current.palette} defaultPalette={current.palette}
              onPaletteChange={palette => setSitePalettes(previous => ({ ...previous, [current.name]: palette }))}
              size={size} strokeWidth={strokeWidth} nonScalingStroke={nonScalingStroke} />}
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="icon-animation-enabled" className="text-sm">播放图标动画</label>
              <Switch id="icon-animation-enabled" checked={animationEnabled} onChange={setAnimationEnabled} />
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
                    style={{ background: current.kind === "illustration" ? undefined : background(current, currentColor) }}
                    aria-hidden="true"
                  >
                    <IconPreview
                      icon={current}
                      backgroundColor={current.kind === "illustration" ? background(current, currentColor) : undefined}
                      level={current.kind === "common" && current.name === "priority" ? priorityLevel : undefined}
                      scene={currentScene}
                      appearance={option}
                      size={size}
                      strokeWidth={strokeWidth}
                      nonScalingStroke={nonScalingStroke}
                      color={currentColor}
                      websitePalette={sitePalette}
                      opacity={option.muted ? opacity : 1}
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
                min={siteName ? 16 : 24}
                max={96}
                value={size}
                onChange={siteName ? setSiteSize : setStandardSize}
              />
            </div>
            {current.kind !== "floating" && current.kind !== "illustration" && <><div className="space-y-2">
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
            </p></>}
            {!siteName && current.kind !== "illustration" && <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="icon-color" className="text-sm">
                当前图标颜色
              </label>
              <div className="flex items-center gap-2">
                <IconColorPicker
                  key={current.value}
                  id="icon-color"
                  value={currentColor}
                  onCommit={setColor}
                />

                <Button size="small" onClick={() => setColor(undefined)}>
                  恢复原色
                </Button>
              </div>
            </div>}
            <OpacityControl value={opacity} onChange={setOpacity} />
            {!siteName && <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="icon-enable-background" className="text-sm">
                当前图标背景颜色
              </label>
              <div className="flex items-center gap-2">
                <Switch id="icon-enable-background" checked={hasBackground(current)}
                  onChange={enabled => setBackgroundEnabled(previous => ({ ...previous, [current.value]: enabled }))} />
                {hasBackground(current) && <><IconColorPicker
                  key={current.value}
                  id="icon-background-color"
                  value={backgroundSwatch(current, currentColor)}
                  onCommit={hex => setBackgroundColors(previous => ({ ...previous, [current.value]: hex }))}
                />
                <Button size="small" onClick={() => setBackgroundColors(previous => {
                  const next = { ...previous };
                  delete next[current.value];
                  return next;
                })}>
                  恢复原色
                </Button></>}
              </div>
            </div>}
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
            {siteName ? " · 复制内容包含浅色与深色配色。导入路径按项目位置调整。" : "；导入路径按项目位置调整。外层样式也一并复制。"}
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
