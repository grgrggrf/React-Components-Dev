# getPageRange · 分页范围

根据总条数、页码和每页条数计算当前页范围。函数只处理数字，时间和额外空间复杂度均为 O(1)。

```ts
import { getPageRange } from '../utils';

const range = getPageRange({ total: 105, page: 3, pageSize: 10 });
// { total: 105, page: 3, pageSize: 10, totalPages: 11, offset: 20,
//   start: 21, end: 30, hasPrevious: true, hasNext: true }

const last = getPageRange({ total: 105, page: 999, pageSize: 10 });
// last.page 为 11，last.start 为 101，last.end 为 105
```

## 输入和边界

| 参数 | 处理方式 |
| --- | --- |
| `total` | 总条数。负数或非安全整数按 0 处理。 |
| `pageSize` | 每页条数。小于 1 或非安全整数按 1 处理。业务表格在调用前单独应用每页最多 100 条的规则。 |
| `page` | 从 1 开始。非安全整数回到第 1 页，越界时取最近的有效页。 |

返回的 `total`、`pageSize`、`page` 均为处理后的值。总条数为 0 时，`page` 和 `totalPages` 均为 1，`offset`、`start`、`end` 均为 0，`hasPrevious`、`hasNext` 均为 `false`。

## 列表切片与接口分页

```ts
function getVisibleRows<T>(rows: readonly T[], page: number, pageSize: number) {
  const range = getPageRange({ total: rows.length, page, pageSize });
  return rows.slice(range.offset, range.end);
}

const params = { skip: range.offset, take: range.pageSize };
const label = range.total ? `第 ${range.start}–${range.end} 条，共 ${range.total} 条` : '共 0 条';
```

`offset` 是从 0 开始的数组下标。`start` 和 `end` 是从 1 开始、包含首尾的展示序号，因此 `end` 的数值恰好也是 `slice` 的结束下标。服务端首次请求还不知道总数时，先获取总数，再据此校正页码。
