import { useState } from "react";
import { toggle } from "./catalog";
import { Cards, Chip, Cover, Empty, Icon, Pager, Search, Title, type SceneProps } from "./Parts";
import type { ContentTagFilter, TagRule, TagWork } from "./types";
import { TagEditor } from "./TagEditor";
import s from "./tags.module.css";

const kinds = ["全部", "视频", "小说", "漫画"] as const;
const icons = ["layers", "play", "book-open", "comic-book"] as const;
function initial(rule: TagRule = "any"): ContentTagFilter {
  return { keyword: "", kind: "全部", rule, include: [], exclude: [], sort: "综合排序" };
}
function pick(filter: ContentTagFilter, id: string, exclude: boolean) {
  const other = (ids: string[]) => ids.filter((v) => v !== id);
  return {
    ...filter,
    include: exclude ? other(filter.include) : toggle(filter.include, id),
    exclude: exclude ? toggle(filter.exclude, id) : other(filter.exclude),
  };
}

interface FacetProps extends SceneProps {
  filter: ContentTagFilter;
  change: (f: ContentTagFilter) => void;
}
function Facets({ data, options, catalog, filter, change }: FacetProps) {
  const [exclude, setExclude] = useState(false);
  return (
    <>
      <div className={s.tabs} role="group" aria-label="内容类型">
        {kinds.map((k, i) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter.kind === k}
            onClick={() => change({ ...filter, kind: k })}
          >
            <Icon name={icons[i]} />
            {i ? k : "全部作品"}
          </button>
        ))}
      </div>
      {data.groups.map((group) => {
        const tags = catalog.active.filter((t) => t.group === group);
        if (!tags.length) return null;
        const outside = (id: string) => catalog.byId.get(id)?.group !== group;
        const all = [...filter.include, ...filter.exclude].every(outside);
        return (
          <div key={group} className={s.facet} role="group" aria-label={group}>
            <span>{group}</span>
            <div className={s.row}>
              <Chip
                plain
                checked={all}
                click={() =>
                  change({
                    ...filter,
                    include: filter.include.filter(outside),
                    exclude: filter.exclude.filter(outside),
                  })
                }
              >
                全部
              </Chip>
              {tags.map((t) => {
                const negative = filter.exclude.includes(t.id);
                const parent = t.parentId && catalog.byId.get(t.parentId);
                return (
                  <Chip
                    key={t.id}
                    checked={negative || filter.include.includes(t.id)}
                    exclude={negative}
                    click={() =>
                      change(pick(filter, t.id, negative || (exclude && !filter.include.includes(t.id))))
                    }
                  >
                    {negative && "排除 "}
                    {parent && <small>{parent.name} / </small>}
                    {t.name}
                    {options.showCounts && <small> {catalog.counts.get(t.id) ?? 0}</small>}
                  </Chip>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className={s.tools}>
        <button
          type="button"
          aria-pressed={exclude}
          className={exclude ? s.danger : s.muted}
          onClick={() => setExclude(!exclude)}
        >
          {exclude ? "结束排除" : "排除标签"}
        </button>
        <select
          aria-label="同组筛选方式"
          value={filter.rule}
          onChange={(e) => change({ ...filter, rule: e.target.value === "all" ? "all" : "any" })}
        >
          <option value="any">同组满足任一</option>
          <option value="all">同组全部满足</option>
        </select>
      </div>
    </>
  );
}

interface DetailProps extends SceneProps {
  work: TagWork;
  edit: () => void;
  open: (work: TagWork) => void;
  select: (id: string) => void;
}
function Detail({ work, catalog, data, options, submit, edit, open, select }: DetailProps) {
  const tags = catalog.tagsOf(work.tagIds);
  const [selected, setSelected] = useState("");
  const focus = tags.find((t) => t.id === selected) ?? tags[0];
  const others = focus
    ? catalog.visible.filter((e) => e.work !== work && e.ids.has(focus.id)).map((e) => e.work)
    : [];
  const following = focus && data.following.includes(focus.id);
  const blocked = focus && data.blocked.includes(focus.id);
  return (
    <>
      <Title text="作品详情" icon="book-open">
        {work.editable && !options.readOnly && (
          <button type="button" className={s.secondary} onClick={edit}>
            <Icon name="edit" />
            编辑标签
          </button>
        )}
      </Title>
      <div className={s.hero}>
        <Cover work={work} />
        <div>
          <h2>{work.title}</h2>
          <small>
            {work.author} · {work.kind} · {work.duration}
          </small>
          <p>{work.description}</p>
        </div>
      </div>
      {!focus ? (
        <Empty text="作品还没有标签" />
      ) : (
        <>
          <div className={s.row}>
            {tags.map((t) => (
              <Chip key={t.id} checked={t.id === focus.id} click={() => setSelected(t.id)}>
                # {t.name}
              </Chip>
            ))}
          </div>
          <div className={s.focus}>
            <div>
              <strong>{focus.name}</strong>　
              <small>
                {focus.group} · {catalog.counts.get(focus.id) ?? 0} 部作品
              </small>
              {!!focus.aliases.length && <p>别名　{focus.aliases.join("、")}</p>}
            </div>
            {!options.readOnly && data.role !== "guest" && (
              <div className={s.row}>
                <button
                  type="button"
                  className={s.muted}
                  onClick={() => submit({ type: "block", id: focus.id, value: !blocked })}
                >
                  {blocked ? "取消屏蔽" : "屏蔽"}
                </button>
                <button
                  type="button"
                  className={following ? s.secondary : s.primary}
                  aria-pressed={!!following}
                  onClick={() => submit({ type: "follow", id: focus.id, value: !following })}
                >
                  <Icon name={following ? "check" : "plus"} />
                  {following ? "已关注" : "关注标签"}
                </button>
              </div>
            )}
          </div>
          <div className={s.summary}>
            <h3>同标签作品</h3>
            <button type="button" className={s.link} onClick={() => select(focus.id)}>
              查看全部
              <Icon name="chevron-right" />
            </button>
          </div>
          {others.length ? (
            <Cards catalog={catalog} works={others.slice(0, 3)} open={open} select={select} />
          ) : (
            <Empty text={blocked ? "已屏蔽该标签的作品" : "还没有其他同标签作品"} />
          )}
        </>
      )}
    </>
  );
}

export function Browse(props: SceneProps) {
  const { options, data, catalog, submit } = props;
  const mobile = options.mode === "mobile";
  const [filter, setFilter] = useState(() => initial(options.rule));
  const [draft, setDraft] = useState<ContentTagFilter | null>(() => (mobile ? filter : null));
  const [page, setPage] = useState(0);
  const [stack, setStack] = useState(() =>
    options.mode === "detail" ? [options.workId ?? data.works[1]?.id ?? data.works[0]?.id ?? ""] : [],
  );
  const [editing, setEditing] = useState(false);
  const detail = data.works.find((w) => w.id === stack.at(-1));
  const results = catalog.filter(filter);
  const pages = Math.ceil(results.length / 3);
  const current = Math.max(0, Math.min(page, pages - 1));
  const dirty = filter.keyword || filter.kind !== "全部" || filter.include.length || filter.exclude.length;
  function change(next: ContentTagFilter) {
    setFilter(next);
    setPage(0);
    options.onFilterChange?.(next, catalog.filter(next));
  }
  function select(id: string) {
    if (stack.length) {
      setStack([]);
      change({ ...initial(options.rule), include: [id] });
    } else change(pick(filter, id, false));
  }
  const open = (w: TagWork) => setStack((previous) => [...previous, w.id]);
  const back = () => (editing ? setEditing(false) : setStack(stack.slice(0, -1)));
  if (stack.length && data.works.length)
    return (
      <>
        <button type="button" className={s.muted} onClick={back}>
          <Icon name="arrow-left" />
          {editing || stack.length > 1 ? "返回详情" : "发现作品"}
        </button>
        {!detail ? (
          <Empty text="找不到该作品" />
        ) : editing ? (
          <TagEditor {...props} fixed={detail} />
        ) : (
          <Detail
            key={detail.id}
            {...props}
            work={detail}
            edit={() => setEditing(true)}
            open={open}
            select={select}
          />
        )}
      </>
    );
  if (!data.works.length)
    return (
      <>
        <Title text="发现作品" />
        <Empty text={options.emptyText || "还没有发布的作品"} />
      </>
    );
  if (draft)
    return (
      <div
        className={s.sheet}
        onKeyDown={(e) => {
          if (e.key === "Escape") setDraft(null);
        }}
      >
        <div className={s.backdrop} aria-hidden="true">
          发现作品
          <div>
            {data.works.slice(0, 2).map((w) => (
              <Cover key={w.id} work={w} plain />
            ))}
          </div>
        </div>
        <div className={s.drawer}>
          <div className={s.grip} />
          <Title text="筛选作品" icon="filter">
            <button type="button" onClick={() => setDraft(null)} aria-label="取消筛选">
              <Icon name="close" />
            </button>
          </Title>
          {draft.keyword && <small>搜索「{draft.keyword}」</small>}
          <Facets {...props} filter={draft} change={setDraft} />
          <div className={s.footer}>
            <button type="button" className={s.secondary} onClick={() => setDraft(initial(options.rule))}>
              重置
            </button>
            <button
              type="button"
              className={s.primary}
              onClick={() => {
                change(draft);
                setDraft(null);
              }}
            >
              <span aria-live="polite">查看 {catalog.filter(draft).length} 部作品</span>
            </button>
          </div>
        </div>
      </div>
    );
  const search = <Search value={filter.keyword} change={(keyword) => change({ ...filter, keyword })} />;
  return (
    <>
      <Title text="发现作品">
        {mobile ? (
          <button type="button" className={s.secondary} onClick={() => setDraft(filter)}>
            <Icon name="filter" />
            筛选
          </button>
        ) : (
          search
        )}
      </Title>
      {mobile ? (
        <div className={s.row}>
          {search}
          {filter.kind !== "全部" && (
            <button type="button" onClick={() => change({ ...filter, kind: "全部" })}>
              {filter.kind} ×
            </button>
          )}
          {catalog.tagsOf([...filter.include, ...filter.exclude]).map((t) => (
            <Chip
              key={t.id}
              exclude={filter.exclude.includes(t.id)}
              checked
              click={() => change(pick(filter, t.id, filter.exclude.includes(t.id)))}
            >
              {filter.exclude.includes(t.id) ? "排除 " : ""}
              {t.name}
            </Chip>
          ))}
        </div>
      ) : (
        <Facets {...props} filter={filter} change={change} />
      )}
      {!!(data.following.length || data.blocked.length) && (
        <div className={s.row}>
          {catalog.tagsOf(data.following).map((t) => (
            <button key={t.id} className={s.link} type="button" onClick={() => select(t.id)}>
              已关注 · {t.name}
            </button>
          ))}
          {catalog.tagsOf(data.blocked).map((t) => (
            <button
              key={t.id}
              type="button"
              className={s.danger}
              disabled={options.readOnly}
              onClick={() => submit({ type: "block", id: t.id, value: false })}
            >
              解除屏蔽 · {t.name}
            </button>
          ))}
        </div>
      )}
      <div className={s.summary}>
        <strong aria-live="polite">
          共 <em>{results.length}</em> 部作品
        </strong>
        <div className={s.row}>
          {!!dirty && (
            <button className={s.muted} type="button" onClick={() => change(initial(options.rule))}>
              <Icon name="refresh" />
              重置
            </button>
          )}
          <select
            value={filter.sort}
            aria-label="作品排序"
            onChange={(e) => change({ ...filter, sort: e.target.value as ContentTagFilter["sort"] })}
          >
            <option>综合排序</option>
            <option>最近更新</option>
            <option>热度最高</option>
          </select>
        </div>
      </div>
      {results.length ? (
        <>
          <Cards
            catalog={catalog}
            works={results.slice(current * 3, current * 3 + 3)}
            open={open}
            select={select}
          />
          <Pager page={current} pages={pages} change={setPage} />
        </>
      ) : (
        <Empty text={dirty ? "没有匹配的作品" : "当前作品均已屏蔽"}>
          {dirty ? (
            <button type="button" className={s.secondary} onClick={() => change(initial(options.rule))}>
              清空筛选
            </button>
          ) : (
            <small>解除标签屏蔽后可以重新查看。</small>
          )}
        </Empty>
      )}
    </>
  );
}
