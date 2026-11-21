# ScrollArea 滚动条

在工作台「导航与布局 → 滚动条」调整参数，点击「复制组件」可得到包含文档列表、按住状态与滚动位置的 TSX 示例。示例可放在本项目的 `src` 目录。

```tsx
import type { ReactNode } from "react";
import { ScrollArea } from "./uiComponents";

export function DocumentList({ children }: { children: ReactNode }) {
  return <ScrollArea heading="项目文档" height={248} icon="leaf"
    pressedColor="#b55c29" pressedIcon="rocket" pressedShape="circle">
    {children}
  </ScrollArea>;
}
```

| 参数 | 用途 |
| --- | --- |
| axis、height | `vertical` 或 `horizontal`，默认纵向、高 248 px。横向内容可采用单行 flex 布局并传入 `height="auto"`。 |
| showToggle、defaultVisible | 显示切换按钮、按钮初始状态。关闭按钮后由显示时机控制轨道。手动隐藏时仍可滚动，位置保留。 |
| policy | `always` 常显、`hover` 悬停或操作时、`scroll` 滚动时。内容溢出才出现轨道。 |
| variant、shape | 图标 `icon` 或条形 `bar`。条形支持 `pill`、`rounded`、`square`。 |
| thickness、minThumbLength | 轨道粗细（4–20 px）、条形滑块最短长度（默认 36 px）。 |
| thumbColor、trackColor | 分别设置滑块、轨道的 CSS 颜色。 |
| icon、iconSize | CommonIcon 图标名称及尺寸（14–32 px）。图标使用 44 px 的拖动命中区域。 |
| pressedIcon、pressedColor、pressedShape | 按住图标期间独立覆盖图标、颜色和底托。底托可选 `circle`、`rounded`、`diamond`。省略的项沿用常态。 |
| onPressedChange、onVisibleChange、onProgressChange | 分别接收图标按住状态、按钮切换后的可见状态和 0–100 的整数滚动百分比。 |

按下图标立即进入按住状态。松开、收到指针取消、丢失指针捕获或窗口失焦时恢复；按轨道空白处可定位。键盘聚焦内容区域后可用方向键滚动。
