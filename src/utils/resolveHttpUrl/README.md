# resolveHttpUrl · 解析网页和附件地址

输入绝对地址或相对路径，返回经过标准化的 HTTP(S) 绝对地址。空值、无法解析的地址、其他协议，以及包含用户名或密码的链接返回 `undefined`。

```ts
import { resolveHttpUrl } from '../utils';

const baseUrl = 'https://shop.example.com/orders/';

resolveHttpUrl('100?tab=detail#items', { baseUrl });
// 'https://shop.example.com/orders/100?tab=detail#items'

resolveHttpUrl('/files/a.pdf', { baseUrl });
// 'https://shop.example.com/files/a.pdf'

resolveHttpUrl('https://cdn.example.com/a.png', { baseUrl, sameOrigin: true });
// undefined

resolveHttpUrl('javascript:alert(1)'); // undefined
resolveHttpUrl('https://user:pass@example.com/'); // undefined
```

## 参数

| 参数 | 说明 |
| --- | --- |
| `value` | 待解析的地址，可为字符串、`null` 或 `undefined`。 |
| `baseUrl` | 可选，传入可信的绝对地址字符串或 `URL` 对象。默认使用当前页面 `location.href`。需要遵循页面的 `<base>` 标签时传入 `document.baseURI`。 |
| `sameOrigin` | 默认 `false`。设为 `true` 时要求解析结果与基准地址的协议、主机和有效端口一致。 |

在没有页面地址的环境中，解析相对路径或限制同源时请显式传入 `baseUrl`。仅解析绝对地址时可省略基准地址。

## 组件中使用

```tsx
const href = resolveHttpUrl(attachment.url, { baseUrl: document.baseURI });
return href && <a href={href} target="_blank" rel="noopener noreferrer">查看附件</a>;
```

轮播图允许跨站商品链接。浏览历史使用 `sameOrigin: true` 限制到本站，并在提取相对路径后排除以双斜杠开头的地址。附件预览中的本地 `File` 由组件通过 `URL.createObjectURL` 单独管理。
