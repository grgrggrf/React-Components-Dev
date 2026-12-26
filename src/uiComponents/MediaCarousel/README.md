# MediaCarousel 走马灯

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

从工作台的「导航与布局 → 走马灯」调整参数，点击「复制组件」。将结果保存为 `src/Example.tsx`，即可在业务页面中导入。复制的配置包含当前轮播项、起始位置、导航外观和播放设置。

## 翻页按钮和导航栏

下面的示例让上一条只显示箭头，下一条使用蓝色底。整条导航栏透明，按钮直接叠在图片上。

```tsx
import { MediaCarousel } from "./uiComponents/MediaCarousel";

export default function Example() {
  return <MediaCarousel
    items={[
      { id: "coast", image: "/carousel/coast.webp", title: "海岸来信", alt: "群山间的海湾" },
      { id: "dragon", image: "/carousel/white-dragon.webp", title: "白龙绘集", fit: "contain", backgroundColor: "#b6a8cb" },
    ]}
    railBackground="transparent"
    arrowPosition="bottom-right"
    previousButton={{ background: "transparent", size: 18 }}
    nextButton={{ background: "custom", backgroundColor: "#2563eb", color: "#ffffff", buttonSize: 40 }}
  />;
}
```

| 要调整的内容 | 参数 |
| --- | --- |
| 隐藏两个翻页按钮 | `showArrows={false}` |
| 单独隐藏上一条或下一条 | `previousButton={{ visible: false }}` 或 `nextButton={{ visible: false }}` |
| 按钮底色 | 各按钮的 `background` 可选 `default`、`transparent`、`custom`。自定义色写入 `backgroundColor` |
| 导航栏底色 | `railBackground` 可选 `auto`、`transparent`、`custom`。自定义色写入 `railColor`，自动模式取自当前项的 `backgroundColor` |
| 图标 | `activeIndicator`、`inactiveIndicator`、`previousButton`、`nextButton` 分别接受 `icon`、`size`、`rotation`、`color`。传入 `icon: "image"` 和 `image` 使用图片，或用 `content` 传入 React 图标 |
| 布局与方向 | `layout` 支持 `poster`、`split`、`image`。按钮位置用 `arrowPosition`，指示点位置和对齐用 `indicatorPosition`、`indicatorAlign`。两组控件分别支持横排和竖排 |
| 自动播放 | `autoPlay` 默认关闭。`intervalMs` 默认 4000，`loop` 默认开启。`effect` 支持 `slide`、`fade`、`none`，`transitionMs` 单位为毫秒 |

## 业务接入

- 每个轮播项提供唯一、稳定的 `id` 和 `image`。可另设 `thumbnail`、标题、副标题、替代文字和 `href`。图片加载失败时显示占位，空数组显示 `emptyText`，单条内容自动收起翻页控件。
- `defaultIndex` 从 0 开始。用户切换时通过 `onChange(index, item)` 取得当前项。业务方可通过 `ref.current?.goTo(index)` 主动跳转。
- 轮播获得焦点后可用左右方向键翻页，Home 和 End 跳到首尾。竖排控件也支持上下方向键。触屏支持滑动，启用系统「减少动态效果」时取消转场动画。
- 自动播放在画面离开视口、页面进入后台或轮播导航获得焦点时挂起。`pauseOnHover` 控制悬停暂停，业务弹窗或编辑表单可用 `paused` 临时暂停。关闭循环时，播放到最后一张自动停止。
- 组件使用 React 19、Ant Design、Ant Design Icons、`es-toolkit` 和 CSS Modules。单独迁移时保留 `src/uiComponents/MediaCarousel`、`src/shared/icons/MediaIcon.tsx` 和它导入的样式、`src/shared/network/ResourceImage.tsx` 与 `context.ts`，并复制 `src/utils/` 下的 `network`、`delay`、`resolveHttpUrl`、`clampFinite`、`clamp` 目录。依赖安装见[工具迁移指南](../../utils/MIGRATION.md)。示例图位于 `public/carousel`，换成业务图片地址后即可自行管理资源。上传的本地图标和图片会作为数据地址写入复制结果。
