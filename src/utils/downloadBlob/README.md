# downloadBlob · 下载浏览器文件

在浏览器中下载已有的 `Blob` 或 `File`。适用于导出 CSV、JSON、报表和处理后的图片。

```ts
import { downloadBlob } from '../utils';

function exportSettings(settings: object) {
  const blob = new Blob([JSON.stringify(settings, null, 2)], {
    type: 'application/json',
  });
  downloadBlob(blob, 'settings.json');
}
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `blob` | `Blob` | 文件内容。`File` 也可直接传入。 |
| `filename` | `string` | 建议保存的文件名，包含所需扩展名。浏览器可能调整文件名。 |

返回 `void`。调用会发起浏览器下载，最终是否保存由浏览器和用户决定。建议从点击事件直接调用，浏览器策略、嵌入页面的权限或自动下载设置可能影响结果。

函数在点击后移除临时链接，并延迟 1 秒释放对象 URL，调用方无需清理。运行需要浏览器 DOM，适用于已经在内存中的文件内容。
