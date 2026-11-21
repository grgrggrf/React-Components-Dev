# delay · 可取消的等待

用于模拟加载、分步骤演示或其他需要暂停一段时间的异步流程。通过项目统一入口复用 `es-toolkit` 的 `delay`。

```ts
import { delay } from '../utils';

await delay(500);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `ms` | `number` | 等待毫秒数，取值范围为 0 至 2,147,483,647（约 24.85 天），包含两端。 |
| `options.signal` | `AbortSignal`（可选） | 取消等待的信号。传入已取消的信号时，Promise 会立即拒绝。 |

返回 `Promise<void>`。已取消的信号优先以 `signal.reason` 拒绝。其余情况下，越界值、`NaN` 和无穷值会以 `RangeError` 拒绝。有效等待到期时正常兑现。等待期间调用 `abort()` 的默认拒绝原因是 `AbortError`，调用 `abort(reason)` 会保留传入的原因。

```ts
import { delay } from '../utils';

const controller = new AbortController();
const pending = delay(1000, { signal: controller.signal });
controller.abort();

try {
  await pending;
} catch (error) {
  if (!controller.signal.aborted || error !== controller.signal.reason) throw error;
}
```

等待精度由运行环境的定时器决定。用于 React 页面时，可以在组件卸载时调用 `abort()` 清理尚未完成的等待。
