# DropdownSelect 单选下拉框

在项目导航中打开「下拉框」或访问 `/dropdown`。演示页预选 280 ms 卷轴动画。可拖动滑杆或输入数字调整字号、宽度、圆角、选项高度、列表最大高度、动画时长与遮罩不透明度，再复制当前配置的 TSX 示例。

```tsx
import { useState } from "react";
import { DropdownSelect } from "./uiComponents/DropdownSelect";

const options = [
  { value: "low", label: "低" },
  { value: "normal", label: "普通", aliases: ["medium"] },
  { value: "high", label: "高" },
  { value: "urgent", label: "紧急", disabled: true },
];

export default function TaskPriority() {
  const [value, setValue] = useState<string | undefined>("normal");
  return <DropdownSelect<string> aria-label="任务优先级" options={options}
    value={value} onChange={setValue} searchable allowClear
    mask maskOpacity={0.28} animation="roll" animationDuration={280} />;
}
```

## 参数

| 参数 | 默认值与作用 |
| --- | --- |
| `options` | 必填。每项提供唯一的 `value`（字符串或数字）、`label`，可选 `icon`、`aliases`、`disabled`。 |
| `appearance` | 默认 `"custom"`，使用下表的组件默认值。`"theme"` 沿用 Ant Design 的文字排版、选项高度、占位与空列表显示、菜单动效。显式传入的样式参数优先生效。 |
| `value`、`defaultValue`、`onChange` | 受控使用 `value` 和 `onChange`，非受控使用 `defaultValue`。选中时回传原始值，清空时回传 `undefined`。 |
| `id`、`aria-label` | 可用 `id` 配合可见的 `label htmlFor`，或直接提供无障碍名称。 |
| `className` | 外层容器的 CSS 类名。在未启用吸顶和遮罩时，可使用 Tailwind 的 `contents` 让触发框直接参与父级布局。 |
| `placeholder`、`emptyText` | 分别默认为「请选择」和「没有匹配的选项」。 |
| `searchable`、`allowClear`、`disabled` | 默认均为 `false`。启用搜索后按名称、原始值和别名匹配，中文支持全拼和首字母。 |
| `fontSize`、`width`、`radius` | 字号和圆角以 px 为单位，默认沿用主题。宽度默认 `100%`，也可传像素数或 CSS 宽度。 |
| `sticky`、`stickyOffset` | 吸顶默认关闭。设置 `sticky` 后，下拉框滚动至最近滚动容器顶部时停靠，并在父容器底部滚离。`stickyOffset` 设置顶部间距，单位 px，组件默认 0。父容器需留有滚动空间。 |
| `textColor`、`backgroundColor` | 触发框与面板的基础配色，省略时继承主题。 |
| `popupTextColor`、`popupBackgroundColor` | 单独覆盖面板的文字色和背景色。 |
| `selectedColor`、`selectedBackgroundColor` | 已选选项的文字和背景色。 |
| `optionHeight`、`listHeight` | 选项默认最低 36 px，大字号会撑高选项。列表最大高度默认 256 px，超出可滚动。 |
| `placement` | 默认 `bottomLeft`。还可选 `bottomRight`、`topLeft`、`topRight`，空间不足时由 Select 调整方向。 |
| `mask`、`maskColor`、`maskOpacity` | 遮罩默认关闭。颜色默认 `#12221c`，不透明度默认 `0.28`，范围 0–1。设为 0 时透明遮罩仍能接收点击。 |
| `zIndex` | 面板层级；开启遮罩时遮罩比面板低一层。嵌入有独立层级的弹窗时可覆盖。 |
| `animation`、`animationDuration` | `none` 直接切换、`fade` 淡入淡出、`slide` 滑动并渐显、`roll` 从触发框一侧展开，收起时沿原方向卷回。组件默认 `slide`、160 ms。时长为 0 时直接切换，遵循系统减少动态效果设置。 |
| `onOpenChange` | 展开或收起时接收布尔值。 |

方向键移动高亮项，Enter 选中，Esc 关闭并保留原值。点击遮罩可收起列表。选项图标由调用方传入，可以使用项目的 `CommonIcon`。

组件依赖 React、React DOM、Ant Design 和项目已有的 `src/utils/search/createSearchIndex.ts`。移入其他 React 项目时一并复制搜索工具，并安装其依赖 `pinyin-pro`。变更选项时传入新数组以重建索引。
