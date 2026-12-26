import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button, Input, Switch } from "antd";
import {
  defaultEpisodeBadges,
  DropdownSelect,
  EpisodeDirectory,
  getLoaderOptions,
  useAppTheme,
} from "../../uiComponents";
import type {
  EpisodeBadge,
  EpisodeLoadingIndicator,
  EpisodeMedia,
  EpisodeOrder,
  EpisodeSettings,
  EpisodeSource,
} from "../../uiComponents";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { IconPicker } from "../../components/IconPicker/IconPicker";
import { getLibraryIcon, libraryIconImport } from "../../components/IconPicker/libraryArtwork";
import { defaultLoadingIcon, imageTypes, loadingArtwork, readLoadingImage } from "./loadingIcon";
import type { IndicatorKey, LoadingArtworks, LoadingIconDraft } from "./loadingIcon";
import { copyText } from "../../utils/copyText/copyText";
import { delay } from "../../utils/delay/delay";
import { EpisodeLoadingFeedback } from "../../uiComponents/EpisodeDirectory/EpisodeLoadingFeedback";
import { useEpisodeGrid } from "../../uiComponents/EpisodeDirectory/useEpisodeGrid";
import { defaultBandSize } from "../../uiComponents/EpisodeDirectory/bands";
import { createEpisodeSource } from "./demoSource";
import sourceCode from "./demoSource.ts?raw";

const defaults = {
  media: "video",
  title: "海岸来信",
  layout: "auto",
  longThreshold: 100,
  loading: "page",
  pageIndicator: { kind: "icon-text", shape: "thin-ring", skeletonRows: 3 },
  lazyIndicator: { kind: "icon-text", shape: "pulse-dots", skeletonRows: 1 },
  pageSize: 100,
  batchUnit: "items",
  batchPages: 1,
  bandSize: defaultBandSize,
  showBandTabs: true,
  columns: 6,
  maxHeight: 335,
  showSort: true,
  showJump: true,
  showLocate: true,
  showBadges: true,
  badgeShape: "corner",
  selectedBackground: "#087991",
  selectedColor: "#ffffff",
  emptyText: "暂无选集",
} satisfies EpisodeSettings;
type Config = Required<Pick<EpisodeSettings, keyof typeof defaults>> &
  Pick<EpisodeSettings, "background" | "color" | "itemWidth" | "itemHeight">;
type BadgeMap = Record<number, string>;
function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
      <DropdownSelect<T>
        id={id}
        aria-label={label}
        width="100%"
        animation="none"
        value={value}
        options={(Object.keys(options) as T[]).map((key) => ({ value: key, label: options[key] }))}
        onChange={(v) => {
          if (v !== undefined) onChange(v);
        }}
      />
    </div>
  );
}
function Quantity({
  label,
  value,
  min = 1,
  max,
  onCommit,
  onClear,
  placeholder,
}: {
  label: string;
  value: number | undefined;
  min?: number;
  max: number;
  onCommit: (n: number) => void;
  onClear?: () => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  function commit() {
    if (draft !== null && /^\d+$/.test(draft.trim())) onCommit(Math.max(min, Math.min(max, Number(draft))));
    else if (draft?.trim() === "") onClear?.();
    setDraft(null);
  }
  return (
    <label className="grid min-w-0 gap-1">
      {label}
      <Input
        inputMode="numeric"
        value={draft ?? value ?? ""}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onPressEnter={(e) => e.currentTarget.blur()}
      />
    </label>
  );
}
function Toggle({ label, value, change }: { label: string; value: boolean; change: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-2">
      {label}
      <Switch aria-label={label} checked={value} onChange={change} />
    </label>
  );
}
function Group({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="border-t border-app-border pt-3">
      <summary className="cursor-pointer font-semibold">{label}</summary>
      <div className="mt-3 grid gap-3">{children}</div>
    </details>
  );
}
function Color({ label, value, change }: { label: string; value: string; change: (v: string) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id}>{label}</label>
      <IconColorPicker id={id} value={value} onCommit={change} />
    </div>
  );
}
const allSizes = [0, 12, 24, 99, 100, 240, 750, 12000];
function LoadingPreview({ config, indicator }: { config: Config; indicator: EpisodeLoadingIndicator }) {
  const { container, columns, columnWidth, rowHeight } = useEpisodeGrid({
    ...config,
    columns: Math.min(3, config.columns),
  });
  return (
    <div ref={container} className="min-w-0">
      <EpisodeLoadingFeedback
        indicator={indicator}
        stage={config.loading === "lazy" ? "append" : "page"}
        columns={columns}
        columnWidth={columnWidth}
        count={columns * 12}
        height={config.maxHeight}
        rowHeight={rowHeight}
      />
    </div>
  );
}
const loadingShapes = [...getLoaderOptions("business", "loading"), ...getLoaderOptions("cartoon", "loading")];
function snippet(
  config: EpisodeSettings,
  icons: LoadingArtworks,
  media: EpisodeMedia,
  total: number,
  overrides: BadgeMap,
  order: EpisodeOrder,
  current: number,
  initial: number,
) {
  const iconImports = new Set<string>();
  const iconProps: string[] = [];
  for (const key of ["pageIndicator", "lazyIndicator"] as const) {
    const artwork = icons[key];
    if (!artwork) continue;
    if (artwork.component) iconImports.add(libraryIconImport(artwork.component));
    iconProps.push("    " + key + "={{ ...settings." + key + ", icon: " + artwork.jsx() + " }}");
  }
  return [
    'import { useState } from "react";',
    'import { EpisodeDirectory, type EpisodeSettings } from "./uiComponents/EpisodeDirectory";',
    ...iconImports,
    sourceCode.replace('from "../../uiComponents/', 'from "./uiComponents/'),
    "",
    "const settings = " + JSON.stringify(config, null, 2) + " satisfies EpisodeSettings;",
    "const source = createEpisodeSource(" +
      JSON.stringify(media) +
      ", " +
      total +
      ", " +
      JSON.stringify(overrides) +
      ");",
    "",
    "export default function Example() {",
    "  const [selected, setSelected] = useState(" + current + ");",
    "  return <EpisodeDirectory {...settings} source={source} selectedNumber={selected}",
    ...iconProps,
    "    initialNumber={" + initial + "} defaultOrder=" + JSON.stringify(order),
    "    onSelect={(_item, number) => setSelected(number)} />;",
    "}",
  ].join("\n");
}

export default function EpisodeDirectoryShowcase() {
  const [savedConfig, setConfig] = usePresetState<Config>("config", defaults),
    [total, setTotal] = usePresetState("total", 240),
    [order, setOrder] = usePresetState<EpisodeOrder>("order", "asc");
  // 老收藏只有区间跨度，恢复时保留原有的下拉定位与整目录分页。
  const config = savedConfig.showBandTabs === undefined ? { ...savedConfig, showBandTabs: false } : savedConfig;
  const [selected, setSelected] = usePresetState("selected", 4),
    [initial, setInitial] = usePresetState("initial", 0);
  const [badges, setBadges] = usePresetState("badges", defaultEpisodeBadges),
    [editing, setEditing] = usePresetState("editing", "free"),
    [newLabel, setNewLabel] = useState("");
  const [overrides, setOverrides] = usePresetState<Record<EpisodeMedia, BadgeMap>>("overrides", {
    video: {},
    comic: {},
    novel: {},
  });
  const [assignTo, setAssignTo] = useState(2),
    [announcement, announce] = useState(""),
    [openCode, setOpenCode] = useState(false);
  const [badgeNote, setBadgeNote] = useState("");
  const { mode, palette } = useAppTheme(),
    dark = mode === "dark";
  const media = config.media,
    unit = { video: "集", comic: "话", novel: "章" }[media],
    badge = badges[editing];
  const source = useMemo<EpisodeSource>(() => {
    const demo = createEpisodeSource(media, total, overrides[media]);
    return {
      ...demo,
      async loadRange(range) {
        // 仅在工作台模拟等待，复制的示例与公共组件均由实际数据源决定等待时长。
        await delay(650, { signal: range.signal });
        return demo.loadRange(range);
      },
    };
  }, [media, total, overrides]);
  const current = Math.min(total, selected),
    isLong = config.layout === "long" || (config.layout === "auto" && total >= config.longThreshold);
  const indicatorKey: IndicatorKey = config.loading === "lazy" ? "lazyIndicator" : "pageIndicator";
  const [iconDrafts, setIconDrafts] = usePresetState<Record<IndicatorKey, LoadingIconDraft>>("iconDrafts", {
    pageIndicator: defaultLoadingIcon,
    lazyIndicator: defaultLoadingIcon,
  });
  const [pickerFor, setPickerFor] = useState<IndicatorKey | null>(null);
  const uploadVersions = useRef({ pageIndicator: 0, lazyIndicator: 0 });
  const icons = useMemo(
    () => ({
      pageIndicator: loadingArtwork(iconDrafts.pageIndicator, config.pageIndicator),
      lazyIndicator: loadingArtwork(iconDrafts.lazyIndicator, config.lazyIndicator),
    }),
    [iconDrafts, config.pageIndicator, config.lazyIndicator],
  );
  const settings = {
    ...config,
    badges,
    pageIndicator: { ...config.pageIndicator, icon: icons.pageIndicator?.node },
    lazyIndicator: { ...config.lazyIndicator, icon: icons.lazyIndicator?.node },
  };
  const indicator = settings[indicatorKey];
  const draft = iconDrafts[indicatorKey],
    libraryIcon = getLibraryIcon(draft.library.id);
  let defaultIconColor = palette.secondary;
  if (draft.source === "library") defaultIconColor = draft.library.color ?? libraryIcon?.color ?? palette.primary;
  if (draft.source === "preset") {
    const preset = loadingShapes.find(s => s.value === indicator.shape);
    defaultIconColor = preset?.style === "cartoon" ? preset.color : palette.primary;
  }
  function editIcon(change: Partial<LoadingIconDraft>, key = indicatorKey) {
    setIconDrafts((previous) => ({ ...previous, [key]: { ...previous[key], ...change } }));
  }
  async function uploadIcon(file: File) {
    const key = indicatorKey,
      version = ++uploadVersions.current[key];
    editIcon({ notice: "正在读取图片…" }, key);
    try {
      const image = await readLoadingImage(file);
      if (uploadVersions.current[key] === version) editIcon({ image, filename: file.name, notice: "" }, key);
    } catch (error) {
      if (uploadVersions.current[key] === version)
        editIcon({ notice: error instanceof Error ? error.message : "读取失败，请重新选择图片。" }, key);
    }
  }
  const indicatorName = config.loading === "lazy" ? "触底加载" : "分页加载";
  const [previewIndicator, setPreviewIndicator] = useState(false);
  function editIndicator(change: Partial<EpisodeLoadingIndicator>) {
    setConfig((c) => ({ ...c, [indicatorKey]: { ...c[indicatorKey], ...change } }));
  }
  function patch<K extends keyof Config>(key: K, value: Config[K]) {
    setConfig((c) => ({ ...c, [key]: value }));
  }
  function sort(value: EpisodeOrder) {
    setInitial(0);
    setOrder(value);
  }
  function scale(n: number) {
    setTotal(n);
    setInitial(0);
    setAssignTo((v) => Math.min(n || 1, v));
  }
  function editBadge(k: keyof EpisodeBadge, v: string) {
    setBadges((b) => ({ ...b, [editing]: { ...b[editing], [k]: v } }));
  }
  function colorValue(v: string) {
    const pair = v.match(/#[\da-f]{6}/gi);
    return pair?.[dark && pair.length > 1 ? 1 : 0] ?? "#ffffff";
  }
  function addBadge() {
    const name = newLabel.trim();
    if (!name || Object.values(badges).some((b) => b.label === name)) {
      setBadgeNote("请输入尚未使用的徽记名称。");
      return;
    }
    const id = "custom-" + (Object.keys(badges).length + 1);
    setBadges((b) => ({ ...b, [id]: { label: name, color: "#594477", background: "#e8e0f3" } }));
    setEditing(id);
    setNewLabel("");
    setBadgeNote("已新增「" + name + "」。");
  }
  function assign() {
    if (assignTo > total || !total) return;
    setOverrides((v) => ({ ...v, [media]: { ...v[media], [assignTo]: editing } }));
    setInitial(assignTo);
    setBadgeNote("第 " + assignTo + " " + unit + " 已应用「" + badge.label + "」。");
  }
  function code() {
    return snippet({ ...config, badges }, icons, media, total, overrides[media], order, current, initial);
  }
  async function copy() {
    if (await copyText(code())) announce("已复制当前选集配置、示例数据源和选择回调。");
    else {
      setOpenCode(true);
      announce("请手动复制下方代码。");
    }
  }
  return (
    <main className="mx-auto grid max-w-6xl gap-4 text-app-text">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold"><WorkbenchText>选集工作台</WorkbenchText></h1>
        <div className="flex flex-wrap items-center gap-2">
          <span>示例规模</span>
          <DropdownSelect
            aria-label="示例规模"
            animation="none"
            value={total}
            options={[...new Set([...allSizes, total])].map((v) => ({
              value: v,
              label: v === 0 ? "暂无选集 · 0 " + unit : v.toLocaleString() + " " + unit,
            }))}
            onChange={(v) => {
              if (v !== undefined) scale(v);
            }}
          />
          <PresetButton code={code} summary={media + " · " + total + " " + unit}
            params={{ config, total, order, selected, initial, badges, editing, overrides, iconDrafts }}>
            <Button type="primary" onClick={copy}>
              <WorkbenchText>复制组件</WorkbenchText>
            </Button>
          </PresetButton>
        </div>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <EpisodeDirectory
          {...settings}
          source={source}
          selectedNumber={current}
          initialNumber={initial}
          order={order}
          onOrderChange={sort}
          onSelect={(_, n) => setSelected(n)}
        />
        <aside className="grid min-w-0 gap-3 rounded-xl border border-app-border bg-app-surface p-4 text-sm">
          <h2 className="font-semibold"><WorkbenchText>可选参数</WorkbenchText></h2>
          <label className="grid gap-1">
            作品名称
            <Input value={config.title} onChange={(e) => patch("title", e.target.value)} />
          </label>
          <Choice
            label="内容类型"
            value={media}
            options={{ video: "视频 · 集数网格", comic: "漫画 · 分话卡片", novel: "小说 · 章节列表" }}
            onChange={(v) => {
              setInitial(0);
              patch("media", v);
            }}
          />
          <Choice
            label="布局策略"
            value={config.layout}
            options={{ auto: "自动判断", short: "固定 · 常规选集", long: "固定 · 长目录" }}
            onChange={(v) => patch("layout", v)}
          />
          <div className="grid grid-cols-2 gap-2">
            <Quantity label="目录总数" min={0} max={50000} value={total} onCommit={scale} />
            <Quantity
              label="长目录起点"
              max={50000}
              value={config.longThreshold}
              onCommit={(v) => patch("longThreshold", v)}
            />
          </div>
          <small>
            共 {total.toLocaleString()} {unit} · {isLong ? "长目录" : "常规选集"}
          </small>
          <Group label="分集标签" open>
            <Toggle label="显示分集标签" value={config.showBandTabs} change={(v) => patch("showBandTabs", v)} />
            <Quantity
              label={config.showBandTabs ? "每组" + unit + "数" : "每个区间条数"}
              max={50000}
              value={config.bandSize}
              onCommit={(v) => patch("bandSize", v)}
            />
            <small className="text-app-secondary">
              {!config.showBandTabs ? "长目录使用区间下拉框，分页和懒加载覆盖整个目录。"
                : total <= config.bandSize ? "只有一组或目录为空时，自动隐藏标签。"
                : "共 " + Math.ceil(total / config.bandSize) + " 组，分页和懒加载仅在当前组内生效。"}
            </small>
          </Group>
          <Group label="分页与懒加载" open>
            <Choice
              label="加载形式"
              value={config.loading}
              options={{ page: "分页", lazy: "懒加载 · 滚到底部追加" }}
              onChange={(v) => patch("loading", v)}
            />
            <Quantity
              label={
                (config.loading === "lazy" && config.batchUnit === "items" ? "每批" : "每页") +
                "条数（" +
                unit +
                "）"
              }
              max={1000}
              value={config.pageSize}
              onCommit={(v) => patch("pageSize", v)}
            />
            {config.loading === "lazy" && (
              <>
                <Choice
                  label="每批按什么计算"
                  value={config.batchUnit}
                  options={{ items: "按条目数", pages: "按整页数" }}
                  onChange={(v) => patch("batchUnit", v)}
                />
                {config.batchUnit === "pages" && (
                  <Quantity
                    label="每批页数"
                    max={1000}
                    value={config.batchPages}
                    onCommit={(v) => patch("batchPages", v)}
                  />
                )}
                <small>
                  每批最多追加{" "}
                  {(
                    config.pageSize * (config.batchUnit === "pages" ? config.batchPages : 1)
                  ).toLocaleString()}{" "}
                  {unit}
                </small>
              </>
            )}
          </Group>
          <Group label={indicatorName + "样式"} open>
            <Choice
              label="等待时显示"
              value={indicator.kind ?? "icon-text"}
              options={{ "icon-text": "图标加文字", icon: "仅图标", text: "仅文字", skeleton: "集数骨架屏" }}
              onChange={(kind) => editIndicator({ kind })}
            />
            {indicator.kind === "skeleton" ? (
              <Quantity
                label="骨架最多显示行数"
                min={1}
                max={12}
                value={indicator.skeletonRows ?? 1}
                onCommit={(skeletonRows) => editIndicator({ skeletonRows })}
              />
            ) : (
              <>
                {indicator.kind !== "text" && (
                  <>
                    <Choice
                      label="图标来源"
                      value={draft.source}
                      options={{
                        preset: "预设加载器",
                        library: "从图标库组件选择",
                        symbol: "自定义字符",
                        image: "上传图片",
                      }}
                      onChange={(source) => {
                        editIcon({ source });
                        setPickerFor(source === "library" ? indicatorKey : null);
                      }}
                    />
                    {draft.source === "preset" && (
                      <label className="grid gap-1">
                        预设加载图标
                        <DropdownSelect
                          aria-label="加载图标"
                          width="100%"
                          animation="none"
                          value={indicator.shape ?? "thin-ring"}
                          options={loadingShapes.map((s) => ({ value: s.value, label: s.label }))}
                          onChange={(shape) => {
                            if (shape) editIndicator({ shape });
                          }}
                        />
                      </label>
                    )}
                    {draft.source === "library" && (
                      <>
                        <Button
                          aria-expanded={pickerFor === indicatorKey}
                          onClick={() => setPickerFor(pickerFor === indicatorKey ? null : indicatorKey)}
                        >
                          选择图标 · {libraryIcon?.label ?? "图标库"}
                        </Button>
                        {pickerFor === indicatorKey && (
                          <IconPicker
                            key={indicatorKey}
                            searchLabel="搜索选集加载图标"
                            choice={draft.library}
                            onChange={(library) => {
                              editIcon({ library });
                              setPickerFor(null);
                            }}
                          />
                        )}
                      </>
                    )}
                    {draft.source === "symbol" && (
                      <label className="grid gap-1">
                        图标字符
                        <Input
                          value={draft.symbol}
                          maxLength={16}
                          placeholder="✦"
                          onChange={(e) => editIcon({ symbol: e.target.value })}
                        />
                      </label>
                    )}
                    {draft.source === "image" && (
                      <label className="grid min-w-0 gap-1">
                        加载图标图片
                        <input
                          type="file"
                          accept={imageTypes.join(",")}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) void uploadIcon(file);
                          }}
                        />
                        <small role="status">
                          {draft.notice || draft.filename || "PNG、JPG、GIF、WebP 或 SVG"}
                        </small>
                      </label>
                    )}
                    <Quantity
                      label="图标大小（px）"
                      min={12}
                      max={96}
                      value={indicator.iconSize ?? 28}
                      onCommit={(iconSize) => editIndicator({ iconSize })}
                    />
                    {draft.source !== "image" &&
                      (draft.source !== "library" || libraryIcon?.style === "business") && (
                        <Color
                          label="图标颜色"
                          value={colorValue(indicator.iconColor ?? defaultIconColor)}
                          change={(iconColor) => editIndicator({ iconColor })}
                        />
                      )}
                  </>
                )}
                {indicator.kind !== "icon" && (
                  <label className="grid gap-1">
                    提示文字
                    <Input
                      maxLength={80}
                      value={indicator.text ?? ""}
                      placeholder={config.loading === "lazy" ? "正在加载下一批…" : "正在加载本页…"}
                      onChange={(e) => editIndicator({ text: e.target.value })}
                    />
                  </label>
                )}
              </>
            )}
            <Button aria-expanded={previewIndicator} onClick={() => setPreviewIndicator((open) => !open)}>
              {previewIndicator ? "收起样式预览" : "预览加载样式"}
            </Button>
            {previewIndicator && <LoadingPreview config={config} indicator={indicator} />}
            <small className="text-app-secondary">
              工作台为新请求模拟 650 毫秒等待，可
              {config.loading === "lazy" ? "滚到底部或点击「加载下一批」" : "翻到尚未加载的页"}查看效果。
            </small>
          </Group>
          <Group label="条目配色" open>
            <Color
              label="未选中背景色"
              value={
                config.background ?? (media === "novel" ? palette.surface : dark ? "#22343f" : "#eff6f7")
              }
              change={(v) => patch("background", v)}
            />
            <Color
              label="未选中文字色"
              value={config.color ?? (dark ? "#ecf5f5" : "#18313d")}
              change={(v) => patch("color", v)}
            />
            <Color
              label="选中背景色"
              value={config.selectedBackground}
              change={(v) => patch("selectedBackground", v)}
            />
            <Color
              label="选中文字色"
              value={config.selectedColor}
              change={(v) => patch("selectedColor", v)}
            />
            <Button onClick={() => setConfig((s) => ({ ...s, background: undefined, color: undefined }))}>
              恢复未选中默认色
            </Button>
          </Group>
          <Group label="条目徽记" open>
            <Toggle label="显示徽记" value={config.showBadges} change={(v) => patch("showBadges", v)} />
            <Choice
              label="选择要编辑的徽记"
              value={editing}
              options={Object.fromEntries(Object.entries(badges).map(([k, v]) => [k, v.label]))}
              onChange={setEditing}
            />
            <label className="grid gap-1">
              徽记文字
              <Input
                key={editing}
                defaultValue={badge.label}
                maxLength={8}
                onPressEnter={(e) => e.currentTarget.blur()}
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (
                    !name ||
                    Object.entries(badges).some(([key, b]) => key !== editing && b.label === name)
                  ) {
                    e.target.value = badge.label;
                    setBadgeNote("请输入尚未使用的徽记名称。");
                    return;
                  }
                  e.target.value = name;
                  if (name !== badge.label) {
                    editBadge("label", name);
                    setBadgeNote("");
                  }
                }}
              />
            </label>
            <Color
              label="徽记底色"
              value={colorValue(badge.background)}
              change={(v) => editBadge("background", v)}
            />
            <Color label="徽记字色" value={colorValue(badge.color)} change={(v) => editBadge("color", v)} />
            <Choice
              label="徽记形状"
              value={config.badgeShape}
              options={{ corner: "贴角", pill: "胶囊" }}
              onChange={(v) => patch("badgeShape", v)}
            />
            <label className="grid gap-1">
              新徽记名称
              <Input
                value={newLabel}
                maxLength={8}
                placeholder="例如：番外"
                onChange={(e) => setNewLabel(e.target.value)}
                onPressEnter={addBadge}
              />
            </label>
            <Button onClick={addBadge}>新增徽记</Button>
            <Quantity
              label={"应用到第几" + unit}
              max={Math.max(1, total)}
              value={assignTo}
              onCommit={setAssignTo}
            />
            <Button disabled={!total || !badge.label.trim()} onClick={assign}>
              应用徽记
            </Button>
            {badgeNote && <small role="status">{badgeNote}</small>}
          </Group>
          <Group label="排序与定位">
            <Choice label="排列顺序" value={order} options={{ asc: "正序", desc: "倒序" }} onChange={sort} />
            <Toggle label="显示排序按钮" value={config.showSort} change={(v) => patch("showSort", v)} />
            <Toggle label="长目录允许跳号" value={config.showJump} change={(v) => patch("showJump", v)} />
            <Toggle
              label="显示「定位当前」按钮"
              value={config.showLocate}
              change={(v) => patch("showLocate", v)}
            />
          </Group>
          <Group label="网格与尺寸">
            <div className="grid grid-cols-2 gap-2">
              <Quantity
                label="单项宽度（px）"
                placeholder="自动均分"
                min={32}
                max={2000}
                value={config.itemWidth}
                onCommit={(v) => patch("itemWidth", v)}
                onClear={() => patch("itemWidth", undefined)}
              />
              <Quantity
                label="单项高度（px）"
                placeholder={media === "novel" ? "默认 43" : "默认 56"}
                min={32}
                max={2000}
                value={config.itemHeight}
                onCommit={(v) => patch("itemHeight", v)}
                onClear={() => patch("itemHeight", undefined)}
              />
            </div>
            <Quantity
              label="视频网格最多列数"
              max={12}
              value={config.columns}
              onCommit={(v) => patch("columns", v)}
            />
            <Quantity
              label="可滚动区域最大高度（px）"
              min={62}
              max={2000}
              value={config.maxHeight}
              onCommit={(v) => patch("maxHeight", v)}
            />
            <label className="grid gap-1">
              空目录提示
              <Input value={config.emptyText} onChange={(e) => patch("emptyText", e.target.value)} />
            </label>
          </Group>
        </aside>
      </div>
      {announcement && (
        <p className="text-sm text-app-secondary" role="status">
          {announcement}
        </p>
      )}
      <details
        className="rounded-lg border border-app-border bg-app-surface p-3"
        open={openCode}
        onToggle={(e) => setOpenCode(e.currentTarget.open)}
      >
        <summary className="cursor-pointer">查看当前组件代码</summary>
        {openCode && (
          <textarea
            readOnly
            aria-label="选集组件代码"
            className="mt-2 h-64 w-full bg-app-page p-2 font-mono text-xs"
            value={code()}
          />
        )}
      </details>
    </main>
  );
}
