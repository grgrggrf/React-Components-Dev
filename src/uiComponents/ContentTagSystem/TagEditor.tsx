import { useState } from "react";
import { normalize, toggle, validateFields } from "./catalog";
import { Chip, Cover, Empty, Icon, Title, type SceneProps } from "./Parts";
import type { ContentTag, TagWork } from "./types";
import s from "./tags.module.css";

export function TagEditor({ data, options, catalog, submit, fixed }: SceneProps & { fixed?: TagWork }) {
  const [selected, setSelected] = useState(options.workId ?? data.works[0]?.id);
  const [drafts, setDrafts] = useState(new Map<string, string[]>());
  const [term, setTerm] = useState("");
  const [group, setGroup] = useState(data.groups[0]);
  const [warning, setWarning] = useState("");
  const work = fixed ?? data.works.find((w) => w.id === selected);
  if (!work)
    return <Empty text={data.works.length ? "找不到该作品" : options.emptyText || "还没有可编辑的作品"} />;
  const writable = work.editable && !options.readOnly;
  const ids = drafts.get(work.id) ?? catalog.tagsOf(work.tagIds).map((t) => t.id);
  const limit = options.maxTags ?? 8;
  const matches = catalog.searchTags(term).filter((t) => t.status === "active");
  const name = term.replace(/^#/, "").trim();
  const fields = { name, group, aliases: [] };
  const duplicate = validateFields(data.tags, fields);
  const suggest = writable && options.allowCreate !== false && name && !!group;
  const set = (next: string[]) => {
    setDrafts(new Map(drafts).set(work.id, next));
    setTerm("");
    setWarning("");
  };
  function choose(id: string) {
    if (!ids.includes(id) && ids.length >= limit) {
      setWarning("最多可选 " + limit + " 个标签。");
      return;
    }
    set(toggle(ids, id));
  }
  function row(title: string, tags: ContentTag[]) {
    return (
      tags.length > 0 && (
        <div key={title} className={s.facet}>
          <span>{title}</span>
          <div className={s.row}>
            {tags.map((t) => (
              <Chip key={t.id} checked={ids.includes(t.id)} disabled={!writable} click={() => choose(t.id)}>
                {t.name}
              </Chip>
            ))}
          </div>
        </div>
      )
    );
  }
  const popular = [...catalog.active].sort(
    (a, b) => (catalog.counts.get(b.id) ?? 0) - (catalog.counts.get(a.id) ?? 0),
  );
  const over = ids.length > limit;
  function restore() {
    if (!work) return;
    const next = new Map(drafts);
    next.delete(work.id);
    setDrafts(next);
    setTerm("");
    setWarning("");
  }
  return (
    <>
      <Title text="编辑作品标签">
        <small>创作中心</small>
      </Title>
      <div className={s.item}>
        <Cover work={work} plain />
        <div>
          <h3>{work.title}</h3>
          <small>
            {work.kind} · {work.author}
          </small>
        </div>
        {!fixed && (
          <select
            aria-label="切换编辑作品"
            value={work.id}
            onChange={(e) => {
              setSelected(e.target.value);
              setTerm("");
              setWarning("");
            }}
          >
            {data.works.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className={s.spread}>
        <h3>
          作品标签　
          <small>
            {ids.length} / {limit}
          </small>
        </h3>
        {writable && (
          <button type="button" className={s.muted} disabled={!ids.length} onClick={() => set([])}>
            清空
          </button>
        )}
      </div>
      <div className={s.edit}>
        {catalog.tagsOf(ids).map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={!writable}
            aria-label={"移除" + t.name}
            onClick={() => choose(t.id)}
          >
            {t.name}
            <Icon name="close" size={13} />
          </button>
        ))}
        {writable ? (
          <input
            aria-label="搜索或输入标签"
            placeholder="输入标签、别名或拼音"
            value={term}
            maxLength={64}
            onChange={(e) => {
              setTerm(e.target.value);
              setWarning("");
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
              if (e.key === "Backspace" && !term && ids.length && !e.repeat) choose(ids[ids.length - 1]);
              if (e.key !== "Enter") return;
              e.preventDefault();
              const hit = matches[0];
              if (!name || !hit) return;
              if (ids.includes(hit.id)) {
                setWarning("已添加「" + hit.name + "」。");
                return;
              }
              choose(hit.id);
            }}
          />
        ) : (
          <small>当前账号只可查看。</small>
        )}
      </div>
      {over || warning ? (
        <p role="alert" className={s.danger}>
          {over ? "请移除 " + (ids.length - limit) + " 个标签。" : warning}
        </p>
      ) : (
        writable && <small>回车添加匹配项，输入框为空时按退格键移除末项。</small>
      )}
      <h3 className={s.subtitle}>{name ? "匹配标签" : "标签库"}</h3>
      {data.groups.map((g) =>
        row(
          g,
          matches.filter((t) => t.group === g),
        ),
      )}
      {!matches.length && <p>{name ? "没有匹配的标签" : "暂无可用标签"}</p>}
      {suggest && !duplicate && (
        <div className={s.focus}>
          <strong>申请「{name}」</strong>
          <div className={s.row}>
            <select aria-label="申请标签分组" value={group} onChange={(e) => setGroup(e.target.value)}>
              {data.groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <button
              type="button"
              className={s.secondary}
              onClick={() => submit({ type: "suggest", fields }, () => setTerm(""))}
            >
              提交审核
            </button>
          </div>
        </div>
      )}
      {suggest &&
        duplicate &&
        (!matches.length || !matches.some((t) => normalize(t.name) === normalize(name))) && (
          <small>{duplicate}</small>
        )}
      {!name && !!catalog.active.length && (
        <details className={s.recommend}>
          <summary>最近使用、热门与推荐</summary>
          {row("最近", catalog.tagsOf(data.recent).slice(0, 6))}
          {row("热门", popular.slice(0, 6))}
          {row(
            "推荐",
            catalog.tagsOf(data.recommended).filter((t) => !data.blocked.includes(t.id)),
          )}
        </details>
      )}
      {writable && (
        <div className={s.footer}>
          <button type="button" className={s.secondary} onClick={restore}>
            还原
          </button>
          <button
            type="button"
            className={s.primary}
            disabled={over}
            onClick={() => submit({ type: "assign", workId: work.id, tagIds: ids }, restore)}
          >
            <Icon name="check" />
            保存标签
          </button>
        </div>
      )}
    </>
  );
}
