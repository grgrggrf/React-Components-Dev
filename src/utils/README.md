# 工具函数

| 函数 | 适用场景 |
| --- | --- |
| [debounce（防抖）](./debounce/README.md) | 输入暂停后，用最新关键词执行搜索。 |
| [throttle（节流）](./throttle/README.md) | 持续滚动时，限制回调的执行频率。 |
| [clone（浅拷贝）](./clone/README.md) | 复制外层对象或数组，嵌套对象共享引用。 |
| [cloneDeep（深拷贝）](./cloneDeep/README.md) | 创建可独立修改的嵌套业务数据，支持普通对象的循环引用。 |
| [clamp（数值限幅）](./clamp/README.md) | 将播放进度、字号、百分比等数值限制到指定范围。 |
| [copyText（复制文本）](./copyText/README.md) | 将链接、订单号或工单号写入系统剪贴板，返回写入结果。 |
| [isHexColor6（六位颜色校验）](./isHexColor6/README.md) | 判断字幕、阅读背景、看板或店铺配置的颜色是否符合 `#RRGGBB`。 |
| [createSearchIndex（搜索索引）](./search/README.md) | 按中文、拼音、首字母和别名搜索，输入 xg、xigua 或 watermelon 获取西瓜相关建议。 |

在 `src/pages/example.ts` 中可以统一导入：

```ts
import { debounce, throttle, clone, cloneDeep, clamp, copyText, isHexColor6, createSearchIndex } from '../utils';
```

每个工具函数使用同名目录和同名实现文件，例如 `debounce/debounce.ts` 和 `throttle/throttle.ts`。实现文件包含中文注释，同目录的 `README.md` 放参数、用法示例和清理方式。除非必须分离，统一从 `src/utils/index.ts` 导出，调用方通过 `utils` 入口导入。新增工具时，在上表添加文档链接。

搜索算法集中放在 `src/utils/search/` 分类目录中，入口为 `createSearchIndex.ts`。

按业务依赖归类：跨项目工具放在 `src/utils/<函数名>/<函数名>.ts`。仅服务于特定项目规则的工具放在 `src/utils/<项目名>/<函数名>/<函数名>.ts`。浏览器等运行环境要求在对应 README 中注明。
