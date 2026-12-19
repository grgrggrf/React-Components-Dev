import { useState } from "react";
import type { CSSProperties } from "react";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { LazyPagination } from "../../uiComponents/Pagination/LazyPagination";
import { Pagination, type PaginationProps } from "../../uiComponents/Pagination/Pagination";
import { delay } from "../../utils/delay/delay";

const groups = [
  ["视觉规范", "品牌色与中性色", "图标绘制网格", "字号与行高", "暗色模式配色", "界面圆角", "间距与对齐"],
  ["交互设计", "搜索建议", "键盘导航", "空状态文案", "列表多选", "表单错误提示", "触屏手势"],
  ["组件文档", "导航菜单", "日期选择器", "消息提示", "文件上传", "分页器", "时间轴"],
  ["交付指南", "标注与切图", "版本记录", "多端适配", "命名约定", "验收清单", "资源归档"],
];
const samples = Array.from({ length: 24 }, (_, index) => {
  const group = groups[index % groups.length];
  return { id: index + 1, name: group[Math.floor(index / groups.length) + 1], category: group[0] };
});

const muted = "var(--app-secondary, #64748b)";
const primary = "var(--app-primary, #1677ff)";
const styles = {
  panel: {
    minWidth: 0, overflow: "hidden", borderRadius: 12, border: "1px solid var(--app-border, #dce4ee)",
    color: "var(--app-text, #26344a)", background: "var(--app-surface, #fff)",
  },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem" },
  title: { margin: 0, fontSize: "1rem", fontWeight: 600 },
  badge: { borderRadius: 999, padding: ".25rem .5rem", color: primary, background: "var(--app-selected, #e6f4ff)" },
  columns: {
    display: "flex", justifyContent: "space-between", padding: ".5rem 1rem", fontSize: ".75rem",
    background: "var(--app-page, #f5f7fb)", color: muted,
  },
  list: { listStyle: "none", margin: 0, padding: 0 },
  row: {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: ".75rem",
    minHeight: "3rem", padding: ".5rem 1rem", boxSizing: "border-box", borderBottom: "1px solid var(--app-divider, #e8edf4)",
  },
  name: { display: "flex", alignItems: "center", gap: ".5rem" },
} satisfies Record<string, CSSProperties>;

function documentRow(doc: (typeof samples)[number]) {
  return <div style={styles.row}>
    <span style={styles.name}><CommonIcon name="file" size={16} color={primary} />{doc.name}</span>
    <small style={{ flexShrink: 0, color: muted }}>{doc.category}</small>
  </div>;
}

// 示例使用本地文档。接入接口时可将 offset、limit 和 signal 交给请求函数。
async function loadDocuments(documents: typeof samples, offset: number, limit: number, signal: AbortSignal) {
  await delay(240, { signal });
  const items = documents.slice(offset, offset + limit);
  const end = offset + items.length;
  return { items, nextOffset: end < documents.length ? end : null };
}

type DocumentSettings =
  | ({ mode: "basic" } & Pick<PaginationProps, "pageSize" | "shape" | "navigation" | "backgroundColor" | "textColor">)
  | { mode: "lazy"; batchSize: number; trigger: "manual" | "auto" };

export function DocumentPreview(props: DocumentSettings & { empty?: boolean }) {
  const documents = props.empty ? [] : samples;
  const [page, setPage] = useState(1);
  const offset = props.mode === "basic" ? (page - 1) * props.pageSize : 0;
  return <section style={styles.panel}>
    <div style={styles.header}>
      <div><small style={{ color: muted }}>工作空间</small><h2 style={styles.title}>设计文档</h2></div>
      <small style={styles.badge}>{documents.length} 篇</small>
    </div>
    <div style={styles.columns}><span>文档名称</span><span>所属分类</span></div>
    {props.mode === "lazy"
      ? <LazyPagination queryKey={["pagination-design-documents", documents.length]} batchSize={props.batchSize} trigger={props.trigger}
          total={documents.length} loadPage={(offset, limit, signal) => loadDocuments(documents, offset, limit, signal)} emptyText="暂无文档" itemKey={doc => doc.id} renderItem={documentRow} />
      : <>{!documents.length && <p role="status" style={{ padding: "1rem", textAlign: "center", color: muted }}>暂无文档</p>}
          <ul style={styles.list}>{documents.slice(offset, offset + props.pageSize).map(doc => <li key={doc.id}>{documentRow(doc)}</li>)}</ul>
          <Pagination {...props} total={documents.length} page={page} onPageChange={setPage} /></>}
  </section>;
}
