import { useState } from "react";
import { Button, Input, InputNumber, Modal, Select, Switch } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { LandingBlock, LandingField, LandingResult, LandingSeries } from "../../uiComponents/ResponsiveLayout";
import { isWebAddress } from "../../uiComponents/ResponsiveLayout/bindings";
import { formFields, scenes } from "./studioModel";
import type { Studio } from "./useStudio";

type Props = { studio: Studio; item: LandingBlock };
const images = Object.entries(scenes).map(([value, label]) => ({ value, label }));
const fieldTypes = [
  { value: "text", label: "短文本" }, { value: "email", label: "邮箱" }, { value: "textarea", label: "多行文本" },
  { value: "select", label: "下拉框" }, { value: "file", label: "附件" },
];
function split(value: string) {
  return [...new Set(value.split(/[,，]/).map(v => v.trim()).filter(Boolean))];
}

function SeriesSettings({ item, studio, series }: Props & { series: LandingSeries }) {
  const [selected, setSelected] = useState(0);
  const { entries } = series;
  const index = Math.min(selected, entries.length - 1);
  const entry = entries[index];
  const video = item.kind === "video";
  const noun = video ? "集" : "章";
  const update = (patch: Partial<LandingSeries>, key = "") =>
    studio.patchItem({ series: { ...series, ...patch } }, key);
  function change(patch: Partial<typeof entry>) {
    update({ entries: entries.with(index, { ...entry, ...patch }) }, item.id + index + Object.keys(patch)[0]);
  }
  return <section>
    <strong>{video ? "片源与选集" : "章节与正文"}</strong>
    {!video && <label>阅读模式<Select<LandingSeries["mode"]> value={series.mode} options={[
      { value: "article", label: "图文文章" }, { value: "novel", label: "小说" }, { value: "comic", label: "漫画" },
    ]} onChange={mode => update({ mode })} /></label>}
    <div className="flex items-center justify-between">显示目录<Switch size="small" aria-label="显示目录" checked={series.directory}
      onChange={directory => update({ directory })} /></div>
    <label>默认第几{noun}<InputNumber<number> min={1} max={entries.length} precision={0} value={series.start}
      onChange={v => v && update({ start: v })} /></label>
    <Select aria-label="编辑条目" value={index} options={entries.map((e,i) => ({ label: (i+1) + " · " + e.title, value: i }))} onChange={setSelected} />
    <Input value={entry.title} aria-label="条目名称" onChange={e => change({ title: e.target.value })} />
    <Select aria-label="条目配图" value={entry.image} options={images} onChange={image => change({ image })} />
    <label>{video ? "视频地址 · 文件或 HLS" : "章节正文"}<Input.TextArea rows={video ? 3 : 7} value={entry.content}
      onChange={e => change({ content: e.target.value })} /></label>
    {video && !isWebAddress(entry.content) && <small role="alert">请填写 / 开头的站内地址或完整 HTTP(S) 地址。</small>}
    <div className="flex flex-wrap gap-1">
      <Button size="small" icon={<PlusOutlined />} onClick={() => {
        setSelected(entries.length);
        update({ entries: [...entries, { title: "第 " + (entries.length + 1) + " " + noun, image: "lake", content: "" }] });
      }}>新增一{noun}</Button>
      <Button size="small" disabled={entries.length <= 1} onClick={() => {
        update({ entries: entries.toSpliced(index,1), start: Math.min(entries.length - 1, series.start - Number(index + 1 < series.start)) });
        setSelected(Math.max(0,index - 1));
      }}>删除</Button></div>
  </section>;
}

function ListEditor({ item, studio }: Props) {
  const [visible, show] = useState(false);
  const [fields, setFields] = useState<LandingField[]>([]);
  const [rows, setRows] = useState<LandingResult[]>([]);
  const [error, setError] = useState("");
  const form = item.form, results = item.results;
  const title = form ? "配置表单字段" : "编辑结果列表";
  function field(index: number, patch: Partial<LandingField>) {
    setFields(fields.with(index, { ...fields[index], ...patch }));
  }
  function row(index: number, patch: Partial<LandingResult>) {
    setRows(rows.with(index, { ...rows[index], ...patch }));
  }
  function apply() {
    if (form) {
      const parsed = formFields.safeParse(fields);
      if (!parsed.success) return setError("请填写字段标题、唯一的英文字段名和下拉选项。字段名可含数字或下划线，以字母开头。");
      studio.patchItem({ form: { ...form, fields: parsed.data } });
    } else if (results) {
      if (rows.some(r => !r.title.trim())) return setError("请补全所有结果的标题。");
      studio.patchItem({ results: { ...results, items: rows } });
    }
    show(false);
  }
  return <>
    <Button onClick={() => { setFields(form?.fields ?? []); setRows(results?.items ?? []); setError(""); show(true); }}>{title}</Button>
    <Modal open={visible} title={title} width={720} destroyOnHidden onCancel={() => show(false)} cancelText="取消" okText="应用" onOk={apply}>
      <div className="grid max-h-[60dvh] gap-3 overflow-auto p-1">
        {fields.map((f, i) => <div className="flex flex-wrap items-center gap-2" key={i}>
          <Input className="!w-28" placeholder="字段名" value={f.key} onChange={e => field(i, { key: e.target.value })} />
          <Input className="!w-32" placeholder="标题" value={f.label} onChange={e => field(i, { label: e.target.value })} />
          <Select<LandingField["type"]> className="w-28" value={f.type} options={fieldTypes} onChange={type => field(i, { type })} />
          <label>必填 <Switch size="small" checked={f.required} onChange={required => field(i, { required })} /></label>
          <Button disabled={fields.length <= 1} aria-label="移除字段" icon={<DeleteOutlined />} onClick={() => setFields(fields.toSpliced(i,1))} />
          {f.type === "select" && <Input placeholder="用逗号分隔选项" value={f.options?.join("，")} onChange={e => field(i, { options: e.target.value.split(/[,，]/) })} />}
        </div>)}
        {rows.map((r, i) => <div className="flex flex-wrap items-center gap-2" key={i}>
          <Input className="!w-36" placeholder="标题" value={r.title} onChange={e => row(i, { title: e.target.value })} />
          <Input className="!w-20" placeholder="分类" value={r.category} onChange={e => row(i, { category: e.target.value })} />
          <Input className="!w-44" placeholder="简介" value={r.note} onChange={e => row(i, { note: e.target.value })} />
          <Select className="w-28" value={r.image} options={images} onChange={image => row(i, { image })} />
          <Button aria-label="移除结果" icon={<DeleteOutlined />} onClick={() => setRows(rows.toSpliced(i,1))} />
        </div>)}
        <Button icon={<PlusOutlined />} onClick={() => form ? setFields([...fields, { key: "", label: "", type: "text", required: false }]) :
          setRows([...rows, { title: "", image: "lake", category: "", note: "" }])}>增加一项</Button>
      </div>
      {error && <p role="alert">{error}</p>}
    </Modal>
  </>;
}
export function AppSettings({ studio, item }: Props) {
  const { patchItem } = studio;
  const { series, discussion, results, product, form, chat, preset, id } = item;
  const [picture, setPicture] = useState(0);
  if (series) return <SeriesSettings item={item} studio={studio} series={series} />;
  if (discussion) return <section>
    <strong>评论设置</strong>
    <label>内容 ID<Input value={discussion.contentId} onChange={e => patchItem({ discussion: { ...discussion, contentId: e.target.value } }, id + "-subject")} /></label>
    <label>每批评论<InputNumber min={1} max={100} precision={0} value={discussion.pageSize} onChange={n => n && patchItem({ discussion: { ...discussion, pageSize: n } })} /></label>
    <div className="flex justify-between">只读<Switch size="small" aria-label="只读评论" checked={discussion.readOnly}
      onChange={readOnly => patchItem({ discussion: { ...discussion, readOnly } })} /></div>
  </section>;
  if (product) return <section>
    <strong>商品参数</strong>
    <label>单价（元）<InputNumber min={0} precision={2} value={product.price} onChange={n => n != null && patchItem({ product: { ...product, price: n } })} /></label>
    <label>库存<InputNumber min={0} precision={0} value={product.stock} onChange={n => n != null && patchItem({ product: { ...product, stock: n } })} /></label>
    <label>规格（回车添加）<Select mode="tags" value={product.variants} tokenSeparators={[",","，"]}
      onChange={(values: string[]) => { const variants = split(values.join(",")); if (variants.length) patchItem({ product: { ...product, variants } }); }} /></label>
    <Select aria-label="商品图序号" value={picture} options={item.images?.map((_,i) => ({ value: i, label: "商品图 " + (i + 1) }))} onChange={setPicture} />
    <Select aria-label="选择商品图" value={item.images?.[picture]} options={images} onChange={image => patchItem({ images: item.images?.with(picture, image) })} />
  </section>;
  if (results || form) return <section>
    {results && <>
      <label>每页条数<InputNumber min={1} max={100} precision={0} value={results.pageSize} onChange={n => n && patchItem({ results: { ...results, pageSize: n } })} /></label>
      <label>最多列数<InputNumber min={1} max={6} precision={0} value={results.columns} onChange={n => n && patchItem({ results: { ...results, columns: n } })} /></label>
    </>}
    {form && <label>提交标识<Input value={form.route} onChange={e => patchItem({ form: { ...form, route: e.target.value } }, id + "-route")} />
      <small>默认本地模拟。接入项目时可通过 onSubmit 接收字段和附件。</small></label>}
    <ListEditor studio={studio} item={item} />
  </section>;
  if (preset) return <section><label>表单风格<Select<NonNullable<LandingBlock["preset"]>> value={preset} options={[
    { value: "landscape", label: "工作台" }, { value: "mobile", label: "手机短信" }, { value: "paper", label: "邮箱验证" },
  ]} onChange={preset => patchItem({ preset })} /></label></section>;
  if (chat) return <section><label>聊天类型<Select<NonNullable<LandingBlock["chat"]>> value={chat} options={[
    { value: "peer", label: "人与人" }, { value: "support", label: "用户与客服" }, { value: "assistant", label: "人与 AI" },
  ]} onChange={chat => patchItem({ chat })} /></label></section>;
  return null;
}
