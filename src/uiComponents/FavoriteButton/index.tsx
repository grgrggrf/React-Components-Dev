import { BookFilled, BookOutlined, DownOutlined } from "@ant-design/icons";
import { ratingPaths } from "../../shared/icons/ratingMarks";
import { defaultFolder, type FavoriteWork } from "../../shared/favorites/model";
import { Feedback, theme, type FavoriteOptions } from "../../shared/favorites/Parts";
import type { FavoriteLibrary } from "../../shared/favorites/useFavoriteLibrary";
import s from "../../shared/favorites/favorites.module.css";

export interface FavoriteButtonProps extends Pick<FavoriteOptions, "accent" | "radius" | "theme"> {
  library: FavoriteLibrary;
  work: FavoriteWork;
  icon?: "star" | "heart" | "bookmark";
  showCount?: boolean;
  quick?: boolean;
  expanded?: boolean;
  onChoose?: () => void;
  onLogin?: () => void;
  pickerForm?: string;
}

export function FavoriteButton({ library, work, icon = "star", quick = true, showCount = true, expanded,
  onChoose, onLogin, pickerForm, ...options }: FavoriteButtonProps) {
  const saved = !onLogin && library.data.entries.some(e => e.work.id === work.id);
  const disabled = !onLogin && (library.blocked || (!!work.unavailable && !saved));
  // 选择器展开后，快捷收藏也提交当前勾选和备注，避免覆盖草稿。
  const form = expanded && quick && !saved && !onLogin ? pickerForm : undefined;
  function click() {
    if (onLogin) return onLogin();
    if (onChoose && (saved || !quick)) return onChoose();
    if (saved) library.commit({ type: "remove", ids: [work.id] }, "已取消收藏");
    else library.commit({ type: "set", work, folderIds: [defaultFolder], note: "" }, "已收藏到默认收藏夹", expanded ? onChoose : undefined);
  }
  return <div className={s.root} style={theme(options)}>
    <div className={s.split} data-saved={saved}>
      <button type={form ? "submit" : "button"} form={form} onClick={form ? undefined : click} disabled={disabled} aria-pressed={saved}>
        {icon === "bookmark" ? saved ? <BookFilled /> : <BookOutlined /> :
          <svg width="19" height="19" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} aria-hidden="true"
            stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d={ratingPaths[icon]} /></svg>}
        {saved ? "已收藏" : "收藏"}
        {showCount && work.count !== undefined && <span>{work.count + Number(saved)}</span>}
      </button>
      {onChoose && <button type="button" aria-label="选择收藏夹" aria-expanded={!!expanded}
        onClick={onLogin ?? onChoose} disabled={disabled}><DownOutlined rotate={expanded ? 180 : 0} /></button>}
    </div>
    {!expanded && !onLogin && <Feedback library={library} />}
  </div>;
}
