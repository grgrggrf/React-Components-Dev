# clampFinite · 有限数值限幅

从表单、接口或本地配置读取数值时，将有效数值限制在指定区间。遇到缺失或无效值时，使用调用方提供的默认值。

```ts
import { clampFinite } from '../utils';

clampFinite(120, 0, 100, 50);      // 100
clampFinite(-5, 0, 100, 50);       // 0
clampFinite(42, 0, 100, 50);       // 42
clampFinite(Infinity, 0, 100, 50); // 50
clampFinite('42', 0, 100, 50);     // 50
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `value` | `unknown` | 接受任意输入，只对有限的 `number` 值限幅。 |
| `min` | `number` | 有限下限，包含该值。 |
| `max` | `number` | 有限上限，需大于或等于 `min`，包含该值。 |
| `fallback` | `number` | 无效输入时直接返回的默认值。如需默认值也在区间内，由调用方传入区间内的值。 |

返回 `number`。`NaN`、正负无穷、`null`、`undefined` 和数字字符串都走默认值。表单允许数字字符串时，可在调用前显式解析，并单独处理空值。

函数沿用项目现有的 `clamp` 进行限幅，适合进度、透明度和字号等场景。
