import { useState } from "react";
import { validateFields } from "./catalog";
import { Empty, Icon, Pager, Search, Title, type SceneProps } from "./Parts";
import type { ContentTag, TagFields } from "./types";
import s from "./tags.module.css";

const labels = { active: "已启用", pending: "待审核", disabled: "已停用", rejected: "已驳回" };
const statuses = ["all", "pending", "active", "disabled", "rejected"] as const;
type Form = { kind: "edit"; tag?: ContentTag } | { kind: "merge" | "disable" | "reject"; tag: ContentTag };
type FormProps = SceneProps & { form: Form; cancel: () => void; finish: () => void };

function ManagementForm({ form, data, catalog, submit, cancel, finish }: FormProps) {
  const { tag, kind } = form;
  const [name, setName] = useState(tag?.name ?? "");
  const [aliases, setAliases] = useState(tag?.aliases.join("、") ?? "");
  const [group, setGroup] = useState(tag?.group ?? data.groups[0]);
  const [parent, setParent] = useState(tag?.parentId ?? "");
  const [error, setError] = useState("");
  const candidates = catalog.active.filter((t) => t.group === group && t.id !== tag?.id);
  const [target, setTarget] = useState(candidates[0]?.id ?? "");
  const title =
    kind === "edit"
      ? tag
        ? "编辑标签"
        : "新建标签"
      : kind === "merge"
        ? "合并标签"
        : kind === "reject"
          ? "驳回申请"
          : "停用标签";
  const count = data.works.filter((w) => tag && w.tagIds.includes(tag.id)).length;
  const after = data.works.filter((w) => tag && (w.tagIds.includes(tag.id) || w.tagIds.includes(target))).length;
  function save() {
    if (form.kind === "edit") {
      const fields: TagFields = {
        name: name.trim(),
        group,
        parentId: parent || undefined,
        aliases: aliases
          .split(/[,，、]/u)
          .map((a) => a.trim())
          .filter(Boolean),
      };
      const issue = validateFields(data.tags, fields, tag?.id);
      if (issue) {
        setError(issue);
        return;
      }
      submit({ type: "upsert", id: tag?.id, fields }, finish);
    } else if (form.kind === "merge") {
      submit({ type: "merge", id: form.tag.id, targetId: target }, finish);
    } else
      submit(
        { type: "status", id: form.tag.id, status: form.kind === "reject" ? "rejected" : "disabled" },
        finish,
      );
  }
  return (
    <div
      className={s.form}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
    >
      <Title text={title}>
        <button type="button" aria-label="关闭" onClick={cancel}>
          <Icon name="close" />
        </button>
      </Title>
      {kind === "edit" ? (
        <>
          <label>
            标签名称
            <input
              value={name}
              maxLength={32}
              placeholder="输入 1 至 16 个字"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            所属分组
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setParent("");
              }}
            >
              {data.groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            上级标签
            <select value={parent} onChange={(e) => setParent(e.target.value)}>
              <option value="">无上级</option>
              {candidates.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            别名
            <input value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="多个别名用顿号分隔" />
          </label>
          <small>名称和别名不能重复。{tag && "修改将影响 " + count + " 部作品。"}</small>
        </>
      ) : (
        <>
          <h3>
            「{tag?.name}」 · {count} 部关联作品
          </h3>
          {kind === "merge" ? (
            candidates.length ? (
              <>
                <label>
                  合并到
                  <select value={target} onChange={(e) => setTarget(e.target.value)}>
                    {candidates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p>合并后共关联 {after} 部作品。原名称保留为别名，下级标签移到目标标签下。此操作无法撤销。</p>
              </>
            ) : (
              <p>同一分组中没有其他可合并的标签。</p>
            )
          ) : (
            <p>
              {kind === "disable"
                ? "前台将隐藏此标签，重新启用后恢复关联。"
                : "驳回后不会对外展示，管理员可重新启用。"}
            </p>
          )}
        </>
      )}
      {error && (
        <p className={s.danger} role="alert">
          {error}
        </p>
      )}
      <div className={s.footer}>
        <button type="button" className={s.secondary} onClick={cancel}>
          取消
        </button>
        <button type="button" className={s.primary} disabled={kind === "merge" && !target} onClick={save}>
          {kind === "edit" ? "保存标签" : "确认" + title.slice(0, 2)}
        </button>
      </div>
    </div>
  );
}

export function TagManager(props: SceneProps) {
  const { data, options, catalog, submit } = props;
  const [term, setTerm] = useState("");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState<(typeof statuses)[number]>("all");
  const [form, setForm] = useState<Form>();
  const [page, setPage] = useState(0);
  const admin = data.role === "admin" && !options.readOnly;
  if (data.role !== "admin" && data.role !== "moderator") return <Empty text="当前账号没有标签管理权限" />;
  const pool = catalog.searchTags(term).filter((t) => !group || group === t.group);
  const rows = pool.filter((t) => status === "all" || status === t.status);
  const pages = Math.ceil(rows.length / 6);
  const current = Math.max(0, Math.min(page, pages - 1));
  function reset() {
    setTerm("");
    setGroup("");
    setStatus("all");
    setPage(0);
  }
  if (form && !options.readOnly)
    return (
      <ManagementForm
        {...props}
        form={form}
        cancel={() => setForm(undefined)}
        finish={() => {
          if (!form.tag) reset();
          setForm(undefined);
        }}
      />
    );
  return (
    <>
      <Title text="标签管理">
        {admin && data.groups.length > 0 ? (
          <button type="button" className={s.primary} onClick={() => setForm({ kind: "edit" })}>
            <Icon name="plus" />
            新建标签
          </button>
        ) : (
          <small>{options.readOnly ? "只读" : data.role === "moderator" ? "审核员" : "请先配置分组"}</small>
        )}
      </Title>
      <div className={s.tabs} role="group" aria-label="标签状态">
        {statuses.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === status}
            onClick={() => {
              setStatus(v);
              setPage(0);
            }}
          >
            {v === "all" ? "全部" : labels[v]}{" "}
            <small>{pool.filter((t) => v === "all" || t.status === v).length}</small>
          </button>
        ))}
      </div>
      <div className={s.spread}>
        <Search
          placeholder="搜索标签、拼音或别名"
          value={term}
          change={(v) => {
            setTerm(v);
            setPage(0);
          }}
        />
        <select
          aria-label="标签分组"
          value={group}
          onChange={(e) => {
            setGroup(e.target.value);
            setPage(0);
          }}
        >
          <option value="">全部分组</option>
          {data.groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      {!rows.length ? (
        <Empty text={data.tags.length ? "没有符合条件的标签" : "标签库暂时为空"}>
          {!!data.tags.length && (
            <button type="button" className={s.secondary} onClick={reset}>
              查看全部
            </button>
          )}
        </Empty>
      ) : (
        <div className={s.table}>
          <div className={s.tr}>
            <span>名称 / 别名</span>
            <span>分组</span>
            <span>关联作品</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {rows.slice(current * 6, current * 6 + 6).map((t) => (
            <div className={s.tr} key={t.id}>
              <div>
                <strong>{t.name}</strong>
                <small>{t.aliases.join("、") || "—"}</small>
              </div>
              <span>{t.group}</span>
              <span>{data.works.filter((w) => w.tagIds.includes(t.id)).length} 部</span>
              <span className={s[t.status]}>● {labels[t.status]}</span>
              <div className={s.row}>
                {admin && (
                  <button type="button" onClick={() => setForm({ kind: "edit", tag: t })}>
                    编辑
                  </button>
                )}
                {!options.readOnly && t.status === "pending" ? (
                  <>
                    <button type="button" onClick={() => submit({ type: "status", id: t.id, status: "active" })}>
                      通过
                    </button>
                    <button type="button" className={s.danger} onClick={() => setForm({ kind: "reject", tag: t })}>
                      驳回
                    </button>
                  </>
                ) : !admin ? (
                  <small>只读</small>
                ) : t.status === "active" ? (
                  <>
                    <button type="button" onClick={() => setForm({ kind: "merge", tag: t })}>
                      合并
                    </button>
                    <button
                      type="button"
                      className={s.danger}
                      onClick={() => setForm({ kind: "disable", tag: t })}
                    >
                      停用
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => submit({ type: "status", id: t.id, status: "active" })}>
                    启用
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pager page={current} pages={pages} change={setPage} />
      <details className={s.recommend}>
        <summary>操作记录</summary>
        {!data.log.length && <p>暂无标签操作记录</p>}
        {data.log.map((event, i) => (
          <p key={i}>
            {event.description}　<small>{new Date(event.time).toLocaleString()}</small>
          </p>
        ))}
      </details>
    </>
  );
}
