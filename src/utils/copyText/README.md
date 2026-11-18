# copyText · 复制文本

`copyText(text: string): Promise<boolean>` 将原文写入系统剪贴板，支持中文、空格、换行和空字符串。适用于复制链接、章节引用、工单号和订单号。

```ts
import { copyText } from '../utils';

async function handleCopy(orderNumber: string) {
  const copied = await copyText(orderNumber);
  return copied ? '订单号已复制' : '请手动复制订单号';
}
```

在复制按钮的点击事件中调用并等待结果。浏览器通常要求安全上下文（HTTPS 或 localhost），写入还受浏览器权限影响。写入成功返回 `true`；缺少 Clipboard API、权限拒绝或写入异常时返回 `false`。页面可据此提示用户或选中原文。服务端可以安全导入，在没有剪贴板 API 的环境中调用会返回 `false`。
