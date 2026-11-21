import { useState } from "react";
import { CommonIcon, ScrollArea } from "../../uiComponents";
import type { ScrollAreaProps } from "../../uiComponents";

const titles = ["导航与布局规范", "颜色与深浅主题", "图标绘制指南", "分页交互说明", "表单字段校验", "组件尺寸与间距",
  "键盘操作指南", "动效时长规范", "文件上传流程", "移动端手势", "设计资源交付", "发布检查清单"];

export function ScrollPreview(props: Omit<ScrollAreaProps, "children">) {
  const [progress, setProgress] = useState(0);
  const [pressed, setPressed] = useState(false);
  const horizontal = props.axis === "horizontal";
  return <section className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
    <ScrollArea {...props} label="项目文档" height={horizontal ? "auto" : 248}
      heading={<div><small className="text-app-secondary">工作空间</small><h2 className="font-semibold">项目文档</h2></div>}
      onProgressChange={setProgress} onPressedChange={setPressed}>
      <ul className={horizontal ? "flex gap-2 p-2" : "px-3"}>
        {titles.map((title, i) => <li key={title} className={horizontal
          ? "flex h-32 w-40 flex-col justify-between rounded-lg bg-app-page p-4"
          : "flex min-h-16 items-center gap-3 border-b border-app-divider py-2"}>
          <CommonIcon name="file" size={20} className="text-app-primary" />
          <div><strong>{title}</strong><small className="block text-app-secondary">{["交互设计", "视觉规范", "组件文档"][i % 3]}</small></div>
        </li>)}
      </ul>
    </ScrollArea>
    <footer className="flex flex-wrap justify-between gap-2 border-t border-app-divider px-4 py-3 text-sm text-app-secondary">
      <span>共 {titles.length} 份文档</span>
      {props.variant === "icon" && <span role="status">{pressed ? "按住中 · true" : "已松开 · false"}</span>}
      <span>滚动位置 {progress}%</span>
    </footer>
  </section>;
}
