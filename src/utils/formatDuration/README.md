# formatDuration · 时长格式化

播放器、直播计时和生产工时可共用这个工具。默认按秒读取，向下取整到秒。小时累计超过 24 后继续增加。

```ts
import { formatDuration } from '../utils';

formatDuration(5); // '0:05'
formatDuration(65.9); // '1:05'
formatDuration(3661); // '1:01:01'
formatDuration(90061); // '25:01:01'
formatDuration(3661000, { unit: 'ms' }); // '1:01:01'
formatDuration(65, { format: 'HH:mm:ss' }); // '00:01:05'
formatDuration(3661, { format: 'mm:ss' }); // '61:01'
formatDuration(3661, { format: 'chinese' }); // '1小时1分1秒'
```

| 选项 | 用法 |
| --- | --- |
| `unit` | `'s'` 表示秒，默认值。传入 `'ms'` 时按毫秒换算。 |
| `format: 'auto'` | 默认格式。短于一小时显示分和秒，达到一小时后增加小时。 |
| `format: 'HH:mm:ss'` | 始终显示小时、分钟、秒，每段至少两位。 |
| `format: 'mm:ss'` | 分钟累计，每段至少两位，适用于按分钟比较视频片长。 |
| `format: 'chinese'` | 省略开头的零小时和零分钟，例如 `5秒`、`1小时0分5秒`。 |

负数按 0 秒处理，非有限值返回 `'—'`。直播状态由播放器判断，界面可直接显示“直播”。计算使用整数除法和取余，时区和日期切换不会影响结果。
