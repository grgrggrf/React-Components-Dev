# normalizeRating · 评分取整与半分换算

将一个原始分数换算成评分刻度上的最近值，适用于商品评价、问卷和满意度展示。

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `unknown` | 原始分数。接受有限数值，数字字符串、`null`、`undefined`、`NaN` 和无穷值均返回 0。 |
| `max` | `number` | 满分，默认 5。须为正安全整数。 |
| `step` | `1` 或 `0.5` | 评分间隔，默认 1，可选半分。 |

返回 `number`，范围为 0 到 `max`。函数先限幅，再用 `Math.round(score / step) * step` 对齐到最近刻度。恰好位于两个刻度中间时取较高一档。`max` 或 `step` 配置无效会抛出 `RangeError`。

```ts
import { normalizeRating } from '../utils';

normalizeRating(3.25);          // 3
normalizeRating(3.25, 5, 0.5);  // 3.5
normalizeRating(3.24, 5, 0.5);  // 3
normalizeRating(12, 10);        // 10
normalizeRating(undefined);     // 0
```

如果要展示多人平均评分，先用原始分数计算平均值，再调用此函数对齐显示刻度，避免逐条舍入影响平均值。
