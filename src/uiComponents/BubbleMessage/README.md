# 气泡消息

用于复制、保存、提交等操作后的轻提示。工作台的「加载与反馈 → 气泡消息」页面可以分别调整四种预设状态和一条自定义消息，点击「弹出消息」查看效果，点击「复制组件」取得包含图标、参数和触发按钮的 TSX 示例。

## 在项目里使用

以下示例放在 `src` 下。组件使用项目已有的 Ant Design Message，挂载 `holder` 后即可在事件处理函数里调用 `show`。

```tsx
import { CommonIcon, useBubbleMessage } from "./uiComponents";

export default function CopyNoticeExample() {
  const { holder, show } = useBubbleMessage({ placement: "bottom", duration: 4 });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      show({ kind: "success", text: "链接已复制", icon: <CommonIcon name="check" size={18} /> });
    } catch {
      show({ kind: "error", text: "复制失败，请手动复制链接" });
    }
  }

  return <>{holder}<button type="button" onClick={copyLink}>复制链接</button></>;
}
```

## 每条消息

| 参数 | 用途 |
| --- | --- |
| `kind` | 必填。`info` 正常、`success` 成功、`warning` 警告、`error` 错误、`custom` 自定义 |
| `text` | 省略时使用状态预设文字。空白文字不会弹出 |
| `icon` | 省略时使用状态图标，传 `null` 隐藏，也可传字符、图片或图标库组件 |
| `iconSize` | 图标区域大小，12–48 px，默认 18 px。自定义组件的尺寸可同步传入 |
| `color`、`background`、`iconColor` | 文字、背景和图标颜色。默认值按状态区分。支持继承颜色的图标会跟随 `iconColor` |
| `width` | 省略时随内容调整。固定宽度范围为 140–520 px，窄屏受容器宽度限制 |
| `minHeight` | 最小高度，32–100 px，默认 40 px。多行文字可自然撑高 |

## 自定义消息

`kind="custom"` 还可传入 `description`、`iconPosition`、`fontSize`、`gap`、`radius`、`borderWidth`、`borderColor` 和 `shadow`。 `description` 留空时为单行消息。

传入 `onTextChange` 后，双击主文字或补充说明会就地编辑。按 Enter 或移出输入框保存，按 Esc 取消。传入 `onEditIcon` 后，双击图标即可打开调用方的图标选择器。

## 弹出行为

- `duration` 默认 3 秒，范围 0–10 秒。0 表示常驻，会自动提供关闭按钮。
- `placement` 可选 `top`（默认）或 `bottom`，水平居中。
- `closable` 默认开启，控制定时消息的关闭按钮。
- `pauseOnHover` 默认关闭。开启后，鼠标停在消息上会暂停倒计时，移出后继续。
- `animated` 省略时沿用 Ant Design 默认动效，设为 `false` 时关闭。设为 `true` 后为出现与消失应用 `animation` 指定的动效。
- `animation` 可选 `fade`、`slide-up`、`slide-down`、`scale`，分别对应渐显渐隐、向上、向下和缩放动画。
- `animationDuration` 可设置动画时长，范围为 0–1000 ms。用户开启“减少动态效果”时，动画会自动缩短为几乎瞬时。
- `merge` 默认开启。相同状态、相同文案再次触发时，更新计数并重新计时。每个实例最多同时显示三条，第四条不同消息进入时移除最早的一条。
- `getContainer` 可指定挂载节点。默认使用视口，局部弹出时给容器设置 `position: relative`。
- `show(props)` 返回消息编号，空白消息返回 `undefined`。`close(id)` 关闭指定消息，`clear()` 清除此实例的全部消息。`refresh(props)` 可更新相同状态和文案的可见消息样式，同时保留计数及剩余时间。
