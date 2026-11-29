import type { ResponsiveTabsProps } from "../../uiComponents/ResponsiveTabs";
import type { mockTabs } from "../../mocks/tabs";

/** 生成可独立运行的示例，同时包含卡片式新增、关闭所需的数据更新逻辑。 */
export function buildTabsCode(
  data: typeof mockTabs,
  activeKey: string,
  settings: Pick<
    ResponsiveTabsProps,
    | "variant"
    | "title"
    | "titleAlign"
    | "tabAlign"
    | "size"
    | "activeColor"
    | "labelColor"
    | "tabBarGutter"
    | "closable"
  >,
  addable: boolean,
  lastAddedId: number,
) {
  const editable = settings.variant === "card";
  const add = editable && addable;
  const close = editable && settings.closable;
  return [
    `import { ${add ? "useRef, " : ""}useState } from "react";`,
    'import { Input, theme } from "antd";',
    'import { ResponsiveTabs } from "./uiComponents/ResponsiveTabs";',
    "",
    "type TabData = { key: string; label: string; title: string; content: string; disabled: boolean };",
    `const initialTabs: TabData[] = ${JSON.stringify(data, null, 2)};`,
    "",
    "export default function Example() {",
    "  const { token } = theme.useToken();",
    add || close ? "  const [tabs, setTabs] = useState(initialTabs);" : "  const tabs = initialTabs;",
    `  const [activeKey, setActiveKey] = useState(${JSON.stringify(activeKey)});`,
    ...(add
      ? [
          `  const nextId = useRef(${lastAddedId});`,
          "  function addTab() {",
          "    const id = ++nextId.current;",
          '    const key = "extra-" + id;',
          '    setTabs(current => [...current, { key, label: "新标签 " + id, title: "新内容", content: "在这里放入业务组件。", disabled: false }]);',
          "    setActiveKey(key);",
          "  }",
        ]
      : []),
    ...(close
      ? [
          "  function closeTab(key: string) {",
          "    const remaining = tabs.filter(tab => tab.key !== key);",
          "    setTabs(remaining);",
          '    if (key === activeKey) setActiveKey(remaining.find(tab => !tab.disabled)?.key ?? "");',
          "  }",
        ]
      : []),
    "  return (",
    "    <>",
    "      <ResponsiveTabs",
    ...Object.entries(settings).filter(([key, value]) => value !== undefined && key !== "closable")
      .map(([key, value]) => `        ${key}={${JSON.stringify(value)}}`),
    "        activeKey={activeKey} onChange={setActiveKey}",
    ...(close ? ["        closable onClose={closeTab}"] : []),
    ...(add ? ["        onAdd={addTab}"] : []),
    "        items={tabs.map(tab => ({",
    "          key: tab.key, label: tab.label, disabled: tab.disabled,",
    "          children: (",
    '            <section style={{ minWidth: 0, padding: 16, border: "1px solid " + token.colorBorder, borderRadius: token.borderRadius, background: token.colorBgLayout }}>',
    '              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{tab.title}</h3>',
    '              <p style={{ margin: "12px 0", lineHeight: "24px", color: token.colorTextSecondary }}>{tab.content}</p>',
    '              <Input aria-label={tab.label + "备注"} placeholder="输入备注，切换后仍保留" />',
    "            </section>",
    "          ),",
    "        }))}",
    "      />",
    '      {tabs.length === 0 && <p style={{ padding: 16, color: token.colorTextSecondary }}>暂无标签。</p>}',
    "    </>",
    "  );",
    "}",
  ].join("\n");
}
