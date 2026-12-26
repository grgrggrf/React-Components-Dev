import { useWorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef, useState } from "react";
import { Button, Input, InputNumber, Segmented, Switch, theme } from "antd";
import { DropdownSelect, ResponsiveTabs } from "../../uiComponents";
import type { ResponsiveTabsProps, TabsVariant } from "../../uiComponents";
import { mockTabs } from "../../mocks/tabs";
import { buildTabsCode } from "./tabsCode";

const variants: { value: TabsVariant; label: string }[] = [
  { value: "line", label: "下划线" },
  { value: "card", label: "卡片式" },
  { value: "pill", label: "胶囊式" },
  { value: "sidebar", label: "侧边式" },
];
const widths = { 电脑: "100%", 平板: 820, 手机: 375 };
const panelClass = "rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-6";

/** 参数面板、四种样式示例和复制区，共用同一份实时配置。 */
export default function TabsShowcase() {
  const t = useWorkbenchText();
  const { token } = theme.useToken();
  const [variant, setVariant] = usePresetState<TabsVariant>("variant", "line");
  const [customTitle, setTitle] = usePresetState<string | undefined>("title", undefined);
  const title = customTitle ?? t("项目标签");
  const [titleAlign, setTitleAlign] =
    usePresetState<ResponsiveTabsProps["titleAlign"]>("titleAlign", "start");
  const [tabAlign, setTabAlign] =
    usePresetState<ResponsiveTabsProps["tabAlign"]>("tabAlign", "start");
  const [size, setSize] = usePresetState<ResponsiveTabsProps["size"]>("size", "middle");
  const [customActiveColor, setActiveColor] = usePresetState<string | undefined>("customActiveColor", undefined);
  const [customLabelColor, setLabelColor] = usePresetState<string | undefined>("customLabelColor", undefined);
  const activeColor = customActiveColor ?? token.colorPrimary;
  const labelColor = customLabelColor ?? token.colorText;
  const [gap, setGap] = usePresetState("gap", 16);
  const [device, setDevice] = useState<keyof typeof widths>("电脑");
  const [sampleTabs, setSampleTabs] = usePresetState("sampleTabs", mockTabs);
  const [blankTabs, setBlankTabs] = usePresetState<typeof mockTabs>("blankTabs", []);
  const [empty, setEmpty] = usePresetState("empty", false);
  const examples = mockTabs.map(tab => ({
    ...tab, label: t(tab.label), title: t(tab.title), content: t(tab.content),
  }));
  // 仅跟随语言切换未编辑的示例。收藏恢复和用户输入的内容保持原样。
  const tabs = empty ? blankTabs : sampleTabs.map(tab => {
    const index = mockTabs.indexOf(tab);
    return index < 0 ? tab : examples[index];
  });
  const setTabs = empty ? setBlankTabs : setSampleTabs;
  const [activeKey, setActiveKey] = usePresetState("activeKey", "overview");
  const [editingKey, setEditingKey] = usePresetState("editingKey", "overview");
  const [closable, setClosable] = usePresetState("closable", true);
  const [addable, setAddable] = usePresetState("addable", true);
  const [copyFeedback, setCopyFeedback] = useState({ code: "", message: "" });
  const codeRef = useRef<HTMLElement>(null);
  const [lastAddedId, setLastAddedId] = usePresetState("lastAddedId", 0);
  const current = tabs.find((tab) => tab.key === editingKey);
  const settings = {
    variant,
    title,
    titleAlign,
    tabAlign,
    size,
    activeColor,
    labelColor,
    tabBarGutter: gap,
    closable,
  };
  const code = buildTabsCode(tabs, activeKey, settings, addable, lastAddedId);
  const items = tabs.map((tab) => ({
    key: tab.key,
    label: tab.label,
    disabled: tab.disabled,
    children: (
      <section className="min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-page p-4">
        <h3 className="text-lg font-semibold">{tab.title}</h3>
        <p className="my-3 text-sm leading-6 text-app-secondary">{tab.content}</p>
        <Input
          aria-label={tab.label + "备注"}
          placeholder={t("输入备注，切换后仍保留")}
        />
      </section>
    ),
  }));

  function updateTab(patch: Partial<(typeof mockTabs)[number]>) {
    setTabs((previous) =>
      previous.map((tab) =>
        tab.key === editingKey ? { ...tab, ...current, ...patch } : tab,
      ),
    );
    if (patch.disabled && editingKey === activeKey) {
      setActiveKey(
        tabs.find((tab) => tab.key !== editingKey && !tab.disabled)?.key ?? "",
      );
    }
  }
  function addTab() {
    const id = lastAddedId + 1;
    const key = "extra-" + id;
    setLastAddedId(id);
    setTabs((previous) => [
      ...previous,
      {
        key,
        label: t("新标签") + " " + id,
        title: t("新内容"),
        content: t("在这里放入业务组件。"),
        disabled: false,
      },
    ]);
    setActiveKey(key);
    setEditingKey(key);
  }
  function closeTab(key: string) {
    const remaining = tabs.filter((tab) => tab.key !== key);
    setTabs(previous => previous.filter(tab => tab.key !== key));
    if (activeKey === key)
      setActiveKey(remaining.find((tab) => !tab.disabled)?.key ?? "");
    if (editingKey === key) setEditingKey(remaining[0]?.key ?? "");
  }
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFeedback({ code, message: "已复制当前配置" });
    } catch {
      const range = document.createRange();
      if (codeRef.current) {
        range.selectNodeContents(codeRef.current);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
      setCopyFeedback({
        code,
        message: "剪贴板不可用，已选中代码，请手动复制。",
      });
    }
  }
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-3 text-app-text sm:p-6">
      <h1 className="text-2xl font-semibold sm:text-3xl">{t("多标签栏")}</h1>
      <section
        aria-label="样式示例"
        className="grid min-w-0 gap-4 md:grid-cols-2"
      >
        {variants.map((option) => (
          <section key={option.value} className={panelClass + " min-w-0"}>
            <ResponsiveTabs
              title={t(option.label)}
              titleAlign={titleAlign}
              titleExtra={
                <Button
                  size="small"
                  onClick={() => {
                    setVariant(option.value);
                    if (option.value === "sidebar") setDevice("手机");
                  }}
                >
                  {t("使用此样式")}
                </Button>
              }
              variant={option.value}
              tabAlign={tabAlign}
              size="small"
              items={examples.map((tab) => ({
                key: tab.key,
                label: tab.label,
                children: (
                  <div className="rounded-lg bg-app-page p-3 text-sm">
                    <strong>{tab.title}</strong>
                    <p className="mt-2 text-app-secondary">{tab.content}</p>
                  </div>
                ),
              }))}
            />
            {option.value === "sidebar" && (
              <p className="mt-3 text-xs text-app-secondary">
                {t("容器小于 600px 时显示侧栏，其余宽度显示顶部标签。")}
              </p>
            )}
          </section>
        ))}
      </section>
      <section className={panelClass} aria-label={t("实时预览")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{t("实时预览")}</h2>
          <label className="flex items-center gap-2">{t("模拟暂无标签")}
            <Switch aria-label={t("模拟暂无标签")} checked={empty} onChange={checked => {
              setEmpty(checked);
              const key = checked ? "" : sampleTabs.find(tab => !tab.disabled)?.key ?? "";
              if (checked) setBlankTabs([]);
              setActiveKey(key);
              setEditingKey(key);
            }} />
          </label>
          <Segmented
            value={device}
            options={Object.keys(widths).map(value => ({ value, label: t(value) }))}
            onChange={(value) => setDevice(value as keyof typeof widths)}
          />
        </div>
        <div className="rounded-[var(--app-radius)] bg-app-elevated p-2 sm:p-4">
          <div
            className="mx-auto max-w-full rounded-lg bg-app-surface p-3"
            style={{ width: widths[device] }}
          >
            <ResponsiveTabs
              {...settings}
              activeKey={activeKey}
              onChange={setActiveKey}
              items={items}
              onClose={closeTab}
              onAdd={variant === "card" && addable ? addTab : undefined}
            />
          </div>
        </div>
      </section>
      <section className={panelClass} aria-label={t("参数设置")}>
        <h2 className="mb-4 text-lg font-semibold">{t("参数设置")}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&_label]:grid [&_label]:content-start [&_label]:gap-2 [&_label]:text-sm">
          <label>
            {t("主标题文字")}
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            {t("主标题位置")}
            <Segmented
              value={titleAlign}
              options={[
                { value: "start", label: t("靠左") },
                { value: "center", label: t("居中") },
                { value: "end", label: t("靠右") },
              ]}
              onChange={setTitleAlign}
            />
          </label>
          <label>
            {t("标签标题位置")}
            <Segmented
              value={tabAlign}
              options={[
                {
                  value: "start",
                  label: t(variant === "sidebar" ? "靠左 / 上" : "靠左"),
                },
                { value: "center", label: t("居中") },
                {
                  value: "end",
                  label: t(variant === "sidebar" ? "靠右 / 下" : "靠右"),
                },
              ]}
              onChange={setTabAlign}
            />
          </label>
          <label>
            {t("样式")}
            <DropdownSelect<TabsVariant>
              appearance="theme"
              className="contents"
              value={variant}
              options={variants.map(option => ({ ...option, label: t(option.label) }))}
              onChange={next => { if (next !== undefined) setVariant(next); }}
            />
          </label>
          <label>
            {t("尺寸")}
            <Segmented
              value={size}
              options={[
                { value: "small", label: t("小") },
                { value: "middle", label: t("中") },
                { value: "large", label: t("大") },
              ]}
              onChange={setSize}
            />
          </label>
          <label>
            {t("标签间距（px）")}
            <InputNumber
              min={0}
              max={48}
              value={gap}
              onChange={(value) => value !== null && setGap(value)}
            />
          </label>
          <label>
            {t("主题颜色")}
            <input
              aria-label={t("主题颜色")}
              type="color"
              value={activeColor}
              onChange={(event) => setActiveColor(event.target.value)}
              className="h-9 w-full cursor-pointer"
            />
          </label>
          <label>
            {t("普通文字颜色")}
            <input
              aria-label={t("普通文字颜色")}
              type="color"
              value={labelColor}
              onChange={(event) => setLabelColor(event.target.value)}
              className="h-9 w-full cursor-pointer"
            />
          </label>
          <label>
            {t("编辑标签")}
            <DropdownSelect
              appearance="theme"
              className="contents"
              aria-label={t("编辑标签")}
              value={current?.key}
              placeholder=""
              options={tabs.map((tab) => ({
                value: tab.key,
                label: tab.label || "未命名标签",
              }))}
              onChange={key => { if (key !== undefined) setEditingKey(key); }}
            />
          </label>
          <label>
            {t("标签文字")}
            <Input
              aria-label={t("标签文字")}
              disabled={!current}
              value={current?.label ?? ""}
              onChange={(event) => updateTab({ label: event.target.value })}
            />
          </label>
          <label>
            {t("内容标题")}
            <Input
              disabled={!current}
              value={current?.title ?? ""}
              onChange={(event) => updateTab({ title: event.target.value })}
            />
          </label>
          <label>
            {t("内容文字")}
            <Input
              disabled={!current}
              value={current?.content ?? ""}
              onChange={(event) => updateTab({ content: event.target.value })}
            />
          </label>
          <label>
            {t("禁用当前标签")}
            <Switch
              aria-label={t("禁用当前标签")}
              className="w-fit"
              disabled={!current}
              checked={current?.disabled ?? false}
              onChange={(disabled) => updateTab({ disabled })}
            />
          </label>
          {variant === "card" && (
            <>
              <label>
                {t("可关闭")}
                <Switch
                  aria-label={t("可关闭")}
                  className="w-fit"
                  checked={closable}
                  onChange={setClosable}
                />
              </label>
              <label>
                {t("允许新增")}
                <Switch
                  aria-label={t("允许新增")}
                  className="w-fit"
                  checked={addable}
                  onChange={setAddable}
                />
              </label>
            </>
          )}
        </div>
        <Button
          className="mt-5"
          onClick={() => {
            setEmpty(false);
            setSampleTabs(mockTabs);
            setActiveKey("overview");
            setEditingKey("overview");
          }}
        >
          {t("恢复示例标签")}
        </Button>
      </section>
      <section className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{t("直接用在你的项目里")}</h2>
          <PresetButton code={code} summary={title}
            params={{
              variant, title, titleAlign, tabAlign, size, customActiveColor, customLabelColor, gap,
              sampleTabs: empty ? sampleTabs : tabs, blankTabs, empty, activeKey, editingKey, closable, addable, lastAddedId,
            }}>
            <Button type="primary" onClick={copyCode}>
              {t("复制代码")}
            </Button>
          </PresetButton>
        </div>
        <p role="status" className="mt-2 text-sm">
          {copyFeedback.code === code && t(copyFeedback.message)}
        </p>
        <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-app-page p-4 text-xs leading-6">
          <code ref={codeRef}>{code}</code>
        </pre>
      </section>
    </div>
  );
}
