# isHexColor6 · 六位 RGB 颜色校验

`isHexColor6(value: unknown): value is string` 校验完整的 `#RRGGBB` 字符串。返回布尔值；成功时 TypeScript 将输入收窄为字符串。可用于校验字幕颜色、阅读主题、MES 看板或电商店铺配色，在浏览器和 Node.js 中均可使用。

```ts
import { isHexColor6 } from '../utils';

isHexColor6('#7654D6');  // true
isHexColor6('#aAbBcC');  // true
isHexColor6('#ABC');     // false
isHexColor6('#112233FF'); // false
isHexColor6(null);       // false
```

输入须以 `#` 开头，后接六位十六进制字符。首尾空白会使校验失败。表单若允许粘贴时附带空白，可以先对输入文本调用 `trim()`。
