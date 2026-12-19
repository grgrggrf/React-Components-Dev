import { sidebarPages } from "../../mocks/sidebar";
import type { ResponsiveSidebarProps, SidebarItem } from "../../uiComponents/ResponsiveSidebar";

export type SidebarSettings = Required<Pick<ResponsiveSidebarProps,
  "placement" | "title" | "width" | "collapsedWidth" | "backgroundColor" | "textColor" |
  "selectedColor" | "selectedBackground" | "fontSize" | "iconSize" | "showIcons" | "indent" | "accordion"
>>;

/** 复制完整菜单与当前外观参数，事件和页面内容也包含在示例中。 */
export function buildSidebarCode(settings: SidebarSettings, collapsed: boolean, selectedKey: string, openKeys: string[], items: SidebarItem[], note: string) {
  return [
    'import { useState } from "react";',
    'import { Input, theme } from "antd";',
    'import { ResponsiveSidebar, type SidebarItem } from "./uiComponents/ResponsiveSidebar";',
    '',
    `const items: SidebarItem[] = ${JSON.stringify(items, null, 2)};`,
    `const pages: Record<string, { title: string; files: string[] }> = ${JSON.stringify(sidebarPages, null, 2)};`,
    "",
    "export default function Example() {",
    "  const { token } = theme.useToken();",
    `  const [selectedKey, setSelectedKey] = useState(${JSON.stringify(selectedKey)});`,
    `  const [collapsed, setCollapsed] = useState(${collapsed});`,
    `  const [openKeys, setOpenKeys] = useState<string[]>(${JSON.stringify(openKeys)});`,
    `  const [note, setNote] = useState(${JSON.stringify(note)});`,
    "  const content = pages[selectedKey] ?? pages.home;",
    "  return (",
    "    <ResponsiveSidebar",
    "      items={items}",
    ...Object.entries(settings).map(([key, value]) => `      ${key}={${JSON.stringify(value)}}`),
    "      collapsed={collapsed} onCollapsedChange={setCollapsed}",
    "      selectedKey={selectedKey} onSelect={setSelectedKey}",
    "      openKeys={openKeys} onOpenChange={setOpenKeys}",
    "    >",
    '      <section style={{ display: "grid", gap: 16, padding: "clamp(16px, 3vw, 24px)" }}>',
    '        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{content.title}</h2>',
    '        <ul style={{ display: "grid", gap: 12, margin: 0, padding: 0, listStyle: "none" }}>',
    '          {content.files.map(file => <li key={file} style={{ padding: "12px 16px", border: "1px solid " + token.colorBorder, borderRadius: 8, background: token.colorBgLayout, fontSize: token.fontSize }}>{file}</li>)}',
    '        </ul>',
    '        <Input aria-label="页面备注" placeholder="输入备注，切换侧栏位置后保留" value={note} onChange={event => setNote(event.target.value)} />',
    "      </section>",
    "    </ResponsiveSidebar>",
    "  );",
    "}",
  ].join("\n");
}
