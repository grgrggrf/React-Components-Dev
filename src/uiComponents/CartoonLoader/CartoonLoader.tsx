import { LoaderGlyph } from "../../shared/loader/LoaderGlyph";
import type { CartoonLoaderProps } from "./CartoonLoader.types";
import styles from "./CartoonLoader.module.css";

export function CartoonLoader({
  loading = true, status = "normal", children, overlayColor = "rgba(255, 255, 255, 0.9)", ...appearance
}: CartoonLoaderProps) {
  const icon = <LoaderGlyph {...appearance} status={status} />;
  if (children === undefined || children === null) return loading ? icon : null;
  const blocked = loading && status === "loading";

  // 内容始终挂载在同一位置，加载结束不会丢失表单输入或组件内部状态。
  // inert 同时禁止点击和键盘聚焦；遮罩拦截事件，避免冒泡触发祖先点击行为。
  return (
    <div className={styles.boundary} data-blocked={blocked}>
      <div className={styles.content} inert={blocked} aria-busy={blocked}>
        {children}
      </div>
      {blocked ? (
        <div
          className={styles.overlay}
          style={{ background: overlayColor }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onKeyDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {icon}
        </div>
      ) : loading ? (
        <div className={styles.inlineStatus}>{icon}</div>
      ) : null}
    </div>
  );
}
