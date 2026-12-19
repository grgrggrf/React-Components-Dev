# 工具函数

复制到其他项目时，参阅[迁移指南](./MIGRATION.md)，按函数查看需要复制的目录、npm 安装命令和浏览器环境要求。

| 函数 | 适用场景 |
| --- | --- |
| [runRequest（网络请求控制）](../shared/network/README.md) | 超时、取消、错误分类和有限读取重试。 |
| [debounce（防抖）](./debounce/README.md) | 输入暂停后，用最新关键词执行搜索。 |
| [throttle（节流）](./throttle/README.md) | 持续滚动时，限制回调的执行频率。 |
| [clone（浅拷贝）](./clone/README.md) | 复制外层对象或数组，嵌套对象共享引用。 |
| [cloneDeep（深拷贝）](./cloneDeep/README.md) | 创建可独立修改的嵌套业务数据，支持普通对象的循环引用。 |
| [clamp（数值限幅）](./clamp/README.md) | 将播放进度、字号、百分比等数值限制到指定范围。 |
| [clampFinite（有限数值限幅）](./clampFinite/README.md) | 将有限数值限制到指定范围，无效输入时返回指定默认值。 |
| [normalizeRating（评分换算）](./normalizeRating/README.md) | 将单个分数限制在满分范围内，并对齐到最近的整分或半分。 |
| [summarizeStarRatings（五星投票汇总）](./summarizeStarRatings/README.md) | 根据五档票数计算作品的十分制均分和评分人数。 |
| [delay（可取消的等待）](./delay/README.md) | 在异步流程中等待指定毫秒数，可通过 `AbortSignal` 取消。 |
| [downloadBlob（文件下载）](./downloadBlob/README.md) | 下载浏览器中的 Blob 文件并清理临时 URL。 |
| [formatBytes（字节数格式化）](./formatBytes/README.md) | 将字节数转换为易读的 B、KiB、MiB 等单位。 |
| [formatCurrency（金额格式化）](./formatCurrency/README.md) | 按地区和币种展示金额，支持固定小数位、隐藏货币符号和自定义空值。 |
| [getPageRange（分页范围）](./getPageRange/README.md) | 校正越界页码，计算列表切片、接口偏移量和当前页的首尾序号。 |
| [formatDuration（时长格式化）](./formatDuration/README.md) | 将秒或毫秒转换为播放器时间、累计分钟或中文时长。 |
| [readStoredJson（本地配置读取）](./readStoredJson/README.md) | 从 localStorage 或 sessionStorage 读取 JSON，支持默认值和同步校验。 |
| [resolveHttpUrl（链接解析）](./resolveHttpUrl/README.md) | 解析 HTTP(S) 地址和相对路径，拒绝带账号或密码的链接，可限制同源。 |
| [copyText（复制文本）](./copyText/README.md) | 将链接、订单号或工单号写入系统剪贴板，返回写入结果。 |
| [compressImage（图片压缩）](./compressImage/README.md) | 在浏览器中按画质、最长边与字节目标压缩静态图片，保留动画及透明背景。[测试页](/compress-image) |
| [compressVideo（视频压缩）](./compressVideo/README.md) | 在 Worker 中按时长和目标体积转码视频，支持进度和取消。 |
| [prepareAttachmentForUpload（附件上传预处理）](./prepareAttachmentForUpload/README.md) | 自动处理图片和视频，返回最终文件、前后大小及单文件上限检查结果。 |
| [isHexColor6（六位颜色校验）](./isHexColor6/README.md) | 判断字幕、阅读背景、看板或店铺配置的颜色是否符合 `#RRGGBB`。 |
| [createSearchIndex（搜索索引）](./search/README.md) | 按中文、拼音、首字母和别名搜索，输入 xg、xigua 或 watermelon 获取西瓜相关建议。 |

在 `src/pages/example.ts` 中可以按需从统一入口导入。

```ts
import {
  debounce, throttle, clone, cloneDeep, clamp, clampFinite, delay, downloadBlob,
  formatBytes, formatCurrency, getPageRange, formatDuration, readStoredJson, resolveHttpUrl,
  copyText, compressImage, compressVideo, prepareAttachmentForUpload,
  isHexColor6, createSearchIndex, normalizeRating, summarizeStarRatings,
} from '../utils';
```

在工作台「实用工具 → 工具函数测试」或访问 `/utility-test`，可以输入数值、取消等待、下载文本文件和验证字节单位。

每个工具函数使用同名目录和同名实现文件，例如 `debounce/debounce.ts` 和 `throttle/throttle.ts`。实现文件包含中文注释，同目录的 `README.md` 放参数、用法示例和清理方式。除非必须分离，统一从 `src/utils/index.ts` 导出，调用方通过 `utils` 入口导入。新增工具时，在上表添加文档链接。

搜索算法集中放在 `src/utils/search/` 分类目录中，入口为 `createSearchIndex.ts`。

### 目录归类

- **跨项目通用工具**放在 `src/utils/<函数名>/<函数名>.ts`。适用于电商、数据大屏、直播、MES、低代码等不同项目的工具，例如防抖和数值限幅，直接放在 `src/utils` 下的同名工具目录。
- **项目专用工具**放在 `src/utils/<项目名>/<函数名>/<函数名>.ts`。工具依赖某个项目的业务规则、数据结构或接口约定，并且只能在该项目使用时，先按项目归类，再为每个函数建立同名目录。

浏览器等运行环境要求在对应 README 中注明。
