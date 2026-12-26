import { useMemo, useState, type CSSProperties } from "react";
import { Spin } from "antd";
import { clampFinite } from "../../utils/clampFinite/clampFinite";
import { buildCatalog } from "./catalog";
import { createContentTagMock } from "./mock";
import { useTags } from "./useTags";
import { Browse } from "./Browse";
import { TagEditor } from "./TagEditor";
import { TagManager } from "./TagManager";
import type { ContentTagSource, ContentTagSystemProps } from "./types";
import s from "./tags.module.css";

function styleFor(props: ContentTagSystemProps) {
  const accent = props.accent && /^#[0-9a-f]{6}$/i.test(props.accent) ? props.accent : "#1669ef";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
  return {
    "--ct-accent": accent,
    "--ct-on": 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#112235" : "#fff",
    "--ct-radius": clampFinite(props.radius, 0, 24, 9) + "px",
    "--ct-gap": clampFinite(props.gap, 4, 16, 8) + "px",
    "--ct-font": clampFinite(props.fontSize, 12, 18, 13) + "px",
  } as CSSProperties;
}

export function ContentTagSystem(props: ContentTagSystemProps) {
  const source = useMemo(() => props.source ?? createContentTagMock(), [props.source]);
  // 换账号时立即销毁上一个数据源的缓存、草稿和待核对操作。
  const [session, setSession] = useState({ source, version: 0 });
  if (session.source !== source) setSession({ source, version: session.version + 1 });
  return <Session key={session.version} options={props} source={source} />;
}

function Session({ options, source }: { options: ContentTagSystemProps; source: ContentTagSource }) {
  const state = useTags(source, options);
  const { data, submit, busy, pending, error, message } = state;
  const catalog = useMemo(() => data && buildCatalog(data), [data]);
  const mode = options.mode ?? "discover";
  const settings = { ...options, maxTags: Math.floor(clampFinite(options.maxTags, 1, 32, 8)) };
  const scene = data && catalog && { options: settings, data, submit, catalog };
  return (
    <section
      className={s.root}
      style={styleFor(options)}
      data-theme={options.theme ?? "auto"}
      data-mobile={mode === "mobile"}
      aria-label="内容标签系统"
      aria-busy={busy}
    >
      <div className={s.box}>
        {busy && (
          <div className={s.notice} role="status">
            <Spin size="small" />
            {data ? "正在处理…" : "正在加载标签…"}
          </div>
        )}
        {!busy && (error || message) && (
          <div className={s.notice} role={error ? "alert" : "status"}>
            <span className={error ? s.danger : s.active}>{error || message}</span>
            {pending ? (
              <button className={s.secondary} type="button" onClick={state.retry}>
                {pending.verify ? "核对结果" : "重试提交"}
              </button>
            ) : (
              error && (
                <button className={s.secondary} type="button" onClick={state.reload}>
                  {data ? "刷新数据" : "重新加载"}
                </button>
              )
            )}
            {data && !pending?.verify && (
              <button type="button" onClick={state.dismiss}>
                {pending ? "取消重试" : "关闭"}
              </button>
            )}
          </div>
        )}
        {scene && (
          <div
            key={JSON.stringify([
              mode,
              options.workId,
              mode === "discover" || mode === "mobile" ? options.rule : undefined,
            ])}
            inert={busy || !!pending}
          >
            {mode === "manage" ? (
              <TagManager {...scene} />
            ) : mode === "editor" ? (
              <TagEditor {...scene} />
            ) : (
              <Browse {...scene} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
