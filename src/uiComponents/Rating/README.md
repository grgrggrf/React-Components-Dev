# Rating 评分组件

评分实心图形和五档表情与图标库共用 [ratingMarks.ts](../../shared/icons/ratingMarks.ts)。单独迁移时请保留该文件。在图标库按组件选「评分」可复制单个图标，半分裁切与打分交互由 Rating 负责。

用于商品评价、满意度反馈和已有分数展示。在项目顶部打开「评分」或直接访问 `/rating`。点击色块可打开取色器与预设色，旁边的输入框可粘贴六位 HEX。选择风格后可在「评分预览」里打分，展开「当前配置的 React 用法」可查看对应示例。

## 在 React 中使用

```tsx
import { useState } from "react";
import { Rating } from "./uiComponents/Rating";

export default function ProductReview() {
  const [score, setScore] = useState(3.5);
  return <Rating aria-label="商品评分" shape="diamond" value={score} onChange={setScore}
    activeColor="#7654D6" inactiveColor="#DFDCE8" hoverColor="#9677F0"
    size={24} gap={6} allowHalf showValue />;
}
```

表单使用 `value` 与 `onChange`，把回传的新分数保存到状态。组件自行管理分数时可传 `defaultValue`。悬停只在当前组件预览，移出后恢复已选分数。

```tsx
<Rating shape="face" aria-label="服务满意度" onChange={score => console.log(score)} />
<Rating shape="number" count={10} defaultValue={8} allowClear={false} />
<Rating value={4.5} allowHalf readOnly showValue aria-label="商品平均评分" />
```

## 风格

| shape | 样式 | 选分规则 |
| --- | --- | --- |
| star | 星形 | 累计填充，可选半分 |
| heart | 爱心 | 累计填充，可选半分 |
| diamond | 菱形 | 累计填充，可选半分 |
| segment | 分段刻度 | 累计填充，可选半分 |
| face | 表情 | 固定五档，从很不满意到非常满意，只高亮当前档 |
| number | 数字按钮 | 从 1 到 count 按整数单选，适合问卷 |

## 参数

| 参数 | 默认值 | 用法 |
| --- | --- | --- |
| shape | star | 选择上表中的风格 |
| value / defaultValue | 未受控 / 0 | 当前分值或初始分值，0 表示未评分 |
| onChange | 可选 | `(score: number) => void`，用户确认新分值时触发，清空时收到 0 |
| count | 5 | 满分，取整后限制到 1–10，表情固定为 5 |
| allowHalf | false | 累计填充风格允许半分，也用于显示只读半分 |
| allowClear | true | 再次点击当前分值可清零 |
| activeColor | #7654D6 | 选中项颜色，接受 CSS 颜色或 CSS 变量 |
| inactiveColor | 主题边框色 | 未选中图形或数字边框颜色，独立使用时回退到 #DFDCE8 |
| hoverColor | 选中色与白色混合 | 鼠标预览颜色，可单独覆盖 |
| size / gap | 24 / 6 | 图标边长与图标之间的间距，单位 px；触屏设备为小图标扩展点击区域 |
| showValue | false | 显示当前分值和满分，如 3.5 / 5 |
| labels | 可选 | 按 1 至满分提供整数档位文案。半分显示数值时可用 showValue；表情自带五档文案，传空数组可隐藏 |
| readOnly / disabled | false / false | 只读保留原色，禁用使用弱化样式；均锁定评分 |
| aria-label | 评分 | 区分同页多组评分，例如「服务满意度」 |
| className / style | 可选 | 设置评分外层容器的类名和内联样式 |

`Rating` 返回可直接渲染的 React 元素。从组件目录或项目的 `uiComponents` 统一入口均可导入 `Rating`、`RatingProps` 和 `RatingShape`。

### 评分摘要

在 `/rating` 选择「评分摘要」，可修改平均分、参与人数、两行文字颜色和图标位置，然后复制当前配置。摘要图标从 `src/shared/icons` 读取。传入 `summary` 即开启只读摘要，适合展示接口返回的统计结果。

```tsx
import { Rating } from "./uiComponents/Rating";

export default function Example() {
  return <Rating summary={{
    average: 8.5, ratingCount: 5619,
    showScore: true, showCount: true,
    scoreColor: "#68584B", countColor: "#375077",
    scoreIcon: "star", scoreSide: "left",
    countIcon: "users", countSide: "left",
  }} />;
}
```

| 摘要参数 | 含义 |
| --- | --- |
| `average`、`ratingCount` | 十分制平均分，显示一位小数；参与评分的人数，显示非负整数。 |
| `showScore`、`showCount` | 各行独立显示，默认均开启。两行均隐藏且未提供分布时组件不占位。 |
| `starCounts` | 按 1 至 5 分顺序传五档人数，总和须等于 `ratingCount`。省略时不显示分布。 |
| `emptyText`、`emptyBandText` | 全部无人评分时的平均分提示与单档为零时的提示，默认分别为“暂无评分”和“无人评分”。 |
| `scoreColor`、`countColor` | 两行的文字和图标颜色，各自接受 CSS 颜色。 |
| `scoreIcon` | 星星 `star`（默认）、爱心 `heart`、奖章 `award` 或 `none`。 |
| `countIcon` | 人群 `users`（默认）、用户 `user`、评论 `speech-bubble` 或 `none`。 |
| `scoreSide`、`countSide` | 图标在文字左侧 `left`（默认）或右侧 `right`。 |

切换风格或满分后，组件按当前范围和步长显示最近的合法值，举例说 3.5 在整数模式显示为 4。这种展示调整不会触发业务回调。重新启用半分时，如果期间没有重新选分，仍可显示原先的 3.5。回显和悬停预览共用 [normalizeRating](../../utils/normalizeRating/README.md)。单独迁移组件时请一并引入该工具及其依赖。

累计填充复用 Ant Design Rate，键盘左右方向键可调分。表情和数字按钮支持方向键选档、Enter 或空格确认。配色可随主题通过 CSS 变量传入；自定义浅色时应同时检查日夜背景下的可读性。迁移到其他项目需要 React、Ant Design 和 CSS Modules。

### 模拟某些分档无人评分

在「发布评分」将满分设为 5，或在「评分摘要」开启「五分制评分分布」。勾选一个或多个分值后，对应档的初始人数为零。摘要按各档样本自动汇总，关闭分布后恢复原手动输入。「发布评分」中的「模拟无人评分」优先将所有档清零。修改初始票数会重建模拟数据，单独切换发布区的分布显示开关则保留投票。

```tsx
import { RatingPublisher } from "./uiComponents/Rating";

export default function Example() {
  return <RatingPublisher source="mock" count={5} allowHalf
    mockStarCounts={[0, 230, 620, 0, 2939]}
    showDistribution emptyBandText="无人评分" />;
}
```

上例中 1 分、4 分无人评分。提交 4.5 分后，4 分档增加一人，平均分使用实际的 4.5 分换算。改成 1.5 分后，4 分档恢复为空，1 分档增加一人。半分向下归档，0.5 分并入最低档，0 表示未评分。重复提交同一请求不会重复计票。

传入真实 `source` 后忽略 `mockStarCounts` 和 `mockEmpty`。读取及发布响应可包含 `starCounts`，后端应按同一规则统计人数并单独返回实际分值的十分制平均分。半分归档会丢失精度，不能用分档人数反推真实平均分。未提供分档数据时只展示汇总。接口约定见[评分发布与异常恢复](../../shared/network/README.md)。
