# ResponsiveSkeleton

通用骨架屏，复用 Ant Design Skeleton.Node。依赖 React、Ant Design 6 和 CSS Modules。复制整个目录即可迁移，组件只导入自身文件与上述依赖。

演示入口为 `/skeleton`，顶部“骨架屏”标签也可进入。五种场景分别为文章、头像列表、图文卡片、表格、自定义。示例卡片由真实组件绘制。演示页调整参数后，预览和完整 JSX 同步更新。

## 直接使用

把本目录放入目标项目的 `src/uiComponents/ResponsiveSkeleton`，将演示页复制的代码保存为 `src/SkeletonExample.tsx`。示例包含组件导入、全部配置、加载状态、切换按钮及完成内容。已有项目也可从 `src/uiComponents` 统一导入。

```tsx
import { ResponsiveSkeleton } from "./uiComponents/ResponsiveSkeleton";

export default function Example() {
  return <ResponsiveSkeleton variant="custom" layout={[
    { blocks: [
      { shape: "rounded", width: "auto", height: 24 },
      { shape: "rounded", width: "auto", height: 24 },
      { shape: "rounded", width: "auto", height: 24 },
    ] },
    { blocks: [
      { shape: "image", width: "30%", height: 100 },
      { shape: "paragraph", width: "auto", lines: 3, height: 14, lastLineWidth: "65%" },
    ] },
  ]} />;
}
```

## 参数

| 参数 | 默认值 | 含义 |
| --- | --- | --- |
| variant | article | article / list / card / table / custom |
| loading | true | false 时展示 children |
| active | true | 扫光动画，遵循系统减少动画设置 |
| round | true | 预设文本圆角，也作为未指定 radius 的默认值 |
| rows | 3 | 段落行数；表格数据行数，另有一行表头占位 |
| count | 3 | 列表项数或卡片数 |
| lastLineWidth | 65% | 段落末行宽度；表格为第一列宽度 |
| layout | 默认一段文本 | 自定义模式的行数组，每行包含 blocks；空数组展示空布局 |
| gap / rowGap | 12 / 16 | 同行块间距、行间距，px |
| label | 正在加载内容 | 屏幕阅读器状态文字 |
| children | 无 | 完成后的内容 |
| className / style | 无 | 根节点样式 |

每个块支持 shape、width、height、radius、lines、lastLineWidth。shape 可选 rect、rounded、circle、ellipse、image、paragraph。图片使用矩形占位。

width 数字代表 px，百分比相对于当前行，auto 均分剩余宽度。超出行宽时自动换行，固定宽度受容器约束。圆形保持等宽等高，height 对圆形无效；椭圆允许分别设置宽高。段落 height 指每条文本线高度，lines 控制条数，内部间距为 10px。

卡片按组件容器宽度切换列数，小于 480px 为一列，480–799px 为两列，800px 起为三列。自定义块使用弹性布局，允许同一行组合任意数量的骨架块。

演示页的“当前行块数”增加时补充文本块，减少时删除行末块。修改块数会把该行非圆形块的宽度设为 auto，其他块参数保留。选中具体块后可继续单独修改尺寸和形状。

组件由外部 loading 控制，不发请求。loading=true 时 children 未挂载，重新加载会卸载原内容，其内部状态需要由调用方按需提升。业务请求完成、失败、空数据展示均由调用方管理。

本次按用户要求未执行测试、构建、类型检查、Lint 或浏览器验收。
