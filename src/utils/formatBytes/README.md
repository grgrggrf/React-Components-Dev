# formatBytes · 格式化字节数

将文件体积、存储用量或传输量显示为易读的文本。按 1024 进位，单位依次为 `B`、`KiB`、`MiB`、`GiB`、`TiB`、`PiB`、`EiB`、`ZiB`、`YiB`。

```ts
import { formatBytes } from '../utils';

formatBytes(0);          // '0 B'
formatBytes(900);        // '900 B'
formatBytes(1536);       // '1.5 KiB'
formatBytes(1048575);    // '1 MiB'，显示值舍入后进位
formatBytes(2500000);    // '2.38 MiB'
formatBytes(NaN);        // '—'
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `bytes` | `number` | 字节数，例如 `File.size`。接受非负的有限数值。 |

返回 `string`。输出包含一个空格和单位，最多保留两位小数，省略末尾的零。显示值舍入到 `1024` 时会进位到下一个单位，最高单位为 `YiB`。负值、`NaN` 或无穷值返回 `—`。

显示结果使用固定单位和小数点。计算配额、比较文件上限或排序时，请使用原始字节数。
