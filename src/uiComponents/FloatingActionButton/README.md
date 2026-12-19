# 悬浮图标按钮

鼠标、触控笔和手指按下后即可移动按钮。鼠标或笔移动 2 个 CSS 像素、手指移动 4 个 CSS 像素即进入拖动。轻点或按 Enter、空格切换锁定，锁定时按钮显示锁标记。解锁后方向键每次移动 4 个 CSS 像素。

```tsx
import { CommonIcon, FloatingActionButton } from "./uiComponents";

export default function FloatingShortcut() {
  return <FloatingActionButton label="快捷入口"
    icon={<CommonIcon name="speech-bubble" size={20} />}
    defaultPosition={{ x: 0.9, y: 0.85 }} />;
}
```

| 参数 | 用途 |
| --- | --- |
| `icon`、`label` | 自定义图标节点和按钮文字。仅图标模式下，文字仍用作无障碍名称。 |
| `content`、`shape` | 内容支持 `icon`、`text`、`both`，形状支持 `circle`、`rounded`、`pill`。默认圆形、仅图标。 |
| `size`、`color`、`backgroundColor` | 尺寸默认 52 px。图标文字及背景默认跟随项目主题。 |
| `scope` | 默认 `viewport`，按钮挂载到 body。指定 `container` 时放在具有 `position: relative` 且有实际宽高的容器内。 |
| `defaultPosition`、`defaultLocked`、`locked` | 首次挂载的位置及锁定状态。坐标按可移动范围的比例表示，两轴均取 0 至 1。默认右下角、解锁。传入 `locked` 和 `onLockChange` 可从外部控制锁定状态。 |
| `inset`、`zIndex` | 距边间隔默认 10 px，层级默认 100。视口模式也考虑设备安全区。 |
| `snapToEdge` | 默认关闭。打开后，拖动松手时吸附到最近的左边或右边。 |
| `onPositionChange`、`onLockChange` | 分别在拖动结束或方向键移动时返回位置、切换锁定时返回布尔值。 |
| `mode` | 默认 `lock`。设为 `menu` 后，点击打开快捷菜单，通过菜单锁定或解锁。`backTop` 直接滚动到顶部。 |
| `onClick` | 自定义点击动作，优先于 `mode`。支持轻点、Enter 和空格。拖动松开时不会触发。 |
| `tooltip` | 鼠标悬停或键盘聚焦时显示提示，使用项目已有的 Ant Design Tooltip。 |
| `onClose` | 传入后在右上角显示独立的 × 徽记，颜色沿用 `badgeColor`。点击只触发关闭回调，由父组件控制是否渲染。数字徽标同时存在时显示在右下角。见[工作台帮助入口](../../test/WorkbenchGuide.tsx)。 |
| `scrollTarget` | 返回需要滚动的元素或 window 的函数，默认滚动当前窗口。预览页指定自己的对话滚动容器。 |
| `menuDirection` | 默认 `auto`，也支持 `right`、`down`、`left`、`up`。首选方向空间不足时重新选择。转向按钮在首选方向和可用的备选方向之间切换。 |
| `menuDuration` | 展开、收起和转向的时长，单位 ms，默认 180。0 表示关闭动画，也遵循系统减少动态效果设置。 |
| `defaultMenuFlipped`、`menuFlipped`、`onMenuFlip` | 初始使用备选方向、受控的转向状态和切换回调。 |
| `iconName`、`iconStyle`、`secondaryColor` | 内置图标可选 `message`、`service`、`edit`、`down`、`top`。风格支持 `outlined`、`filled`、`twotone`。双色辅助色默认 #93c5fd，自定义 `icon` 节点优先。内置图标使用 @ant-design/icons。 |
| `appearance` | 默认 `default` 跟随主题表面色，`primary` 使用主题主色。`custom` 配合 `color`、`backgroundColor` 使用，显式传色优先。 |
| `badgeCount`、`badgeColor` | 传入数字显示圆形徽标，支持 0，超过 99 显示 99+。底色默认 #d93657，六位十六进制底色会自动匹配黑白文字。 |
