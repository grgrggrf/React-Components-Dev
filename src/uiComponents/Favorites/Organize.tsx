import { useState } from "react";
import { CheckOutlined, FolderAddOutlined } from "@ant-design/icons";
import { Feedback, Folders, Search, Sheet, Thumb, toggle } from "../../shared/favorites/Parts";
import { Confirm, FolderEditor } from "../../shared/favorites/Editors";
import { maxFavoriteFolders, type FavoriteAction } from "../../shared/favorites/model";
import type { FavoriteLibraryProps } from "./Library";
import s from "../../shared/favorites/favorites.module.css";

const titles = { move: "移动到", add: "加入收藏夹", collect: "添加作品", remove: "取消收藏", detach: "移出收藏夹" };
export type Operation = keyof typeof titles;

export function Organize(props: FavoriteLibraryProps & {
  action: Operation; ids: string[]; folderId?: string; close: () => void; done: () => void;
}) {
  const { library: lib, action, ids, folderId, close, done } = props;
  const [selection, choose] = useState<string[]>([]);
  const [creating, create] = useState(false);
  const [query, search] = useState("");
  const [confirm, ask] = useState(false);
  const full = lib.data.folders.length >= maxFavoriteFolders;
  const moving = action === "move";
  const collect = action === "collect";
  const chosen = collect ? selection : selection.filter(id => lib.data.folders.some(f => f.id === id));
  const count = collect ? chosen.length : ids.length;
  const selected = collect ? [folderId] : chosen;
  const published = lib.data.folders.some(f => f.public && selected.includes(f.id));
  const choices = collect ? lib.data.entries.filter(e => !e.folderIds.includes(folderId ?? "") &&
    e.work.name.toLowerCase().includes(query.trim().toLowerCase())) : [];
  const title = titles[action];
  function submit() {
    let change: FavoriteAction;
    if (action === "remove") change = { type: "remove", ids };
    else if (action === "detach" && folderId) change = { type: "detach", ids, from: folderId };
    else if (collect && folderId) change = { type: "add", ids: chosen, folderIds: [folderId] };
    else if (moving) change = { type: "move", ids, to: chosen[0], from: folderId };
    else change = { type: "add", ids, folderIds: chosen };
    lib.commit(change, "已处理 " + count + " 项作品", done);
  }
  if (creating) return <FolderEditor {...props} initialName={query} onClose={() => create(false)} onSaved={id => {
    choose(moving ? [id] : [...chosen, id]); search(""); create(false);
  }} />;
  if (action === "remove" || action === "detach" || confirm) return <Confirm library={lib} title={title + " · " + count + " 项"}
    text={action === "remove" ? "将从全部收藏夹中移除所选作品，同时删除私密备注。" :
      action === "detach" ? "仅移出当前收藏夹。没有其他归属的作品会自动转入默认收藏夹。" :
      "将替换所选作品的全部收藏夹归属，仅保留目标收藏夹。"}
    danger={!confirm} label={confirm ? "确认移动" : title} onClose={confirm ? () => ask(false) : close} submit={submit} />;

  return <Sheet title={title} onClose={close} locked={lib.blocked}>
    <div className={s.stack} inert={lib.blocked}>
      <small>已选 {count} 项作品 · {moving ? folderId ? "仅移出当前收藏夹" : "将替换所有收藏夹归属" : "保留已有归属，重复项自动跳过"}</small>
      {collect ? <>
        <Search label="搜索已收藏的作品" value={query} change={value => { search(value); choose([]); }} />
        <div className={s.folders}>
          {choices.map(({ work }) => <button key={work.id} type="button" className={s.folder}
            aria-pressed={chosen.includes(work.id)} onClick={() => choose(toggle(chosen, work.id))}>
            <Thumb work={work} /><span className={s.grow}>{work.name}</span>{chosen.includes(work.id) && <CheckOutlined />}
          </button>)}
          {!choices.length && <p className={s.hint}>没有可添加的作品</p>}
        </div>
      </> : <>
        <Folders data={lib.data} selected={chosen} covers={props.showCovers} query={query} search={search}
          exclude={moving ? folderId : undefined} onSelect={id => choose(moving ? [id] : toggle(chosen, id))} />
        <button type="button" className={s.brand} disabled={full} onClick={() => create(true)}>
          <FolderAddOutlined />{full ? "已达 24 个收藏夹" : "新建收藏夹"}</button>
      </>}
      {published && <small>公开夹中的作品对其他人可见，私密备注仅自己可见。</small>}
      <footer className={s.foot}>
        <button type="button" onClick={close}>取消</button>
        <button type="button" className={s.primary} disabled={!chosen.length}
          onClick={() => moving && !folderId ? ask(true) : submit()}>{moving ? "确认移动" : "确认加入"}</button>
      </footer>
    </div>
    <Feedback library={lib} />
  </Sheet>;
}
