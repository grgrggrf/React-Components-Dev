import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { CloseOutlined, CheckOutlined, LoadingOutlined, SearchOutlined, FolderOpenOutlined, LockOutlined, GlobalOutlined } from "@ant-design/icons";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import type { FavoriteLibrary } from "./useFavoriteLibrary";
import { favoriteFolderStats, type FavoriteFolder, type FavoriteWork, type FavoriteData } from "./model";
import s from "./favorites.module.css";

export interface FavoriteOptions {
  accent?: string;
  radius?: number;
  showCovers?: boolean;
  allowPublic?: boolean;
  allowNotes?: boolean;
  compact?: boolean;
  theme?: "auto" | "light" | "dark";
}

export function theme({ accent, radius, compact, theme: mode }: FavoriteOptions): CSSProperties {
  const color = accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#2367e9";
  const [r,g,b] = [1,3,5].map(i => parseInt(color.slice(i, i + 2), 16));
  return {
    ...(mode && mode !== "auto" ? {
      colorScheme: mode, "--app-surface": "light-dark(#fff,#191e28)", "--app-text": "light-dark(#172237,#f2f6fc)",
      "--app-secondary": "light-dark(#606d81,#adbacd)", "--app-border": "light-dark(#e5eaf1,#323c4e)",
      "--app-page": "light-dark(#f5f7fa,#242c39)",
    } : {}),
    "--fv-accent": color, "--fv-on": .299*r + .587*g + .114*b > 155 ? "#101f31" : "#fff",
    "--fv-radius": clampFinite(radius, 6, 26, 16) + "px", "--fv-pad": compact ? "10px" : "18px",
  } as CSSProperties;
}

export function Search({ value, change, label }: { value: string; change: (value: string) => void; label: string }) {
  return <label className={s.search}><SearchOutlined />
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={e => change(e.target.value)}
      onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.preventDefault(); }} />
  </label>;
}

export function Feedback({ library: lib }: { library: FavoriteLibrary }) {
  if (lib.loading || lib.saving) return <div className={s.message} role="status"><LoadingOutlined />
    {lib.loading ? "正在同步收藏夹…" : "正在处理…"}</div>;
  if (lib.loadError || lib.error) return <div className={s.error} role="alert">
    <span>{lib.loadError || lib.error} {lib.verify && "提交结果待确认，请先核对。"}</span>
    <button type="button" onClick={lib.retry}>{lib.verify ? "核对结果" : lib.conflict ? "重新加载" : "重试"}</button>
    {lib.error && !lib.verify && !lib.conflict && <button type="button" onClick={lib.dismiss}>返回编辑</button>}
  </div>;
  if (!lib.success) return null;
  return <div className={s.message} role="status"><CheckOutlined />{lib.success.message}
    {lib.success.undo && <button type="button" onClick={lib.undo}>撤销</button>}
    <button type="button" aria-label="关闭消息" onClick={lib.dismiss}><CloseOutlined /></button>
  </div>;
}

export function Sheet({ title, onClose, children, inline = false, locked = false }: {
  title: string; onClose: () => void; children: ReactNode; inline?: boolean; locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || inline) return;
    dialog.showModal();
    return () => dialog.close();
  }, [inline]);
  const body = <div className={s.sheet}>
    <header className={s.row}><h3 className={s.grow}>{title}</h3>
      <button type="button" className={s.icon} aria-label="关闭" disabled={locked} onClick={onClose}><CloseOutlined /></button>
    </header>{children}</div>;
  return inline ? <section aria-label={title}>{body}</section> :
    <dialog ref={ref} className={s.dialog} aria-label={title}
      onCancel={e => { e.preventDefault(); if (!locked) onClose(); }}
      onClick={e => { if (!locked && e.target === e.currentTarget) onClose(); }}>{body}</dialog>;
}

export function FolderIcon({ folder, cover }: { folder: FavoriteFolder; cover?: string }) {
  return <span className={s.folderIcon} aria-hidden="true" style={{ "--folder": folder.color } as CSSProperties}>
    {cover && <img alt="" src={cover} loading="lazy" />}</span>;
}

export function Thumb({ work }: { work: FavoriteWork }) {
  return <span className={s.art}>
    {work.cover ? <img key={work.cover} alt="" loading="lazy" src={work.cover} onError={e => { e.currentTarget.hidden = true; }} /> : <FolderOpenOutlined />}
    {work.unavailable ? <span className={s.unavailable}>{work.unavailable}</span> : work.meta && <small>{work.meta}</small>}
  </span>;
}

export function Folders({ data, selected, onSelect, exclude, covers = true, query, search }: {
  data: FavoriteData; selected: string[]; onSelect: (id: string) => void; exclude?: string; covers?: boolean;
  query: string; search: (value: string) => void;
}) {
  const stats = useMemo(() => favoriteFolderStats(data), [data]);
  const list = data.folders.filter(f => f.id !== exclude && f.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <Search label="搜索收藏夹" value={query} change={search} />
    <div className={s.folders}>
      {list.map(f => {
        const info = stats.get(f.id);
        const checked = selected.includes(f.id);
        return <button key={f.id} type="button" className={s.folder} aria-pressed={checked} onClick={() => onSelect(f.id)}>
          {covers && <FolderIcon folder={f} cover={info?.cover} />}
          <span className={s.grow}><strong>{f.name}</strong>
            <small>{f.public ? <><GlobalOutlined /> 公开</> : <><LockOutlined /> 仅自己可见</>} · {info?.count ?? 0} 项</small></span>
          <span className={s.tick}>{checked && <CheckOutlined />}</span>
        </button>;
      })}
      {!list.length && <p className={s.hint}>{query ? "未找到匹配的收藏夹" : "暂无其他收藏夹"}</p>}
    </div>
  </>;
}

export function toggle(ids: string[], key: string) {
  return ids.includes(key) ? ids.filter(id => id !== key) : [...ids, key];
}
