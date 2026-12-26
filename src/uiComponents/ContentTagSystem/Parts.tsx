import { Tag } from "antd";
import { useState, type ReactNode } from "react";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import type { CommonIconName } from "../../shared/icons/commonIconCatalog";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import type { Catalog } from "./catalog";
import type { ContentTagData, ContentTagSystemProps, TagSubmit, TagWork } from "./types";
import forest from "./art/forest.svg";
import ship from "./art/ship.svg";
import tower from "./art/tower.svg";
import fruit from "./art/fruit.svg";
import s from "./tags.module.css";

const artwork = { forest, ship, tower, fruit };
const media = { 视频: "play", 小说: "book-open", 漫画: "comic-book" } as const;

export interface SceneProps {
  data: ContentTagData;
  catalog: Catalog;
  options: ContentTagSystemProps;
  submit: TagSubmit;
}
export function Icon({ name, size = 16 }: { name: CommonIconName; size?: number }) {
  return <IconGlyph name={name} size={size} color="currentColor" />;
}
export function Title({
  text,
  icon = "tag",
  children,
}: {
  text: string;
  icon?: CommonIconName;
  children?: ReactNode;
}) {
  return (
    <div className={s.header}>
      <h2>
        <span className={s.logo}>
          <Icon name={icon} size={21} />
        </span>
        {text}
      </h2>
      {children}
    </div>
  );
}
export function Search({
  value,
  change,
  placeholder = "搜索作品、标签或拼音",
}: {
  value: string;
  change: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className={s.search}>
      <Icon name="search" />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        maxLength={80}
        onChange={(event) => change(event.target.value)}
      />
      {value && (
        <button type="button" aria-label="清空搜索" onClick={() => change("")}>
          <Icon name="close" />
        </button>
      )}
    </div>
  );
}
export function Chip({
  checked,
  click,
  children,
  plain,
  disabled,
  exclude,
}: {
  checked: boolean;
  click: () => void;
  children: ReactNode;
  plain?: boolean;
  disabled?: boolean;
  exclude?: boolean;
}) {
  return (
    <Tag.CheckableTag
      className={[s.chip, plain ? s.plain : "", exclude ? s.exclude : ""].join(" ")}
      checked={checked}
      onChange={click}
      disabled={disabled}
      onKeyDown={(e) => {
        if (!disabled && !e.repeat && e.key === "Enter") {
          e.preventDefault();
          click();
        }
      }}
    >
      {checked && !plain && <Icon name={exclude ? "close" : "check"} size={14} />}
      {children}
    </Tag.CheckableTag>
  );
}
export function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className={s.empty} role="status">
      <Icon name="tag" size={30} />
      <strong>{text}</strong>
      {children}
    </div>
  );
}
export function Cover({ work, plain }: { work: TagWork; plain?: boolean }) {
  const url = resolveHttpUrl(work.cover) ?? (work.art && artwork[work.art]);
  const [failed, setFailed] = useState<string>();
  return (
    <span className={s.cover}>
      {url && failed !== url ? (
        <img
          src={url}
          style={{ filter: "hue-rotate(" + (work.hue ?? 0) + "deg)" }}
          alt=""
          onError={() => setFailed(url)}
        />
      ) : (
        <Icon name={media[work.kind]} size={28} />
      )}
      {!plain && (
        <span className={s.caption}>
          <span>
            <Icon name={media[work.kind]} size={14} />
            {work.kind}
          </span>
          <span>{work.duration}</span>
        </span>
      )}
    </span>
  );
}
export function Cards({
  works,
  catalog,
  open,
  select,
}: {
  works: TagWork[];
  catalog: Catalog;
  open: (w: TagWork) => void;
  select: (id: string) => void;
}) {
  return (
    <div className={s.cards}>
      {works.map((w) => (
        <article key={w.id} className={s.card}>
          <button type="button" className={s.open} aria-label={"查看" + w.title} onClick={() => open(w)}>
            <Cover work={w} />
            <strong>{w.title}</strong>
          </button>
          <div className={s.mini}>
            {catalog
              .tagsOf(w.tagIds)
              .slice(0, 3)
              .map((t) => (
                <button key={t.id} type="button" onClick={() => select(t.id)}>
                  {t.name}
                </button>
              ))}
          </div>
        </article>
      ))}
    </div>
  );
}
export function Pager({ page, pages, change }: { page: number; pages: number; change: (page: number) => void }) {
  return (
    pages > 1 && (
      <div className={s.pager}>
        <button type="button" aria-label="上一页" disabled={!page} onClick={() => change(page - 1)}>
          <Icon name="chevron-left" />
        </button>
        <span>
          {page + 1} / {pages}
        </span>
        <button type="button" aria-label="下一页" disabled={page + 1 >= pages} onClick={() => change(page + 1)}>
          <Icon name="chevron-right" />
        </button>
      </div>
    )
  );
}
