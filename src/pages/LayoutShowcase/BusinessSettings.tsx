import { Suspense, useState } from "react";
import { Button, Input, InputNumber, Modal, Select, Switch } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { LandingBlock, LandingRecord, LandingTable } from "../../uiComponents/ResponsiveLayout";
import { TableWidget } from "./landingCode";
import { labels, rowSchema } from "./studioModel";
import type { Studio } from "./useStudio";

function TableSettings({ studio, table, item }: { studio: Studio; table: LandingTable; item: LandingBlock }) {
  const [buffer, setBuffer] = useState<LandingRecord[]>();
  const [column, setColumn] = useState(0);
  const change = (patch: Partial<LandingTable>, key = "") => studio.patchItem({ table: { ...table, ...patch } }, key);
  const current = table.fields[column];
  return <section>
    <strong>表格设置</strong>
    <label>每页条数<InputNumber<number> min={1} max={100} precision={0} controls={false} value={table.pageSize}
      onChange={v => v && change({ pageSize: v }, item.id + "-pageSize")} /></label>
    <div className="flex items-center justify-between">斑马纹<Switch aria-label="斑马纹" checked={table.striped} onChange={striped => change({ striped })} /></div>
    <div className="flex items-center justify-between">允许增删改<Switch aria-label="允许增删改" checked={table.editable} onChange={editable => change({ editable })} /></div>
    {current && <>
      <label>修改列名<Select value={column} options={table.fields.map((field, value) => ({ label: field.label || field.key, value }))}
        onChange={setColumn} /></label>
      <Input aria-label="列名" placeholder={current.key} value={current.label} maxLength={30}
        onChange={e => change({ fields: table.fields.with(column, { ...current, label: e.target.value }) }, item.id + "-col-" + column)} />
    </>}
    <Button onClick={() => setBuffer(table.rows)}>编辑示例数据 · {table.rows.length} 条</Button>
    <small>预览里的操作仅本次有效。在这里编辑并应用的数据会写入草稿和复制代码。</small>
    <Modal title="编辑示例数据" open={!!buffer} width={960} destroyOnHidden
      okText="应用数据" cancelText="取消" onCancel={() => setBuffer(undefined)}
      onOk={() => {
        const records = rowSchema.safeParse(buffer);
        if (!records.success) {
          void studio.notice.error("请检查示例数据，记录编号须唯一，单元格只支持文字和数值");
          return;
        }
        change({ rows: records.data });
        setBuffer(undefined);
      }}>
      {buffer && <Suspense fallback="正在加载…">
        <TableWidget title={item.texts[0]} noun={item.texts[1]} fields={table.fields} rows={buffer} onRowsChange={setBuffer}
          pageSize={table.pageSize} statusKey={table.statusKey} allowExcel={false} allowAttachments={false}
          allowColumnPinning={false} allowColumnResize={false} allowColumnVisibility={false} />
      </Suspense>}
    </Modal>
  </section>;
}

function MenuSettings({ studio, item }: { studio: Studio; item: LandingBlock }) {
  const { tree, field, patchItem } = studio;
  const targets = item.texts.map((_, i) => item.targets?.[i] ?? "");
  const options = [...tree.layers.values()].filter(layer => !layer.hidden && layer.item.kind !== "menu").map(({ parent, item: child, index }) => ({
    value: child.id,
    label: tree.zones.get(child.id)?.label ?? parent.label + " / " + (child.texts[0] || labels[child.kind]) + " · " + (index + 1),
  }));
  return <section>
    <label>当前菜单跳转到<Select allowClear aria-label="当前菜单跳转到" placeholder="选择页面内组件"
      value={options.find(o => o.value === targets[field])?.value} options={options}
      onChange={id => patchItem({ targets: targets.with(field, id ?? "") })} /></label>
    {!options.some(option => option.value === targets[field]) && <small>请选择可见组件，设置后即可在预览中跳转。</small>}
    <div className="flex flex-wrap gap-2">
      <Button icon={<PlusOutlined />} onClick={() => patchItem({
        texts: [...item.texts, "新菜单"], targets: [...targets, ""],
      }, "", item.texts.length)}>新增</Button>
      <Button danger disabled={item.texts.length <= 1} onClick={() => patchItem({
        texts: item.texts.toSpliced(field, 1), targets: targets.toSpliced(field, 1),
      }, "", Math.max(0, field - 1))}>删除</Button>
    </div>
  </section>;
}

export function BusinessSettings({ studio, item }: { studio: Studio; item: LandingBlock }) {
  const { chart, progress, table, id } = item;
  const { patchItem } = studio;
  if (item.kind === "menu") return <MenuSettings studio={studio} item={item} />;
  if (table) return <TableSettings studio={studio} item={item} table={table} />;
  if (item.kind === "metric") return <section>
    <label>对比趋势<Select<NonNullable<LandingBlock["trend"]>> value={item.trend} options={[
      { label: "上升", value: "up" }, { label: "下降", value: "down" }, { label: "仅说明", value: "flat" },
    ]} onChange={trend => patchItem({ trend })} /></label>
  </section>;
  if (progress) return <section>
    <strong>目标设置</strong>
    {(["value", "total", "thickness"] as const).map((key, i) => <label key={key}>{["已完成", "目标值", "进度条粗细 (px)"][i]}
      <InputNumber<number> controls={false} min={i === 0 ? 0 : 1} max={i === 2 ? 32 : undefined}
        value={progress[key]} onChange={v => {
          if (v != null) patchItem({ progress: { ...progress, [key]: v } }, id + key);
        }} />
    </label>)}
  </section>;
  if (!chart) return null;
  const { points, type } = chart;
  function update(next: typeof points, group = "") {
    patchItem({ chart: { type, points: next } }, group);
  }
  return <section>
    <label>图表类型<Select<"bar" | "line"> value={chart.type}
      options={[{ value: "line", label: "折线图" }, { value: "bar", label: "柱状图" }]}
      onChange={type => patchItem({ chart: { type, points } })} /></label>
    <strong>横轴标签与数值</strong>
    {points.map((point, i) => <div className="grid grid-cols-[.9fr_1.3fr_auto] items-center gap-1" key={i}>
      <Input value={point.label} maxLength={16} aria-label={"标签 " + (i + 1)}
        onChange={e => update(points.with(i, { ...point, label: e.target.value }), id + "-label-" + i)} />
      <InputNumber<number> controls={false} value={point.value} min={0} aria-label={"数值 " + (i + 1)}
        onChange={value => { if (value != null) update(points.with(i, { ...point, value }), id + "-data-" + i); }} />
      <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={"删除数据 " + (i + 1)}
        onClick={() => update(points.toSpliced(i, 1))} />
    </div>)}
    <Button icon={<PlusOutlined />} onClick={() => update([...points, { label: String(points.length + 1), value: 0 }])}>添加数据点</Button>
  </section>;
}
