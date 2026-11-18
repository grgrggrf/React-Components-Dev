# clamp · 数值限幅

视频快进、阅读字号和仪表盘显示都可以使用这个纯函数。直接复用项目已安装的 es-toolkit，在前端和 Node.js 均可调用。

| 调用方式 | 返回值 |
| --- | --- |
| `clamp(value, min, max)` | 限制在闭区间 `[min, max]` 内的数值，区间内保留原值，包括小数 |
| `clamp(value, max)` | 原值与上限中较小的数值 |

```ts
import { clamp } from '../utils';

const nextTime = clamp(97 + 10, 0, 100); // 100 秒
const fontSize = clamp(12, 14, 32);      // 14 px
const capped = clamp(-2, 10);            // -2，仅限制上限
```

边界按 `min <= max` 传入。参数中有 `NaN` 时返回 `NaN`。用于展示仪表读数时，保留原始测量值供报警判断。
