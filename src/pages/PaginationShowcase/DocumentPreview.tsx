import { useState } from "react";
import { CommonIcon, LazyPagination, Pagination } from "../../uiComponents";
import type { PaginationProps } from "../../uiComponents";
import { delay } from "../../utils/delay/delay";

const groups = [
  ["视觉规范", "品牌色与中性色", "图标绘制网格", "字号与行高", "暗色模式配色", "界面圆角", "间距与对齐"],
  ["交互设计", "搜索建议", "键盘导航", "空状态文案", "列表多选", "表单错误提示", "触屏手势"],
  ["组件文档", "导航菜单", "日期选择器", "消息提示", "文件上传", "分页器", "时间轴"],
  ["交付指南", "标注与切图", "版本记录", "多端适配", "命名约定", "验收清单", "资源归档"],
];
const documents = Array.from({ length: 24 }, (_, index) => {
  const group = groups[index % groups.length];
  return { id: index + 1, name: group[Math.floor(index / groups.length) + 1], category: group[0] };
});

function documentRow(doc: (typeof documents)[number]) {
  return <div className="flex min-h-12 items-center justify-between gap-3 border-b border-app-divider px-4 py-2">
    <span className="flex items-center gap-2"><CommonIcon name="file" size={16} className="text-app-primary" />{doc.name}</span>
    <small className="shrink-0 text-app-secondary">{doc.category}</small>
  </div>;
}

// 示例使用本地文档。接入接口时可将 offset、limit 和 signal 交给请求函数。
async function loadDocuments(offset: number, limit: number, signal: AbortSignal) {
  await delay(240, { signal });
  const items = documents.slice(offset, offset + limit);
  const end = offset + items.length;
  return { items, nextOffset: end < documents.length ? end : null };
}

type DocumentSettings =
  | ({ mode: "basic" } & Pick<PaginationProps, "pageSize" | "shape" | "navigation" | "backgroundColor" | "textColor">)
  | { mode: "lazy"; batchSize: number; trigger: "manual" | "auto" };

export function DocumentPreview(props: DocumentSettings) {
  const [page, setPage] = useState(1);
  const offset = props.mode === "basic" ? (page - 1) * props.pageSize : 0;
  return <section className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
    <div className="flex items-center justify-between px-4 py-4">
      <div><small className="text-app-secondary">工作空间</small><h2 className="font-semibold">设计文档</h2></div>
      <small className="rounded-full bg-app-selected px-2 py-1 text-app-primary">{documents.length} 篇</small>
    </div>
    <div className="flex justify-between bg-app-page px-4 py-2 text-xs text-app-secondary"><span>文档名称</span><span>所属分类</span></div>
    {props.mode === "lazy"
      ? <LazyPagination queryKey={["pagination-design-documents"]} batchSize={props.batchSize} trigger={props.trigger}
          total={documents.length} loadPage={loadDocuments} itemKey={doc => doc.id} renderItem={documentRow} />
      : <><ul>{documents.slice(offset, offset + props.pageSize).map(doc => <li key={doc.id}>{documentRow(doc)}</li>)}</ul>
          <Pagination {...props} total={documents.length} page={page} onPageChange={setPage} /></>}
  </section>;
}
