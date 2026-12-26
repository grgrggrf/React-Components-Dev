import { createRecordId } from "../../shared/records/createRecordId";
import { useState } from "react";
import { Panel, type EditableProps } from "../../shared/records/Panel";
import { useRecordScopeKey } from "../../shared/records/useRecordScopeKey";
import styles from "./Favorites.module.css";
import { Library, type FavoriteLibraryProps } from "./Library";

export type { FavoriteLibraryProps } from "./Library";

export interface FavoritesItem {
  id: string;
  name: string;
  group: string;
}
export interface FavoritesProps extends EditableProps<FavoritesItem> {
  batch?: boolean;
  groupName?: string;
}
export function Favorites(props: FavoritesProps | FavoriteLibraryProps) {
  return "library" in props ? <Library {...props} /> : <LegacyFavorites {...props} />;
}

function LegacyFavorites(props: FavoritesProps) {
  return <LegacyFavoritesView key={useRecordScopeKey(props)} {...props} />;
}

function LegacyFavoritesView(props: FavoritesProps) {
  const {
    batch = true,
    groupName = "默认收藏",
    emptyText = "还没有收藏任何内容，遇到喜欢的内容就收藏起来吧！",
  } = props;
  const [query, search] = useState("");
  const [name, input] = useState("");
  const [group, change] = useState("");
  const [selected, select] = useState<string[]>([]);
  const [filter, pick] = useState("");
  return (
    <Panel<FavoritesItem>
      {...props}
      emptyText={emptyText}
      validate={(item) => typeof item.name === "string" && typeof item.group === "string"}
      allowEmpty
    >
      {({ rows, commit }) => {
        const target = group.trim() || groupName;
        const filtered = rows.filter((r) => (!filter || filter === r.group) && r.name.includes(query));
        const chosen = filtered.filter((r) => selected.includes(r.id));
        function clear() {
          select([]);
          pick("");
          search("");
        }
        return (
          <>
            <div className={`rc-row ${styles.fields}`}>
              <input placeholder="收藏名称" value={name} onChange={(e) => input(e.target.value)} />
              <input
                placeholder={groupName}
                aria-label="目标分组"
                value={group}
                onChange={(e) => change(e.target.value)}
              />
              <button
                type="button"
                className="rc-primary"
                disabled={!name.trim()}
                onClick={() =>
                  commit([{ name: name.trim(), group: target, id: createRecordId() }, ...rows], () => {
                    input("");
                    clear();
                  })
                }
              >
                添加收藏
              </button>
            </div>
            {!!rows.length && (
              <div className={`rc-row ${styles.fields}`}>
                <input aria-label="搜索收藏" placeholder="搜索收藏" value={query} onChange={(e) => search(e.target.value)} />
                <select aria-label="筛选分组" value={filter} onChange={(e) => pick(e.target.value)}>
                  <option value="">全部分组</option>
                  {[...new Set(rows.map((r) => r.group))].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
                {batch && !!chosen.length && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        commit(
                          rows.map((r) => (chosen.includes(r) ? { ...r, group: target } : r)),
                          clear,
                        )
                      }
                    >
                      移至「{target}」
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        commit(
                          rows.filter((r) => !chosen.includes(r)),
                          clear,
                        )
                      }
                    >
                      批量取消 {chosen.length} 项
                    </button>
                  </>
                )}
              </div>
            )}
            {!filtered.length && !!rows.length && "未找到匹配的收藏"}
            {filtered.map((r) => (
              <div key={r.id} className="rc-box rc-row">
                {batch && (
                  <input
                    type="checkbox"
                    aria-label={r.name}
                    checked={selected.includes(r.id)}
                    onChange={(e) =>
                      select(e.target.checked ? [...selected, r.id] : selected.filter((id) => id !== r.id))
                    }
                  />
                )}
                <span className="rc-tag">{r.group}</span>
                <strong style={{ flex: "1 1 120px" }}>{r.name}</strong>
                <button
                  type="button"
                  onClick={() =>
                    commit(
                      rows.filter((v) => v !== r),
                      clear,
                    )
                  }
                >
                  取消收藏
                </button>
              </div>
            ))}
          </>
        );
      }}
    </Panel>
  );
}
