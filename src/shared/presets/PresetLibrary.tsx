import { useMemo, useState, type ReactNode } from "react";
import { Button, Dropdown, Empty, Input, Modal, Select } from "antd";
import { ColumnWidthOutlined, CopyOutlined, EllipsisOutlined, SearchOutlined, StarOutlined } from "@ant-design/icons";
import { filterPresets, type PresetItem } from "./model";
import s from "./library.module.css";

export interface PresetLibraryProps<T extends PresetItem> {
  translate?: (key: string) => string;
  items: readonly T[];
  preview?: (item: T) => ReactNode;
  compare?: (left: T, right: T) => ReactNode;
  canApply?: (item: T) => boolean;
  onApply: (item: T) => void;
  onCopy: (item: T) => void;
  onEdit: (item: T) => void;
  onRemove: (item: T) => void;
  emptyAction?: ReactNode;
}

// 列表不读取路由或本地存储。由调用方提供缩略图和应用、复制等行为。
export function PresetLibrary<T extends PresetItem>(props: PresetLibraryProps<T>) {
  const t = props.translate ?? ((key: string) => key);
  const { items, preview, compare, canApply, onApply, onCopy, onEdit, onRemove } = props;
  const [query, search] = useState("");
  const [folder, change] = useState("");
  const [pair, choose] = useState<string[]>([]);
  const folders = useMemo(() => [...new Set(items.map(p => p.folder))], [items]);
  const active = folders.includes(folder) ? folder : "";
  const groups = useMemo(() => filterPresets(items, query, active), [items, query, active]);
  const [left, right] = pair.map(id => items.find(p => p.id === id));

  function actions(item: T) {
    return <div className={s.actions}>
      {canApply?.(item) === false ? <small>{t("仅可复制")}</small> :
        <Button size="small" type="primary" ghost onClick={() => { choose([]); onApply(item); }}>{t("应用")}</Button>}
      <Button size="small" type="text" icon={<CopyOutlined />} onClick={() => onCopy(item)}>{t("复制")}</Button>
    </div>;
  }
  return <div className={s.library}>
    <div className={s.head}>
      <Input prefix={<SearchOutlined />} allowClear placeholder={t("搜索方案或组件")} aria-label={t("搜索方案或组件")}
        value={query} onChange={e => search(e.target.value)} />
      <Select aria-label={t("按收藏夹筛选")} value={active} onChange={change}
        options={["", ...folders].map(value => ({ value, label: value || t("全部收藏夹") }))} />
    </div>
    {!groups.size && <Empty image={<StarOutlined style={{ fontSize: 42 }} />}
      description={t(items.length ? "没有匹配的方案" : "还没有收藏方案")}>
      {items.length ? <Button onClick={() => { search(""); change(""); }}>{t("清除筛选")}</Button> : props.emptyAction}
    </Empty>}
    {Array.from(groups, ([key, rows]) => <section key={key}>
      <div className={s.title}>
        <strong>{t(rows[0].label)} <small>{rows.length}</small></strong>
        {rows.length > 1 && <Button type="link" size="small" icon={<ColumnWidthOutlined />}
          onClick={() => choose(rows.slice(0, 2).map(p => p.id))}>{t("对比")}</Button>}
      </div>
      {rows.map(p => <article key={p.id} className={s.item}>
        {preview && <div className={s.thumb}>{preview(p)}</div>}
        <div className={s.content}>
          <strong>{p.name}</strong>
          {p.summary && <div><small>{p.summary}</small></div>}
          <small>{p.folder}</small>
          {actions(p)}
        </div>
        <Dropdown trigger={["click"]} menu={{ items: [
          { key: "edit", label: t("重命名或移动"), onClick: () => onEdit(p) },
          { key: "remove", label: t("取消收藏"), danger: true, onClick: () => onRemove(p) },
        ] }}>
          <Button type="text" aria-label={"管理方案 " + p.name} icon={<EllipsisOutlined />} />
        </Dropdown>
      </article>)}
    </section>)}
    <Modal open={!!left && !!right} onCancel={() => choose([])} title={t("方案对比") + " · " + (left?.label ?? "")}
      footer={null} width={560}>
      {left && right && <>
        <div className={s.compare}>
          {[left, right].map((p, i) => <div key={i}>
            <Select aria-label={"对比方案 " + (i + 1)} value={p.id} style={{ width: "100%" }}
              onChange={id => choose(i ? [left.id, id] : [id, right.id])}
              options={items.filter(x => x.group === p.group && x.id !== pair[1-i]).map(x => ({
                value: x.id, label: x.name + " · " + x.folder,
              }))} />
            {preview && <div className={s.thumb}>{preview(p)}</div>}
            <small>{p.summary}</small>
            {actions(p)}
          </div>)}
        </div>
        {compare?.(left, right)}
      </>}
    </Modal>
  </div>;
}
