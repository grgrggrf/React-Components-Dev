import { useState } from "react";
import { CheckOutlined, EditOutlined, FolderAddOutlined, GlobalOutlined, LockOutlined } from "@ant-design/icons";
import { createRecordId } from "../records/createRecordId";
import { defaultFolder, folderColors, maxFavoriteFolders, type FavoriteFolder, type FavoriteWork } from "./model";
import { Feedback, Folders, Sheet, Thumb, toggle, type FavoriteOptions } from "./Parts";
import type { FavoriteLibrary } from "./useFavoriteLibrary";
import s from "./favorites.module.css";

interface EditorProps extends FavoriteOptions {
  library: FavoriteLibrary;
  onClose: () => void;
  inline?: boolean;
}

export function Confirm({ library, title, text, submit, onClose, inline, label, danger = false }: EditorProps & {
  title: string; text: string; submit: () => void; label: string; danger?: boolean;
}) {
  return <Sheet title={title} locked={library.blocked} onClose={onClose} inline={inline}>
    <p>{text}</p>
    <Feedback library={library} />
    <footer className={s.foot}>
      <button type="button" disabled={library.blocked} onClick={onClose}>取消</button>
      <button type="button" className={danger ? s.danger : s.primary} disabled={library.blocked} onClick={submit}>{label}</button>
    </footer>
  </Sheet>;
}

export function FolderEditor(props: EditorProps & { folder?: FavoriteFolder; initialName?: string; onSaved: (id: string) => void }) {
  const { library: lib, folder, onClose, onSaved, inline } = props;
  const [name, setName] = useState(folder?.name ?? props.initialName?.trim().slice(0, 20) ?? "");
  const [color, setColor] = useState(folder?.color ?? folderColors[lib.data.folders.length % folderColors.length]);
  const [shared, setShared] = useState(folder?.public ?? false);
  const [confirm, ask] = useState<"delete" | "publish">();
  const duplicate = lib.data.folders.some(f => f.id !== folder?.id && f.name.trim().toLowerCase() === name.trim().toLowerCase());
  function save() {
    const id = folder?.id ?? createRecordId();
    lib.commit({ type: folder ? "edit" : "create", folder: { id, name: name.trim(), color, public: shared } },
      folder ? "已更新收藏夹" : "已创建收藏夹", () => onSaved(id));
  }
  if (confirm === "delete" && folder) return <Confirm {...props} title={"删除「" + folder.name + "」？"} label="删除收藏夹" danger
    text="仅删除收藏夹。没有其他归属的作品将转入默认收藏夹，私密备注会保留。"
    onClose={() => ask(undefined)} submit={() => lib.commit({ type: "delete", folderId: folder.id }, "已删除收藏夹", onClose)} />;
  if (confirm === "publish") return <Confirm {...props} title="公开这个收藏夹？" label="确认公开"
    text="其他人将能看到其中的可用作品，私密备注不会公开。" onClose={() => ask(undefined)} submit={save} />;
  return <Sheet title={folder ? "编辑收藏夹" : "新建收藏夹"} locked={lib.blocked} onClose={onClose} inline={inline}>
    <form inert={lib.blocked} className={s.stack} onSubmit={e => {
      e.preventDefault();
      if (!name.trim() || duplicate) return;
      if (folder && !folder.public && shared) ask("publish");
      else save();
    }}>
      <label>收藏夹名称<span className={s.search}>
        <input maxLength={20} value={name} placeholder="例如，想看的纪录片" onChange={e => setName(e.target.value)} />
        <small>{name.length}/20</small></span></label>
      {duplicate && <div role="alert" className={s.error}>已有同名收藏夹，请换一个名称。</div>}
      <div>封面颜色<div className={s.row}>
        {folderColors.map((c,i) => <button type="button" key={c} className={s.swatch} style={{ background: c }}
          aria-label={["琥珀","湖蓝","薄荷","紫罗兰","珊瑚粉","橘红"][i]} aria-pressed={c === color}
          onClick={() => setColor(c)}>{c === color && <CheckOutlined />}</button>)}
      </div></div>
      {props.allowPublic !== false && <div>谁可以看
        {[false, true].map(value => <button key={String(value)} type="button" aria-pressed={shared === value}
          className={s.folder} onClick={() => setShared(value)}>
          {value ? <GlobalOutlined /> : <LockOutlined />}
          <span className={s.grow}>{value ? "公开" : "仅自己可见"}
            <small>{value ? "其他人可浏览可用作品，备注始终私密" : "收藏内容和备注均保密"}</small></span>
          {shared === value && <CheckOutlined />}</button>)}
      </div>}
      <footer className={s.foot}>
        {folder ? <button type="button" className={s.warn} onClick={() => ask("delete")}>删除收藏夹</button>
          : <button type="button" onClick={onClose}>取消</button>}
        <button type="submit" className={s.primary} disabled={duplicate || !name.trim()}>{folder ? "保存" : "创建"}</button>
      </footer>
    </form>
    <Feedback library={lib} />
  </Sheet>;
}

export interface PickerProps extends EditorProps {
  work: FavoriteWork;
  showWork?: boolean;
  onSaved?: (folderIds: string[]) => void;
  formId?: string;
}

export function PickerPanel(props: PickerProps) {
  const { library: lib, work, onClose, inline } = props;
  const entry = lib.data.entries.find(e => e.work.id === work.id);
  const [selected, setSelected] = useState<string[]>(entry?.folderIds ?? [defaultFolder]);
  const [note, setNote] = useState(entry?.note ?? "");
  const [editing, setEditing] = useState(!!note);
  const [mode, setMode] = useState<"create" | "remove">();
  const [query, search] = useState("");
  const close = () => setMode(undefined);
  const ids = selected.filter(id => lib.data.folders.some(f => f.id === id));
  const full = lib.data.folders.length >= maxFavoriteFolders;
  const canSave = !!ids.length && (!work.unavailable || !!entry) && !lib.blocked;
  function finish(next: string[]) { props.onSaved?.(next); onClose(); }
  if (mode === "create") return <FolderEditor {...props} initialName={query} onClose={close} onSaved={id => {
    setSelected(!entry && ids.length === 1 && ids[0] === defaultFolder ? [id] : [...ids, id]);
    search("");
    close();
  }} />;
  if (mode === "remove") return <Confirm {...props} title="取消收藏这部作品？" label="取消收藏" danger
    text={"《" + work.name + "》将从所有收藏夹中移除，私密备注也会删除。"} onClose={close}
    submit={() => lib.commit({ type: "remove", ids: [work.id] }, "已取消收藏", () => finish([]))} />;
  return <Sheet title={entry ? "管理收藏" : "收藏到"} onClose={onClose} locked={lib.blocked && !lib.loadError} inline={inline}>
    {props.showWork && <div className={s.context}><Thumb work={work}/><strong>{work.name}</strong></div>}
    {!lib.loading && !lib.loadError && <form id={props.formId} className={s.stack} inert={lib.blocked} onSubmit={event => {
      event.preventDefault();
      const nextNote = props.allowNotes === false ? entry?.note ?? "" : note;
      if (canSave) lib.commit({ type: "set", work, folderIds: ids, note: nextNote }, entry ? "已更新收藏" : "收藏成功", () => finish(ids));
    }}>
      <Folders data={lib.data} selected={ids} onSelect={id => setSelected(toggle(ids, id))} covers={props.showCovers}
        query={query} search={search} />
      <div className={s.between}>
        <button type="button" className={s.brand} disabled={full} onClick={() => setMode("create")}>
          <FolderAddOutlined />{full ? "已达 24 个收藏夹" : "新建收藏夹"}</button>
        {props.allowNotes !== false && <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          <EditOutlined />{editing ? "收起备注" : note ? "编辑私密备注" : "添加私密备注"}</button>}
      </div>
      {editing && props.allowNotes !== false && <label><textarea rows={2} maxLength={100} placeholder="写下收藏理由，仅自己可见"
        aria-label="私密备注" value={note} onChange={e => setNote(e.target.value)}/><small>{note.length} / 100</small></label>}
      {work.unavailable ? <small>{work.unavailable}，原收藏和私密备注仍可保留。</small> :
        lib.data.folders.some(f => f.public && ids.includes(f.id)) && <small>公开收藏夹中的作品对其他人可见，备注仅自己可见。</small>}
      <footer className={s.foot}>
        {entry ? <button type="button" className={s.warn} onClick={() => setMode("remove")}>取消收藏</button>
          : <button type="button" onClick={onClose}>取消</button>}
        <button type="submit" className={s.primary} disabled={!canSave}>
          {entry ? "保存修改" : "确认收藏"} ({ids.length})
        </button>
      </footer>
    </form>}
    <Feedback library={lib} />
  </Sheet>;
}
