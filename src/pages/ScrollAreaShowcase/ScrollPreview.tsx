import { useState } from "react";
import type { CSSProperties } from "react";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { ScrollArea, type ScrollAreaProps } from "../../uiComponents/ScrollArea/ScrollArea";

const titles = ["导航与布局规范", "颜色与深浅主题", "图标绘制指南", "分页交互说明", "表单字段校验", "组件尺寸与间距",
  "键盘操作指南", "动效时长规范", "文件上传流程", "移动端手势", "设计资源交付", "发布检查清单"];

const muted = "var(--app-secondary, #64748b)";
const divider = "1px solid var(--app-divider, #e8edf4)";
const styles = {
  panel: {
    minWidth: 0, overflow: "hidden", borderRadius: 12, border: "1px solid var(--app-border, #dce4ee)",
    color: "var(--app-text, #26344a)", background: "var(--app-surface, #fff)",
  },
  title: { margin: 0, fontSize: "1rem", fontWeight: 600 },
  horizontalList: { listStyle: "none", display: "flex", gap: ".5rem", margin: 0, padding: ".5rem" },
  verticalList: { listStyle: "none", margin: 0, padding: "0 .75rem" },
  card: {
    flex: "0 0 auto", width: "10rem", height: "8rem", boxSizing: "border-box", display: "flex",
    flexDirection: "column", justifyContent: "space-between", borderRadius: 8, padding: "1rem", background: "var(--app-page, #f5f7fb)",
  },
  row: {
    display: "flex", alignItems: "center", gap: ".75rem", minHeight: "4rem",
    boxSizing: "border-box", padding: ".5rem 0", borderBottom: divider,
  },
  footer: {
    display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: ".5rem",
    borderTop: divider, padding: ".75rem 1rem", fontSize: ".875rem", color: muted,
  },
} satisfies Record<string, CSSProperties>;

export function ScrollPreview(props: Omit<ScrollAreaProps, "children">) {
  const [progress, setProgress] = useState(0);
  const [pressed, setPressed] = useState(false);
  const horizontal = props.axis === "horizontal";
  return <section style={styles.panel}>
    <ScrollArea {...props} label="项目文档" height={horizontal ? "auto" : 248}
      heading={<div><small style={{ color: muted }}>工作空间</small><h2 style={styles.title}>项目文档</h2></div>}
      onProgressChange={setProgress} onPressedChange={setPressed}>
      <ul style={horizontal ? styles.horizontalList : styles.verticalList}>
        {titles.map((title, i) => <li key={title} style={horizontal ? styles.card : styles.row}>
          <CommonIcon name="file" size={20} color="var(--app-primary, #1677ff)" />
          <div><strong>{title}</strong><small style={{ display: "block", color: muted }}>{["交互设计", "视觉规范", "组件文档"][i % 3]}</small></div>
        </li>)}
      </ul>
    </ScrollArea>
    <footer style={styles.footer}>
      <span>共 {titles.length} 份文档</span>
      {props.variant === "icon" && <span role="status">{pressed ? "按住中 · true" : "已松开 · false"}</span>}
      <span>滚动位置 {progress}%</span>
    </footer>
  </section>;
}
