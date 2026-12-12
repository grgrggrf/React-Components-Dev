# readStoredJson · 读取本地 JSON 配置

读取一次浏览器存储并解析 JSON，适用于表格列配置、主题和弹幕偏好。缺少键、存储被禁用、JSON 损坏、校验失败或服务端渲染时返回 `fallback`。读取过程保留原有存储内容。

## 读取与校验

```ts
import { readStoredJson } from '../utils';

const saved = readStoredJson('search-history', { storage: 'session', fallback: [] });
const terms = Array.isArray(saved) ? saved.filter(item => typeof item === 'string') : [];
```

未提供校验器时，返回值默认是 `unknown`，需要由调用方判断结构。已保存的合法 JSON 值 `false`、`0`、`""` 和 `null` 会原样返回。显式指定泛型只能提供编译期类型，缓存可能跨版本变化时可以传入同步校验器。

项目已有 Zod 时，可直接传入 schema，类型从校验成功的结果推断。

```ts
import { z } from 'zod';
import { readStoredJson } from '../utils';

const schema = z.object({
  pageSize: z.number().int().min(1).max(100),
  theme: z.enum(['light', 'dark']),
});
const settings = readStoredJson('table-settings', {
  schema,
  fallback: { pageSize: 10, theme: 'light' },
});
// settings.pageSize 为 number，settings.theme 为 'light' | 'dark'
```

## 参数

| 参数 | 说明 |
| --- | --- |
| `key` | 必填。建议按功能、用户和数据版本设置独立键名。 |
| `fallback` | 必填。失败时直接返回传入值，引用类型的默认值按原引用返回。 |
| `storage` | 默认 `'local'`，读取 `localStorage`。传入 `'session'` 读取 `sessionStorage`。 |
| `schema` | 可选。支持实现同步 `safeParse(value)` 的对象。返回 `{ success: true, data }` 时采用 `data`，返回 `{ success: false }` 时采用默认值。 |
| `onError` | 可选。读取、解析或校验器抛出异常时接收错误。缺少键或正常的校验失败会直接返回默认值。 |

工具本身无需安装 Zod。使用上面的 Zod 示例时，目标项目需要安装 `zod`。在 React 组件里可用 `useState(() => readStoredJson(...))` 在初始化时读取，避免每次渲染都解析缓存。
