import { useMemo, useState } from "react";
import { BookFilled, AppstoreOutlined, CheckOutlined, EllipsisOutlined, ExclamationCircleOutlined,
  FolderAddOutlined, FolderOpenOutlined, LeftOutlined, RightOutlined, FormOutlined, PlusOutlined, SettingOutlined } from "@ant-design/icons";
import { Feedback, FolderIcon, Search, Thumb, theme, toggle, type FavoriteOptions } from "../../shared/favorites/Parts";
import { FolderEditor, PickerPanel } from "../../shared/favorites/Editors";
import { defaultFolder, favoriteFolderStats, findFavorites, maxFavoriteFolders, type FavoriteWork } from "../../shared/favorites/model";
import type { FavoriteLibrary } from "../../shared/favorites/useFavoriteLibrary";
import { Organize, type Operation } from "./Organize";
import s from "../../shared/favorites/favorites.module.css";

export interface FavoriteLibraryProps extends FavoriteOptions {
  library: FavoriteLibrary;
  initialFolder?: string;
  batch?: boolean;
  emptyText?: string;
  onOpen?: (work: FavoriteWork) => void;
  onDiscover?: () => void;
}

type Modal = { kind: "pick"; work: FavoriteWork } | { kind: "new" | "edit" } |
  { kind: "batch"; action: Operation; ids: string[] };

const pageSize = 6;

export function Library(props: FavoriteLibraryProps) {
  if (props.library.loading || props.library.loadError) {
    return <section className={s.root} style={theme(props)} aria-label="收藏夹管理" aria-busy={props.library.loading}>
      <div className={s.room}><Feedback library={props.library} /></div>
    </section>;
  }
  return <LoadedLibrary {...props} />;
}

function LoadedLibrary(props: FavoriteLibraryProps) {
  const { library: lib, batch = true, onOpen } = props;
  const { data } = lib;
  const [area, setArea] = useState(props.initialFolder ? "f:" + props.initialFolder : "all");
  const [kind, type] = useState("");
  const [query, setQuery] = useState("");
  const [sort, order] = useState("最近收藏");
  const [page, setPage] = useState(0);
  const [managing, manage] = useState(false);
  const [selection, select] = useState<string[]>([]);
  const [modal, show] = useState<Modal>();
  const editing = batch && managing;
  const expired = area === "unavailable";
  const folder = data.folders.find(f => "f:" + f.id === area);
  const active = folder || expired ? area : "all";
  const rows = useMemo(() => {
    const matches = findFavorites(data, folder?.id, expired, kind, query, props.allowNotes);
    if (sort === "最早收藏") matches.reverse();
    if (sort === "按标题") matches.sort((a, b) => a.work.name.localeCompare(b.work.name, "zh"));
    return matches;
  }, [data, folder, expired, kind, query, sort, props.allowNotes]);
  const pages = Math.ceil(rows.length / pageSize);
  const index = Math.max(0, Math.min(page, pages - 1));
  const visible = rows.slice(index * pageSize, (index + 1) * pageSize);
  const chosen = rows.filter(e => selection.includes(e.work.id)).map(e => e.work.id);
  const all = visible.length > 0 && visible.every(e => chosen.includes(e.work.id));
  const stats = useMemo(() => favoriteFolderStats(data), [data]);
  const types = [...new Set(data.entries.map(e => e.work.type))];
  const sections = [
    { id: "all", name: "全部收藏", count: data.entries.length, icon: <AppstoreOutlined /> },
    { id: "unavailable", name: "失效内容", count: data.entries.filter(e => e.work.unavailable).length, icon: <ExclamationCircleOutlined /> },
    ...data.folders.map(f => ({
      id: "f:" + f.id, name: f.name, count: stats.get(f.id)?.count ?? 0,
      icon: <FolderIcon folder={f} />,
    })),
  ];
  function reset() { setPage(0); select([]); }
  function navigate(key: string) {
    reset(); manage(false); setQuery(""); type(""); setArea(key);
  }
  function close() { show(undefined); }
  function done() { close(); select([]); manage(false); }
  function open(work: FavoriteWork) {
    if (editing) select(toggle(chosen, work.id));
    else if (onOpen && !work.unavailable) onOpen(work);
    else show({ kind: "pick", work });
  }
  function run(action: Operation, ids = chosen) { show({ kind: "batch", action, ids }); }
  const heading = folder?.name ?? (expired ? "失效内容" : "全部收藏");
  const empty = !data.entries.length;
  const searching = !!kind || !!query.trim();
  const noRows = empty ? props.emptyText ?? "还没有收藏任何内容，遇到喜欢的内容就收藏起来吧！" :
    searching ? "没有找到匹配的作品" : expired ? "没有失效的作品" : "这个收藏夹还是空的";
  const full = data.folders.length >= maxFavoriteFolders;
  const create = <button type="button" aria-label="新建收藏夹" title={full ? "已达 24 个收藏夹" : "新建收藏夹"} disabled={full} className={s.icon}
    onClick={() => show({ kind: "new" })}><PlusOutlined /></button>;

  return <section className={s.root} style={theme(props)} aria-label="收藏夹管理" aria-busy={lib.loading || lib.saving}>
    <div className={s.room}>
      {!modal && <Feedback library={lib} />}
      <div inert={lib.blocked || !!modal}>
        <header className={s.bar}>
          <h2><BookFilled /> 我的收藏</h2>
          <Search label={props.allowNotes === false ? "搜索作品或作者" : "搜索作品、作者或备注"}
            value={query} change={value => { setQuery(value); reset(); }} />
          {batch && <button type="button" className={s.outline} disabled={!rows.length && !editing}
            onClick={() => { manage(!editing); select([]); }}>{editing ? "完成" : "批量管理"}</button>}
        </header>
        <div className={s.layout}>
          <nav className={s.rail} aria-label="收藏夹列表">
            {sections.map((v, i) => <div key={v.id}>
              {i === 2 && <div className={s.between}><small>收藏夹 · {data.folders.length}</small>{create}</div>}
              <button type="button" aria-pressed={active === v.id} className={s.link} onClick={() => navigate(v.id)}>
                {v.icon}<span className={s.truncate} title={v.name}>{v.name}</span><small>{v.count}</small>
              </button>
            </div>)}
          </nav>
          <section className={s.content}>
            <div className={s.row}>
              <div className={s.smallNav}>
                <select value={active} aria-label="选择收藏夹" onChange={e => navigate(e.target.value)}>
                  {sections.map(v => <option key={v.id} value={v.id}>{v.name} ({v.count})</option>)}
                </select>{create}
              </div>
              <h3 className={s.desktop}>{heading} <small>{rows.length} 项</small></h3>
              {folder && <>
                <small>{folder.public ? "公开" : "私密"}</small>
                {folder.id !== defaultFolder && <button type="button" onClick={() => show({ kind: "edit" })}><SettingOutlined />编辑</button>}
                {!editing && !empty && <button type="button" className={s.brand} onClick={() => run("collect")}><FolderAddOutlined />添加作品</button>}
              </>}
              {expired && !editing && !!rows.length && <button type="button" className={s.warn}
                onClick={() => run("remove", rows.map(e => e.work.id))}>清理失效 ({rows.length})</button>}
            </div>
            {editing ? <div className={s.actions}>
              <button type="button" aria-pressed={all} onClick={() => select(all
                ? chosen.filter(id => !visible.some(e => e.work.id === id))
                : [...new Set(chosen.concat(visible.map(e => e.work.id)))])}>
                <span className={s.tick}>{all && <CheckOutlined />}</span>本页全选</button>
              <span aria-live="polite">已选 {chosen.length}</span>
              <button type="button" disabled={!chosen.length} onClick={() => run("add")}>加入收藏夹</button>
              <button type="button" disabled={!chosen.length} onClick={() => run("move")}>移动</button>
              {folder && <button type="button" disabled={!chosen.length} onClick={() => run("detach")}>移出本夹</button>}
              <button type="button" className={s.warn} disabled={!chosen.length} onClick={() => run("remove")}>取消收藏</button>
            </div> : !empty && <div className={s.filters}>
              {["", ...types].map(value => <button key={value} type="button" aria-pressed={value === kind}
                onClick={() => { type(value); reset(); }}>{value || "全部"}</button>)}
              <select aria-label="排序" value={sort} onChange={e => { order(e.target.value); setPage(0); }}>
                {["最近收藏","最早收藏","按标题"].map(v => <option key={v}>{v}</option>)}
              </select>
            </div>}
            {!rows.length && <div className={s.empty + " rc-empty"} role="status">
              <FolderOpenOutlined /><p>{noRows}</p>
              {empty && props.onDiscover ? <button type="button" className={s.primary} onClick={props.onDiscover}>看看推荐作品</button> :
               !empty && <button type="button" className={s.outline} onClick={() => navigate(searching ? active : "all")}>
                 {searching ? "清除筛选" : "查看全部收藏"}</button>}
            </div>}
            <div className={s.grid}>
              {visible.map(({ work, note }) => <article key={work.id}>
                <button type="button" className={s.card} aria-pressed={editing ? chosen.includes(work.id) : undefined}
                  onClick={() => open(work)} title={work.name}>
                  <Thumb work={work} />
                  {editing && <span className={s.tick}>{chosen.includes(work.id) && <CheckOutlined />}</span>}
                  <strong className={s.truncate}>{work.name}</strong>
                </button>
                <div className={s.byline}>
                  <small className={s.truncate}>{[work.type, work.author].filter(Boolean).join(" · ")}</small>
                  {props.allowNotes !== false && note && <FormOutlined title="有私密备注" />}
                  {!editing && <button type="button" className={s.icon} aria-label={"管理收藏 " + work.name}
                    onClick={() => show({ kind: "pick", work })}><EllipsisOutlined /></button>}
                </div>
              </article>)}
            </div>
            {pages > 1 && <footer className={s.pages}>
              <button type="button" disabled={!index} aria-label="上一页" onClick={() => setPage(index - 1)}><LeftOutlined /></button>
              {index + 1} / {pages}
              <button type="button" disabled={index + 1 === pages} aria-label="下一页" onClick={() => setPage(index + 1)}><RightOutlined /></button>
            </footer>}
          </section>
        </div>
      </div>
    </div>
    {modal?.kind === "pick" && <PickerPanel {...props} work={modal.work} showWork onClose={close} />}
    {(modal?.kind === "new" || modal?.kind === "edit") && <FolderEditor {...props} folder={modal.kind === "new" ? undefined : folder}
      onClose={close} onSaved={id => { close(); navigate("f:" + id); }} />}
    {modal?.kind === "batch" && <Organize {...props} action={modal.action} ids={modal.ids} folderId={folder?.id} close={close} done={done} />}
  </section>;
}
