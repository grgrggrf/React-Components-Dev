import { WorkbenchText } from "../../components/WorkbenchLanguage/text";
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { encodeTemplate } from "./templates";
import { useMemo, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Button, Input, Modal, Segmented, Select, Switch, Tooltip } from "antd";
import {
  AimOutlined, AppstoreOutlined, BorderTopOutlined, ColumnHeightOutlined,
  CompassOutlined, CopyOutlined, DeleteOutlined, DesktopOutlined, EditOutlined, EyeOutlined,
  FileImageOutlined, FontSizeOutlined, HighlightOutlined, LayoutOutlined, LineOutlined,
  MenuOutlined, MobileOutlined, PictureOutlined, PlusOutlined, QuestionCircleOutlined,
  RedoOutlined, RightOutlined, RollbackOutlined, SearchOutlined, StarOutlined, TabletOutlined,
  UndoOutlined, UserOutlined, BarChartOutlined, TableOutlined, DashboardOutlined, ProfileOutlined, FundOutlined,
  PlayCircleOutlined, ReadOutlined, CommentOutlined, ShoppingOutlined, UnorderedListOutlined,
  IdcardOutlined, FormOutlined, LoginOutlined, MessageOutlined, CodeOutlined,
} from "@ant-design/icons";
import type { LandingKind } from "../../uiComponents/ResponsiveLayout";
import { copyText } from "../../utils/copyText/copyText";
import { layouts, Thumbnail } from "./LayoutOptions";
import { Canvas } from "./Canvas";
import { Inspector } from "./Inspector";
import { LayerTree } from "./LayerTree";
import { landingCode } from "./landingCode";
import { labels, protectedPages, regions } from "./studioModel";
import { pageTypes, type PageType } from "./businessTemplates";
import { StudioHelp } from "./StudioHelp";
import { TemplateTools } from "./TemplateTools";
import { DataSources } from "./DataSources";
import { useLandingDrag, type LandingDrag } from "./useLandingDrag";
import { useStudio, type Studio } from "./useStudio";
import s from "./studio.module.css";

const icons = {
  video: PlayCircleOutlined, reader: ReadOutlined, comments: CommentOutlined, product: ShoppingOutlined,
  results: UnorderedListOutlined, profile: IdcardOutlined, form: FormOutlined, auth: LoginOutlined,
  chat: MessageOutlined, code: CodeOutlined,
  table: TableOutlined, chart: BarChartOutlined, progress: DashboardOutlined, metric: FundOutlined, menu: ProfileOutlined,
  container: LayoutOutlined,
  brand: CompassOutlined, nav: MenuOutlined, search: SearchOutlined, avatar: UserOutlined,
  hero: PictureOutlined, cards: AppstoreOutlined, heading: FontSizeOutlined, text: HighlightOutlined,
  image: FileImageOutlined, button: AimOutlined, rating: StarOutlined, line: LineOutlined,
};
const devices = [
  { value: "电脑", icon: <DesktopOutlined />, label: "电脑" },
  { value: "平板", icon: <TabletOutlined />, label: "平板" },
  { value: "手机", icon: <MobileOutlined />, label: "手机" },
];

function Toolbar({ studio }: { studio: Studio }) {
  const { preview, practice, draft, help } = studio;
  return <>
    <div className={s.toolbar}>
      <h3><span className={s.logo}><LayoutOutlined /></span>{practice ? "练习" : "页面搭建"}</h3>
      {!practice && <Select<PageType> aria-label="页面类型" className="min-w-32" value={draft.type}
        options={Object.entries(pageTypes).map(([value, label]) => ({ value, label }))} onChange={studio.switchType} />}
      <Segmented<string> aria-label="预览宽度" options={devices} value={studio.device} onChange={studio.setDevice} />
      <div className="flex flex-wrap items-center gap-1">
        {!practice && !preview && <>
          <DataSources studio={studio} />
          <TemplateTools studio={studio} />
        </>}
        {!practice && !preview && <Button type={help ? "default" : "text"} icon={<QuestionCircleOutlined />}
          aria-expanded={help} onClick={() => studio.setHelp(!help)}>帮助</Button>}
        {!preview && <>
          <label className="mx-2 flex items-center gap-2 text-sm">
            <Switch size="small" aria-label="智能吸附" checked={studio.snap} onChange={studio.setSnap} />智能吸附
          </label>
          <Button type="text" aria-label="撤销" disabled={!draft.past.length} icon={<UndoOutlined />} onClick={() => studio.undo()} />
          <Button type="text" aria-label="重做" disabled={!draft.future.length} icon={<RedoOutlined />} onClick={() => studio.undo(true)} />
        </>}
        {!practice && <Button type="primary" icon={preview ? <EditOutlined /> : <EyeOutlined />} onClick={() => {
          studio.setHelp(false); studio.setPreview(!preview);
        }}>{preview ? "返回编辑" : "预览"}</Button>}
      </div>
    </div>
    {!practice && <div className={s.layouts} role="group" aria-label="页面布局">
      {layouts.map(({ value, label }) => <button type="button" key={value}
        aria-pressed={studio.config.variant === value} onClick={() => studio.layout(value)}>
        <Thumbnail variant={value} />{label}
      </button>)}
    </div>}
    {!studio.saved && <div role="status" className="p-3 text-app-secondary">浏览器无法保存草稿，离开前请复制组件。</div>}
    <StudioHelp studio={studio} />
  </>;
}

function Palette({ studio, drag }: { studio: Studio; drag: LandingDrag }) {
  const [panel, setPanel] = useState("组件库");
  const business: LandingKind[] = ["menu", "metric", "chart", "progress", "table"];
  const media: LandingKind[] = ["video", "reader", "comments", "code"];
  const apps: LandingKind[] = ["product", "results", "profile", "form", "auth", "chat"];
  const base = (Object.keys(labels) as LandingKind[]).filter(kind => ![...business, ...media, ...apps].includes(kind));
  const groups = [{ label: "基础组件", items: base }, { label: "业务组件", items: business },
    { label: "媒体与内容", items: media }, { label: "应用组件", items: apps }];
  const type = studio.draft.type;
  const first = type === "landing" || type === "home" ? 0 : type === "dashboard" || type === "admin" ? 1 :
    type === "video" || type === "reading" || type === "docs" ? 2 : 3;
  if (first) groups.unshift(...groups.splice(first, 1));
  return <aside className={s.palette} aria-label="可拖放组件">
    <Segmented<string> block aria-label="搭建工具" options={["组件库", "图层"]} value={panel} onChange={setPanel} />
    {panel === "图层" ? <LayerTree key={studio.draft.id} studio={studio} /> : <>
    {groups.map((group,i) => <details key={type + group.label} open={i === 0 || (first !== 0 && group.items === base)} className="mb-3">
    <summary className="mb-2 cursor-pointer text-xs font-medium text-app-secondary">{group.label}</summary>
    <div className={s.tiles}>
      {group.items.map(kind => {
        const Icon = icons[kind];
        return <button type="button" key={kind} aria-label={"添加" + labels[kind]}
          onPointerDown={event => drag.start(event, { kind })}
          onClick={() => studio.place({ kind })}><Icon />{labels[kind]}</button>;
      })}
    </div></details>)}
    <div className={s.layers}><h3><ColumnHeightOutlined />页面结构</h3>
      {studio.visible.map(area => <button type="button" key={area} data-destination={area}
        aria-pressed={area === studio.area} onClick={() => studio.choose({ area })}>
        {area === "header" ? <BorderTopOutlined /> : <LayoutOutlined />}{regions[area]}
        <span className="ml-auto">{studio.config[area].items.length}</span>
      </button>)}
    </div>
    </>}
  </aside>;
}
function PageBar({ studio }: { studio: Studio }) {
  const { book, draft, area, block, choose } = studio;
  const [prompt, setPrompt] = useState<"new" | "remove">();
  const [name, setName] = useState("");
  const [blank, setBlank] = useState(false);
  const protectedPage = protectedPages.has(draft.id);
  const duplicate = book.pages.some(p => p.name === name.trim());
  const add = prompt === "new";
  function confirm() {
    if (add && (!name.trim() || duplicate)) return;
    if (add) studio.create(name.trim(), blank);
    else studio.deletePage();
    setPrompt(undefined);
  }
  return <div className={s.crumb}>
    <button type="button" onClick={() => choose({ area: "page" })}><LayoutOutlined />整页</button>
    {area !== "page" && <><RightOutlined /><button type="button" onClick={() => choose({ area })}>{regions[area]}</button></>}
    {studio.layer?.parent.path.map(id => <span className="inline-flex items-center gap-1" key={id}>
      <RightOutlined /><button type="button" onClick={() => choose({ area, id })}>{studio.tree.zones.get(id)?.name}</button>
    </span>)}
    {block && <><RightOutlined /><span className="text-app-primary">{studio.tree.zones.get(block.id)?.name ?? labels[block.kind]}</span></>}
    {!studio.practice && <div className="ml-auto flex max-w-full flex-wrap items-center gap-1">
      <Select aria-label="切换页面" value={draft.id} className="w-40 max-w-full" onChange={studio.switchPage}
        options={book.pages.filter(p => p.type === draft.type).map(p => ({ value: p.id, label: p.name }))} />
      <Tooltip title="新建页面"><Button aria-label="新建页面" icon={<PlusOutlined />}
        onClick={() => { setName(""); setBlank(false); setPrompt("new"); }} /></Tooltip>
      <Tooltip title={protectedPage ? "示例页受保护" : "删除页面"}>
        <Button aria-label="删除当前页面" disabled={protectedPage} icon={<DeleteOutlined />} onClick={() => setPrompt("remove")} />
      </Tooltip>
      {book.removed && <Button onClick={studio.recover} icon={<RollbackOutlined />}>恢复页面</Button>}
      <Modal title={add ? "新建" + pageTypes[draft.type] : "删除页面"} open={!!prompt} onCancel={() => setPrompt(undefined)}
        okText={add ? "创建" : "确认删除"} cancelText="取消" onOk={confirm} destroyOnHidden
        okButtonProps={{ danger: !add, disabled: add && (!name.trim() || duplicate) }}>
        {add ? <div className="grid gap-3">
          {draft.type !== "landing" && <Segmented options={["从模板创建", "空白起步"]} value={blank ? "空白起步" : "从模板创建"} onChange={value => setBlank(value === "空白起步")} />}
          <Input aria-label="页面名称" value={name} maxLength={24} placeholder="输入页面名称"
          onChange={e => setName(e.target.value)} onPressEnter={e => { if (!e.nativeEvent.isComposing) confirm(); }} />
          {duplicate && <p role="alert">已有同名页面，请更换名称。</p>}</div> :
          <p>删除「{draft.name}」和页面内的全部组件？仅可恢复最近删除的一页。</p>}
      </Modal>
    </div>}
  </div>;
}

function CopyPanel({ studio }: { studio: Studio }) {
  const code = useMemo(() => studio.originalPreset?.code ?? landingCode(studio.published),
    [studio.originalPreset, studio.published]);
  const [expanded, setExpanded] = useState(false);
  async function copy() {
    if (await copyText(code)) void studio.notice.success("组件已复制");
    else {
      setExpanded(true);
      void studio.notice.warning("无法写入剪贴板，请选中下方代码手动复制");
    }
  }
  return <section className="mt-5 rounded-xl border border-app-border bg-app-surface p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2><WorkbenchText>直接用在你的项目里</WorkbenchText></h2>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? "收起代码" : "查看 TSX"}</Button>
        <PresetButton code={code} group="landing" title="页面搭建" summary={studio.draft.name}
            params={() => studio.originalPreset?.params ?? { mode: "页面搭建", template: encodeTemplate(studio.draft) }}>
          <Button type="primary" icon={<CopyOutlined />} onClick={copy}><WorkbenchText>复制组件</WorkbenchText></Button>
        </PresetButton>
      </div>
    </div>
    <p className="mt-2 text-sm text-app-secondary">复制当前{pageTypes[studio.draft.type]}的配置和组件引用。请按项目目录调整导入路径。</p>
    {expanded && <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-app-page p-4 text-sm"><code>{code}</code></pre>}
  </section>;
}

export function LandingStudio() {
  const studio = useStudio();
  const drag = useLandingDrag(studio);
  function keydown(event: KeyboardEvent<HTMLDivElement>) {
    if (studio.preview || event.defaultPrevented || event.nativeEvent.isComposing) return;
    const el = event.target as Element;
    if (!event.currentTarget.contains(el) || el.closest('input, textarea, select, [contenteditable], [role="slider"], [role="combobox"]')) return;
    if (event.key === "Delete" && studio.block && !event.repeat && !event.ctrlKey && !event.metaKey) {
      event.preventDefault(); studio.remove();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault(); studio.undo(event.shiftKey);
    } else if (event.key === "Escape") {
      if (studio.help) studio.lesson(false);
      else studio.choose({ area: studio.area });
    }
  }
  return <>
    {studio.context}
    <div className={s.studio} onKeyDown={keydown}>
      <Toolbar studio={studio} />
      <div className={s.work} ref={drag.work} data-preview={studio.preview}
        onClickCapture={e => { if (e.detail && drag.skipClick()) { e.preventDefault(); e.stopPropagation(); } }}>
        {!studio.preview && <Palette studio={studio} drag={drag} />}
        <div className={s.space}>
          {!studio.preview && <PageBar studio={studio} />}
          <Canvas studio={studio} drag={drag} key={studio.draft.id} />
        </div>
        {!studio.preview && <Inspector studio={studio} />}
      </div>
      {typeof document !== "undefined" && createPortal(<>
        <div hidden className={s.ghost} ref={drag.ghost} />
        <div hidden className={s.dropLine} ref={drag.guide} />
      </>, document.body)}
    </div>
    {!studio.practice && !studio.preview && <CopyPanel studio={studio} />}
  </>;
}
