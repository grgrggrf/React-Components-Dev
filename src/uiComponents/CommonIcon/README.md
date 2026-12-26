# 公共图标 CommonIcon

在工作台的「外观与图标 → 图标库」打开 `/icons`。点击图标卡片可复制包含当前尺寸、颜色、状态等设置的 TSX。剪贴板不可用时，展开代码区手动复制。

支持改色的图标可在「当前图标颜色」或启用后的「当前图标背景颜色」旁打开[色板](../ColorPalette/README.md)。先预览，点「应用颜色」后再复制或收藏。关闭面板会丢弃草稿。未选中状态的不透明度独立调节。取色入口由图标库页面组合，单独使用 CommonIcon 无需带上颜色库。

## 根据组件找图标

- 在搜索框输入图标名、组件名、拼音或首字母。输入 `FileUploader` 可找到上传，输入「倒计时按钮」可找到定时。
- 在「不限组件」中选择「仅工作台入口」，卡片显示入口名称和对应的 `name`。选择具体组件可查看相关操作，例如「图片查看器」包含放大、缩小、旋转和全屏。
- 组件、用途、风格和关键词会同时生效。无匹配时点击「清空筛选」。组件关联图标也包含与文字操作和第三方控件含义相同的候选图标，具体样式由使用方选择。

```tsx
import { CommonIcon } from "./uiComponents/CommonIcon";

export function ScheduleIcon() {
  return <CommonIcon name="calendar" size={{ mobile: 20, tablet: 22, desktop: 24 }} label="日程" />;
}
```

默认商务款继承文字颜色。独立表达含义时传 `label`，旁边已有按钮文字时可省略。线框图标可设置 `strokeWidth` 和 `nonScalingStroke`。实心评分图形通过 `color` 修改填充色。设置 `animated` 后仍遵循系统减少动画偏好。完整参数见 [CommonIconProps](../../shared/icons/CommonIcon.types.ts)。

## 迁移与维护

复制 `src/uiComponents/CommonIcon` 和 `src/shared/icons`，保留相对路径、CSS Modules、插画资源及许可文件。无需迁移调试页、工作台路由、图标选择器或评分组件。单个图标的使用方式和依赖以复制代码的导入语句为准，加载器和悬浮按钮另有各自的组件入口。

- [公共目录](../../shared/icons/commonIconCatalog.ts) 生成 `CommonIconName`。新增商务线框图标可在 [componentIcons.ts](../../shared/icons/componentIcons.ts) 提供唯一名称、说明、用途和 24 × 24 的 SVG 路径。评分图形来自 [ratingMarks.ts](../../shared/icons/ratingMarks.ts)。
- [展示目录](../../components/IconPicker/iconLibraryCatalog.ts) 统一处理卡通、商务、网站和插画等款式。商务款中主色非 `#334155` 的图标和双色悬浮图标排在「搜索」之前。
- [工作台目录](../../routes/showcaseCatalog.tsx) 的 `icon` 决定组件入口，`label` 和 `aliases` 用于搜索。新调试页登记后会自动出现在组件筛选中。相关操作按路由补充到 [componentUsage.ts](../../components/IconPicker/componentUsage.ts)，无需让公共组件导入工作台。

用途类型 `CommonIconCategory` 增加了 `files`、`layout`、`data`、`office`。使用穷举映射的项目需补上对应分类。
