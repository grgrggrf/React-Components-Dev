# StepFlow

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

`StepFlow` 是不依赖调试页的流程步骤组件。它基于项目已安装的 Ant Design `Steps`，支持受控与非受控当前步骤、线性限制、横向/纵向/自动方向、紧凑移动端、状态颜色和可选上下步按钮。

独立迁移时保留本目录、`src/shared/icons` 及其中的图稿、图片和样式。使用 React 19、Ant Design 6 和 CSS Modules。复制示例直接导入本组件，自定义图标按需导入共享的 `IconGlyph`。无需保留组件库总入口或图标库页面。

```tsx
import { useState } from "react";
import { StepFlow } from "./uiComponents/StepFlow";

export default function ProjectSetup() {
  const [current, setCurrent] = useState(1);
  return <StepFlow
    current={current}
    onChange={setCurrent}
    direction="auto"
    shape="rounded"
    size={34}
    color="#2563eb"
    completedColor="#159669"
    items={[
      { title: "创建项目", description: "已完成", status: "finish" },
      { title: "配置成员", description: "进行中", status: "process" },
      { title: "上传资料", description: "等待" },
      { title: "完成发布", description: "等待" },
    ]}
  />;
}
```

| 参数 | 说明 |
| --- | --- |
| `items` | 步骤数据。每项支持 `title`、`description`、`icon`、`badge`、`status` 和 `disabled`。 |
| `current` / `defaultCurrent` | 从 0 开始的受控或非受控当前步骤。 |
| `mode` | `default`、`navigation` 或紧凑移动端 `compact`。 |
| `direction` | `horizontal`、`vertical` 或在窄屏自动纵向的 `auto`。 |
| `shape`、`size` | 图标的圆形、圆角方形、方形、胶囊外观与 24–64 px 大小。 |
| `color`、`completedColor`、`waitingColor`、`errorColor`、`lineColor` | 当前、完成、等待、错误和连接线颜色。 |
| `lineStyle` | `solid`、`dashed` 或 `gradient`。 |
| `clickable`、`linear` | 是否可点击跳转，以及是否只能按顺序前进。 |
| `showControls` | 显示上一步、下一步按钮。紧凑模式默认显示。 |
| `children` | 当前步骤下方的业务内容。由使用方传入，不与任何页面耦合。 |

`status` 支持 `wait`、`process`、`finish`、`error`、`disabled` 与 `skipped`。`disabled` 和线性规则下不可到达的步骤不会触发 `onChange`。
