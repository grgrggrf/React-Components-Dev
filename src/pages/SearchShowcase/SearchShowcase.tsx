import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRequest } from "../../shared/network/context";
import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, Input, Segmented, Switch, theme } from "antd";
import { DropdownSelect, ResponsiveTabs, SearchInput } from "../../uiComponents";
import type { SearchInputProps, SearchVariant } from "../../uiComponents";
import { getSearchSuggestions, mockSearch } from "../../mocks/search";
import { buildSearchCode } from "./searchCode";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";

const variants: { value: SearchVariant; label: string }[] = [
  { value: "basic", label: "基础型" }, { value: "pill", label: "胶囊型" },
  { value: "button", label: "按钮型" }, { value: "suggest", label: "联想型" },
];
const devices = { 电脑: "100%", 平板: 820, 手机: 375 };
const panel = "min-w-0 rounded-[var(--app-radius)] border border-app-border bg-app-surface p-4 sm:p-6";

/** 搜索参数、Mock 请求和结果列表属于页面，组件只接收配置与事件。 */
export default function SearchShowcase() {
  const { token } = theme.useToken();
  const [variant, setVariant] = usePresetState<SearchVariant>("variant", "suggest");
  const [value, setValue] = usePresetState("value", "");
  const [placeholder, setPlaceholder] = usePresetState("placeholder", "输入 xg、xigua 或 watermelon");
  const [size, setSize] = usePresetState<SearchInputProps["size"]>("size", "middle");
  const [customColor, setColor] = usePresetState<string | undefined>("customColor", undefined);
  const color = customColor ?? token.colorPrimary;
  const [allowClear, setAllowClear] = usePresetState("allowClear", true);
  const [showIcon, setShowIcon] = usePresetState("showIcon", true);
  const [showButton, setShowButton] = usePresetState("showButton", false);
  const [iconPosition, setIconPosition] = usePresetState<"left" | "right">("iconPosition", "left");
  const [buttonPosition, setButtonPosition] = usePresetState<"left" | "right">("buttonPosition", "right");
  const [buttonText, setButtonText] = usePresetState("buttonText", "搜索");
  const [disabled, setDisabled] = usePresetState("disabled", false);
  const [enableShortcut, setEnableShortcut] = usePresetState("enableShortcut", false);
  const [shortcutBackgroundColor, setShortcutBackgroundColor] = usePresetState<string | undefined>("shortcutBackgroundColor", undefined);
  const [shortcutTextColor, setShortcutTextColor] = usePresetState<string | undefined>("shortcutTextColor", undefined);
  const [device, setDevice] = useState<keyof typeof devices>("电脑");
  const [examples, setExamples] = useState<Partial<Record<SearchVariant, string>>>({});
  const [suggestionValue, setSuggestionValue] = useState("");
  const [feedback, setFeedback] = useState({ code: "", text: "" });
  const codeRef = useRef<HTMLElement>(null);
  const [empty, setEmpty] = usePresetState("empty", false);
  const run = useRequest();
  const request = useMutation({ networkMode:"always", mutationFn: (keyword:string) => run("搜索", () => mockSearch(keyword, empty), {read:true}) });
  const suggestions = empty ? [] : getSearchSuggestions(value);
  const settings = { variant, placeholder, size, color, allowClear, showIcon, iconPosition, showButton, buttonPosition, buttonText, disabled, enableShortcut,
    ...(enableShortcut && {
      shortcutBackgroundColor: shortcutBackgroundColor ?? token.colorFillSecondary,
      shortcutTextColor: shortcutTextColor ?? token.colorTextSecondary,
    }) };
  const code = buildSearchCode(settings, value, empty);
  /** 每次输入新关键词，自动释放上一轮搜索状态，再由当前文字生成联想列表。 */
  function resetSearchState(nextValue: string) {
    request.reset();
    setValue(nextValue);
  }
  function choose(next: SearchVariant) {
    resetSearchState("");
    setVariant(next);
    setShowButton(next === "button");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ code, text: "已复制当前配置" });
    } catch {
      if (codeRef.current) {
        const range = document.createRange();
        range.selectNodeContents(codeRef.current);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
      setFeedback({ code, text: "请手动复制已选中的代码。" });
    }
  }
  return <div className="mx-auto max-w-7xl space-y-6 p-3 text-app-text sm:p-6">
    <h1 className="text-2xl font-semibold sm:text-3xl"><WorkbenchText>搜索框</WorkbenchText></h1>
    <div className="grid gap-4 md:grid-cols-2">
      {variants.map(option => <section key={option.value} className={panel}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{option.label}</h2><Button size="small" onClick={() => choose(option.value)}><WorkbenchText>使用此样式</WorkbenchText></Button>
        </div>
        <SearchInput variant={option.value}
          {...(option.value === "suggest" ? {
            value: suggestionValue,
            placeholder: "输入 xg、xigua 或 watermelon",
            suggestions: getSearchSuggestions(suggestionValue),
            filterSuggestions: false,
          } : {})}
          onChange={next => {
            if (option.value === "suggest") setSuggestionValue(next);
            setExamples(previous => ({ ...previous, [option.value]: undefined }));
          }}
          onSearch={keyword => setExamples(previous => ({ ...previous, [option.value]: keyword }))} />
        {examples[option.value] !== undefined && <p role="status" className="mt-3 text-sm text-app-secondary">已提交：{examples[option.value] || "全部内容"}</p>}
      </section>)}
    </div>
    <section className={panel}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold"><WorkbenchText>实时预览</WorkbenchText></h2>
        <label className="flex items-center gap-2">模拟空数据源
          <Switch aria-label="模拟空数据源" checked={empty} onChange={checked => {
            request.reset();
            setEmpty(checked);
          }} />
        </label>
        <Segmented value={device} options={Object.keys(devices)} onChange={next => setDevice(next as keyof typeof devices)} />
      </div>
      <div className="rounded-[var(--app-radius)] bg-app-elevated p-2 sm:p-4">
        <div className="mx-auto max-w-full space-y-4 rounded-lg bg-app-surface p-3" style={{ width: devices[device] }}>
          <SearchInput {...settings} value={value} onChange={resetSearchState} onSearch={keyword => request.mutate(keyword)} loading={request.isPending} suggestions={suggestions} filterSuggestions={false} />
          {request.isPending ? <p role="status" className="text-sm text-app-secondary">正在搜索…</p>
            : request.isError ? <p role="alert">{request.error.message} <button type="button" onClick={() => request.mutate(value)}>重新搜索</button></p>
            : request.data ? <div aria-live="polite">
              <p className="mb-3 text-sm text-app-secondary">“{request.data.keyword || "全部内容"}” · {request.data.items.length} 条结果</p>
              {request.data.items.map(item => <article key={item.id} className="border-t border-app-divider py-3">
                <h3 className="font-medium">{item.title} <span className="text-xs font-normal text-app-secondary">{item.category}</span></h3>
                <p className="mt-1 text-sm text-app-secondary">{item.description}</p>
              </article>)}
              {request.data.items.length === 0 && <p className="text-sm">{empty ? "暂无可搜索的内容。" : "没有找到结果，请换个关键词。"}</p>}
            </div> : <p role="status" className="text-sm text-app-secondary">{empty ? "暂无可搜索的内容。" : "输入 xg、xigua 或 watermelon 可查看西瓜相关建议，选择建议或按回车搜索。"}</p>}
        </div>
      </div>
    </section>
    <section className={panel}>
      <h2 className="mb-4 text-lg font-semibold"><WorkbenchText>参数设置</WorkbenchText></h2>
      <ResponsiveTabs items={[
        { key: "appearance", label: "外观与文字", children: <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_label]:grid [&_label]:gap-2 [&_label]:text-sm">
          <label>样式<DropdownSelect appearance="theme" className="contents" value={variant} options={variants}
            onChange={next => { if (next !== undefined) choose(next); }} /></label>
          <label>提示文字<Input value={placeholder} onChange={event => setPlaceholder(event.target.value)} /></label>
          <label>按钮文字<Input value={buttonText} onChange={event => setButtonText(event.target.value)} /></label>
          <label>尺寸<Segmented value={size} options={[{ value: "small", label: "小" }, { value: "middle", label: "中" }, { value: "large", label: "大" }]} onChange={setSize} /></label>
          <label>主题颜色<input type="color" className="h-9 w-full" value={color} onChange={event => setColor(event.target.value)} /></label>
        </div> },
        { key: "positions", label: "位置与显示", children: <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_label]:grid [&_label]:gap-2 [&_label]:text-sm">
          <label>搜索图标位置<Segmented value={iconPosition} options={[{ value: "left", label: "左侧" }, { value: "right", label: "右侧" }]} onChange={setIconPosition} /></label>
          <label>搜索按钮位置<Segmented value={buttonPosition} options={[{ value: "left", label: "左侧" }, { value: "right", label: "右侧" }]} onChange={setButtonPosition} /></label>
          <label>显示搜索图标<Switch className="w-fit" checked={showIcon} onChange={setShowIcon} /></label>
          <label>显示搜索按钮<Switch className="w-fit" checked={showButton} onChange={setShowButton} /></label>
          <label>允许清空<Switch className="w-fit" checked={allowClear} onChange={setAllowClear} /></label>
          <label>快捷键弹出搜索框（Ctrl+K / ⌘K）<Switch className="w-fit" checked={enableShortcut} onChange={setEnableShortcut} /></label>
          {enableShortcut && <>
            <div><label htmlFor="search-shortcut-bg">键帽背景色</label>
              <IconColorPicker id="search-shortcut-bg" value={shortcutBackgroundColor ?? token.colorFillSecondary} onCommit={setShortcutBackgroundColor} />
            </div>
            <div><label htmlFor="search-shortcut-text">键帽文字色</label>
              <IconColorPicker id="search-shortcut-text" value={shortcutTextColor ?? token.colorTextSecondary} onCommit={setShortcutTextColor} />
            </div>
          </>}
          <label>禁用<Switch className="w-fit" checked={disabled} onChange={setDisabled} /></label>
        </div> },
      ]} />
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold"><WorkbenchText>直接用在你的项目里</WorkbenchText></h2>
        <PresetButton code={code} summary={placeholder}
          params={{
            variant, value, placeholder, size, customColor, allowClear, showIcon, showButton,
            iconPosition, buttonPosition, buttonText, disabled, enableShortcut, shortcutBackgroundColor,
            shortcutTextColor, empty,
          }}>
          <Button type="primary" onClick={copy}><WorkbenchText>复制代码</WorkbenchText></Button>
        </PresetButton></div>
      <p role="status" className="mt-2 text-sm">{feedback.code === code && feedback.text}</p>
      <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-app-page p-4 text-xs leading-6"><code ref={codeRef}>{code}</code></pre>
    </section>
  </div>;
}
