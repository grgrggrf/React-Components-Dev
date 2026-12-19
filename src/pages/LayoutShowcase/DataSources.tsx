import { useState } from "react";
import { Button, Input, Modal, Select } from "antd";
import { DatabaseOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { landingBlocks, type LandingBlock, type LandingEvent, type LandingSource } from "../../uiComponents/ResponsiveLayout";
import { bindBlock, isEndpoint, isWebAddress } from "../../uiComponents/ResponsiveLayout/bindings";
import { fields, labels, newId } from "./studioModel";
import type { Studio } from "./useStudio";

function sample(item?: LandingBlock) {
  if (!item) return { title: "本周精选", count: 128 };
  if (item.kind === "cards") return item.images?.map((image, i) =>
    ({ image, title: item.texts[2 + i * 2], note: item.texts[3 + i * 2] }));
  return item.table?.rows ?? item.product ?? item.results?.items ?? item.chart?.points ??
    item.progress ?? item.series?.entries ?? item.score ?? item.texts[item.kind === "metric" ? 1 : 0] ?? "示例";
}

export function DataSources({ studio, inline = false }: { studio: Studio; inline?: boolean }) {
  const [open, show] = useState(false);
  const [list, setList] = useState<LandingSource[]>([]);
  const [id, select] = useState("");
  const [error, setError] = useState("");
  const source = list.find(s => s.id === id);
  const linked = studio.block?.binding?.source;
  function add(existing: LandingSource[]) {
    const next: LandingSource = { id: newId(), name: "数据源 " + (existing.length + 1), mode: "mock", endpoint: "/content",
      mock: JSON.stringify(sample(studio.block), null, 2) };
    setList([...existing, next]);
    select(next.id);
    setError("");
  }
  function patch(value: Partial<LandingSource>) {
    setList(list.map(s => s.id === id ? { ...s, ...value } : s));
    setError("");
  }
  function remove() {
    const { header, content, footer, sider } = studio.config;
    if ([header,content,footer,sider].some(z => [...landingBlocks(z.items)].some(b => b.binding?.source === id))) {
      setError("还有组件绑定此数据源，请先解除绑定，包含隐藏图层或侧栏。");
      return;
    }
    const rest = list.filter(s => s.id !== id);
    setList(rest);
    select(rest[0]?.id ?? "");
    setError("");
  }
  function apply() {
    for (const entry of list) {
      if (!entry.name.trim() || list.some(other => other.id !== entry.id && other.name.trim() === entry.name.trim())) {
        select(entry.id); setError("请使用不重复的名称"); return;
      }
      if (entry.mode === "api" && !isEndpoint(entry.endpoint)) {
        select(entry.id); setError("请填写 / 开头的接口路径，例如 /articles"); return;
      }
      try { JSON.parse(entry.mock); }
      catch { select(entry.id); setError("Mock 数据必须为合法 JSON。文字需要用双引号包裹。"); return; }
    }
    studio.patchPage({ sources: list });
    show(false);
  }
  return <>
    <Button icon={<DatabaseOutlined />} size={inline ? "small" : "middle"} type={inline ? "default" : "text"} onClick={() => {
      const existing = studio.config.sources ?? [];
      if (existing.length) { setList(existing); select(linked ?? existing[0].id); }
      else add(existing);
      setError(""); show(true);
    }}>{inline ? "管理数据源" : "数据源"}</Button>
    <Modal title="页面数据源" open={open} width={640} okText="保存数据源" cancelText="取消" onOk={apply} onCancel={() => show(false)}>
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Select className="min-w-28 flex-1" aria-label="切换数据源" placeholder="尚无数据源" value={id || undefined}
            options={list.map(s => ({ value: s.id, label: s.name }))} onChange={v => { select(v); setError(""); }} />
          <Button icon={<PlusOutlined />} onClick={() => add(list)}>新增</Button>
          <Button icon={<DeleteOutlined />} disabled={!source} onClick={remove}>删除</Button>
        </div>
        {source && <>
          <Input aria-label="数据源名称" placeholder="名称" value={source.name} maxLength={48} onChange={e => patch({ name: e.target.value })} />
          <Select<LandingSource["mode"]> aria-label="读取方式" value={source.mode} options={[{ label: "Mock · 本地 JSON", value: "mock" },
            { label: "API · GET 请求", value: "api" }]} onChange={mode => patch({ mode })} />
          {source.mode === "api" && <>
            <Input aria-label="接口路径" placeholder="/catalog" value={source.endpoint} onChange={e => patch({ endpoint: e.target.value.trim() })} />
            <small>编辑时使用下方 Mock。进入预览和运行复制页时，使用项目 Axios 实例读取已绑定的接口。默认基础路径为 /api。</small>
          </>}
          <label>Mock 数据<Input.TextArea aria-label="Mock 数据" rows={9} value={source.mock} onChange={e => patch({ mock: e.target.value })} /></label>
          <small>保存后，在组件属性的「数据绑定」中选择此数据源。模板会包含示例数据与路径，请勿填写密钥或个人信息。</small>
        </>}
        {error && <p role="alert">{error}</p>}
      </div>
    </Modal>
  </>;
}

type Props = { studio: Studio; item: LandingBlock };
function EventSettings({ studio, item }: Props) {
  const [key, setKey] = useState("");
  const { kind, texts, events } = item;
  const triggers: Record<string,string[]> = {
    nav: texts, button: ["点击按钮"], avatar: ["点击头像"], search: ["提交搜索"],
    product: texts.slice(2,4), results: ["点击结果"], profile: ["打开收藏或历史"],
    form: ["提交成功"], auth: ["认证成功"],
  };
  const options = kind === "hero" ? item.images?.map((_,i) => ({ value: String(i * 4 + 3), label: "轮播按钮 " + (i+1) })) :
    kind === "cards" ? [{ value: "more", label: "查看更多" }, ...(item.images ?? []).map((_,i) =>
      ({ value: String(i), label: texts[2 + i * 2] || "卡片 " + (i+1) }))] :
    triggers[kind]?.map((label,i) => ({ label, value: String(i) }));
  if (!options?.length) return null;
  const current = options.some(o => o.value === key) ? key : options[0].value;
  const event = events?.[current];
  const targets = [...studio.tree.layers.values()].filter(l => !l.hidden && l.item.id !== item.id)
    .map(l => ({ label: l.parent.label + " · " + labels[l.item.kind] + " " + (l.item.texts[0] || (l.index+1)), value: l.item.id }));
  function update(next?: LandingEvent, merge?: string) {
    const value = { ...events };
    if (next) value[current] = next;
    else delete value[current];
    studio.patchItem({ events: Object.keys(value).length ? value : undefined }, merge);
  }
  return <section>
    <strong>事件绑定</strong>
    <Select aria-label="触发位置" value={current} options={options} onChange={setKey} />
    <Select<LandingEvent["kind"] | "default"> aria-label="动作类型" value={event?.kind ?? "default"} options={[
      { value: "default", label: "默认行为" }, { value: "section", label: "定位页面组件" },
      { value: "link", label: "跳转页面" }, { value: "dialog", label: "打开弹窗" },
      { value: "emit", label: "触发项目事件" }, { value: "none", label: "无动作" },
    ]} onChange={kind => update(kind === "default" ? undefined :
      { kind, value: kind === "dialog" ? "操作成功" : kind === "emit" ? "openDetail" : "" })} />
    {event && event.kind !== "none" && (event.kind === "section" ?
      <Select aria-label="定位目标" placeholder="选择目标" value={targets.find(t => t.value === event.value)?.value}
        options={targets} onChange={value => update({ ...event, value })} /> :
      <Input.TextArea aria-label="事件内容" placeholder={event.kind === "dialog" ? "弹窗内容" : event.kind === "link" ? "/path 或 https://…" : "项目事件名"}
        value={event.value} onChange={e => update({ ...event, value: e.target.value }, item.id + "-event-" + current)} />)}
    {event?.kind === "link" && !isWebAddress(event.value) && <small>仅支持站内路径或 HTTP(S) 地址。</small>}
    {event?.kind === "emit" && <small>预览显示事件名。项目使用 onEvent 接收名称、组件与操作数据。</small>}
  </section>;
}
export function BindingSettings({ studio, item }: Props) {
  const { binding, kind } = item;
  const sources = studio.config.sources ?? [];
  const selected = sources.find(s => s.id === binding?.source);
  const complex = ["product","results","cards","chart","progress","table","video","reader","rating"].includes(kind);
  const bindable = complex || ["brand","text","heading","metric","code","button","avatar","search","image","hero"].includes(kind);
  let failed = false;
  if (selected && binding) {
    try { bindBlock(item, JSON.parse(selected.mock)); }
    catch { failed = true; }
  }
  return <>
    <EventSettings studio={studio} item={item} />
    {bindable && <section>
      <strong>数据绑定</strong>
      <Select aria-label="绑定数据源" allowClear placeholder="使用组件原值" value={binding?.source}
        options={sources.map(s => ({ value: s.id, label: s.name }))} onChange={source =>
          studio.patchItem({ binding: source ? { source, path: "", field: complex ? undefined : kind === "metric" ? 1 : studio.field } : undefined })} />
      {binding && <>
        {!complex && item.texts.length > 1 && <Select aria-label="绑定文字" value={binding.field ?? 0}
          options={item.texts.map((_,i) => ({ value: i, label: kind === "hero" ? (Math.floor(i/4)+1) + " · " + fields.hero?.[i%4] : fields[kind]?.[i] }))}
          onChange={field => studio.patchItem({ binding: { ...binding, field } })} />}
        <label>字段路径<Input value={binding.path} placeholder="留空取整个响应" onChange={e =>
          studio.patchItem({ binding: { ...binding, path: e.target.value.trim() } }, item.id + "-path")} /></label>
        <small>支持 data.items 或 data.0.title。解除绑定后恢复原值。</small>
        {failed && <small role="alert">字段路径或数据格式与组件不符。</small>}
      </>}
      <DataSources studio={studio} inline />
    </section>}
  </>;
}
