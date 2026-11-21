import { Pagination as AntPagination } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import type { CSSProperties } from "react";
import styles from "./Pagination.module.css";

export interface PaginationProps {
  total: number;
  pageSize: number;
  page: number;
  onPageChange: (page: number) => void;
  navigation?: "icon" | "text" | "both";
  shape?: "square" | "rounded" | "circle";
  backgroundColor?: string;
  textColor?: string;
  previousLabel?: string;
  nextLabel?: string;
}

export function Pagination({ total, pageSize, page, onPageChange, navigation = "icon", shape = "rounded",
  backgroundColor, textColor, previousLabel = "上一条", nextLabel = "下一条" }: PaginationProps) {
  const count = Number.isSafeInteger(total) ? Math.max(0, total) : 0;
  const size = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 1;
  const current = Math.max(1, Math.min(Number.isSafeInteger(page) ? page : 1, Math.ceil(count / size)));
  const theme = {
    "--pager-radius": { square: "0", rounded: "8px", circle: "999px" }[shape],
    "--pager-bg": backgroundColor,
    "--pager-fg": textColor,
  } as CSSProperties;

  return <nav aria-label="分页" className={styles.pager} style={theme} data-custom={!!(backgroundColor || textColor)}>
    <small role="status">{count ? `第 ${(current - 1) * size + 1}–${Math.min(current * size, count)} 条，共 ${count} 条` : "共 0 条"}</small>
    {count > 0 && <AntPagination current={current} total={count} pageSize={size} onChange={onPageChange}
      showLessItems showSizeChanger={false} itemRender={(target, type, original) => {
        if (type === "page") return <span aria-current={target === current ? "page" : undefined}>{target}</span>;
        if (type !== "prev" && type !== "next") return original;
        const previous = type === "prev";
        const label = previous ? previousLabel : nextLabel;
        return <button type="button" tabIndex={-1} className={styles.direction} aria-label={label}>
          {previous && navigation !== "text" && <LeftOutlined />}
          {navigation !== "icon" && label}
          {!previous && navigation !== "text" && <RightOutlined />}
        </button>;
      }} />}
  </nav>;
}
