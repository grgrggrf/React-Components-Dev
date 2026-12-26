import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";
import { useRef, useState } from "react";
import { Button, Modal, Segmented, Slider, message } from "antd";
import { useNavigate } from "react-router";
import { BrowsingHistory, createLocalHistoryStore, type BrowsingHistoryOptions, type HistoryEntry } from "../../uiComponents/BrowsingHistory";
import { workbenchHistory } from "../../routes/workbenchHistory";
import { copyText } from "../../utils/copyText/copyText";
import { sampleHistory } from "./samples";
import styles from "./studio.module.css";

// 独立空间不接入路由记录器，切换预览不会清空个人浏览历史。
const emptyHistory = createLocalHistoryStore("component-workbench-empty");
type Settings = Required<BrowsingHistoryOptions>;
const defaults: Settings = { theme: "teal", appearance: "auto", layout: "masonry", columns: 2, gap: 14, loading: "page", pageSize: 6, defaultPeriod: "30", defaultVideoDuration: "all" };
const themes = { teal: "青绿", blue: "海蓝", violet: "暮紫", slate: "石墨" };
const appearances = { auto: "自动 · 按页面类型", default: "默认 · 图标与文字" };
const layouts = { list: "纵向时间列表", grid: "等宽网格", masonry: "瀑布流" };
const loads = { page: "分页", lazy: "触底懒加载" };
const periods = { "7": "最近 7 天", "30": "最近 30 天", "90": "最近 90 天", half: "最近半年" };

function makeSnippet(settings: Settings, recording: boolean, empty: boolean) {
  const scope = empty ? "my-site:empty-example" : "my-site:guest";
  return [
    'import { Outlet, useLocation, useNavigate } from "react-router";',
    'import { BrowsingHistory, createLocalHistoryStore, useRecordPageVisit, type HistoryVisit } from "./uiComponents/BrowsingHistory";',
    '',
    '// 同一用户的路由布局和历史页共用一个实例。登录后可用用户 ID 作为存储空间。',
    `const store = createLocalHistoryStore(${JSON.stringify(scope)}, { defaultRecording: ${recording} });`,
    '',
    '// 作为父路由的 element，可记录直达、站内跳转以及前进和后退。',
    'export function SiteLayout({ visit }: { visit?: HistoryVisit } = {}) {',
    '  const location = useLocation();',
    '  const title = typeof document === "undefined" ? location.pathname : document.title;',
    '  const page = visit ?? { title: title || location.pathname, href: location.pathname };',
    '  useRecordPageVisit(location.pathname === "/history" ? null : page, location.key, store);',
    '  return <Outlet />;',
    '}',
    '',
    '// 将这个组件挂在 /history。视频记录可传 type: "video"、cover、progress 和总片长 durationSeconds（秒）。',
    'export default function HistoryPage() {',
    '  const navigate = useNavigate();',
    '  return <BrowsingHistory',
    ...Object.entries(settings).map(([key, value]) => typeof value === "number" ? `    ${key}={${value}}` : `    ${key}=${JSON.stringify(value)}`),
    '    store={store}',
    '    onOpen={entry => navigate(entry.href)}',
    '  />;',
    '}',
  ].join("\n");
}

export default function BrowsingHistoryShowcase() {
  const [settings, setSettings] = usePresetState("settings", defaults);
  const [source, setSource] = usePresetState<"live" | "sample" | "empty">("source", "live");
  const [recording, setRecording] = usePresetState("recording", true);
  const [detail, setDetail] = useState<HistoryEntry | null>(null);
  const [messageApi, context] = message.useMessage();
  const navigate = useNavigate();
  const code = useRef<HTMLDetailsElement>(null);
  const snippet = makeSnippet(settings, recording, source === "empty");
  const sample = source === "sample";

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(previous => ({ ...previous, [key]: value }));
  }
  function select<K extends "theme" | "appearance" | "layout" | "loading" | "defaultPeriod">(key: K, label: string, options: Record<Settings[K], string>) {
    return <label>{label}<select value={settings[key]} onChange={event => update(key, event.target.value as Settings[K])}>
      {Object.keys(options).map(value => <option key={value} value={value}>{options[value as Settings[K]]}</option>)}
    </select></label>;
  }
  function slider(key: "columns" | "gap" | "pageSize", label: string, min: number, max: number, unit: string) {
    return <label><span className={styles.caption}>{label}<output>{settings[key]} {unit}</output></span>
      <Slider ariaLabelForHandle={label} value={settings[key]} min={min} max={max} onChange={value => update(key, value)} /></label>;
  }
  function open(entry: HistoryEntry) {
    if (!sample) { void navigate(entry.href); return; }
    setDetail(entry);
    void sampleHistory.record(entry).catch(() => messageApi.error("示例访问未能保存"));
  }
  async function copy() {
    if (await copyText(snippet)) messageApi.success("已复制浏览历史组件和路由记录用法");
    else { if (code.current) code.current.open = true; messageApi.info("请手动复制下方代码"); }
  }

  return <main className={styles.studio}>{context}
    <header className={styles.top}><h1><WorkbenchText>浏览历史</WorkbenchText></h1>
      <Segmented<"live" | "sample" | "empty"> aria-label="历史数据来源" value={source} onChange={setSource}
        options={[{ value: "live", label: "我的记录" }, { value: "sample", label: "示例记录" }, { value: "empty", label: "暂无记录" }]} /></header>
    <div className={styles.workspace}>
      <BrowsingHistory key={source + settings.defaultPeriod} {...settings} store={source === "empty" ? emptyHistory : sample ? sampleHistory : workbenchHistory} onOpen={open}
        onRecordingChange={setRecording} onVideoDurationChange={range => update("defaultVideoDuration", range)} />
      <aside className={styles.settings}><h2><WorkbenchText>组件参数</WorkbenchText></h2>
        {select("theme", "主题风格", themes)}{select("appearance", "记录外观", appearances)}{select("layout", "记录布局", layouts)}
        {settings.layout !== "list" && slider("columns", "设定列数", 1, 6, "列")}
        {slider("gap", "卡片间距", 8, 28, "px")}
        {select("loading", "加载方式", loads)}{slider("pageSize", settings.loading === "lazy" ? "每批条数" : "每页条数", 1, 24, "条")}
        {select("defaultPeriod", "默认访问日期", periods)}
      </aside>
    </div>
    <section className={styles.copy}><div><h2>当前配置的 React 用法</h2>
      <PresetButton code={snippet}
        params={{ settings, source, recording }}>
        <Button type="primary" onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
      </PresetButton></div>
      <details ref={code}><summary>查看组件代码</summary><pre><code>{snippet}</code></pre></details></section>
    <Modal open={Boolean(detail)} title={detail?.title} onCancel={() => setDetail(null)} footer={<Button onClick={() => setDetail(null)}>返回示例记录</Button>}>
      {detail?.cover && <img className={styles.detailImage} src={detail.cover} alt="" />}
      <p>{detail?.description || detail?.source}</p>
      {detail?.type === "video" && detail.progress !== undefined && <p>观看进度 {detail.progress}%</p>}
      {detail && <Button type="link" onClick={() => { setDetail(null); void navigate(detail.href); }}>打开对应组件</Button>}
    </Modal>
  </main>;
}
