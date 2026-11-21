# HttpStatusPage 状态码页面

工作台入口为「加载与反馈 → 状态码页面」，地址为 `/http-status`。选择状态码后可调整文案、插画、文字样式和按钮布局。点击「复制组件」可取得当前配置的 TSX 示例，包含导入和可操作的本地演示回调。

组件依赖 React 和 Ant Design 6。单独迁移时复制本目录，包含默认插画 `illustrations.webp` 与 CSS Module。使用工作台导出的示例时，`./uiComponents` 应指向目标项目的公共组件入口。如果使用了图标库图标，一并导出示例中引用的图标组件。

## 接入业务

```tsx
import { HttpStatusPage } from "./uiComponents";

export default function MissingDocument() {
  return <HttpStatusPage
    code={404}
    title="找不到这份文档"
    description="文档链接可能已失效，你可以返回首页继续浏览。"
    primaryLabel="返回首页"
    appearance={{ artPlace: "top", align: "center", primaryBg: "#245cd6" }}
    onAction={() => window.location.assign("/")}
  />;
}
```

| 参数 | 用法 |
| --- | --- |
| `code` | 支持 401、403、404、410、429、500、502、503、504，自带对应文案和设计稿插画。 |
| `mode` | `page` 填充至少一屏，`inline` 根据内容高度嵌入已有页面。 |
| `title`、`description` | 覆盖当前预设的标题和说明。 |
| `primaryLabel`、`secondaryLabel` | 设置主次按钮文案，空字符串隐藏对应按钮。 |
| `illustration`、`icon` | 从其他状态码借用设计稿插画，或用 `icon` 传入自己的 React 节点。`icon={null}` 隐藏图标。 |
| `appearance` | 独立设置状态码、标题、说明的颜色和字号，以及主次按钮的配色。支持图标尺寸与方位、文字对齐、按钮位置、排列和对齐。 |
| `retryAfter` | 429 主按钮等待的秒数。默认 5，传 0 可立即重试。可传入服务端实际给出的等待秒数。 |
| `onAction`、`busyAction` | 回调接收 `primary` 或 `secondary` 和当前状态码。异步操作期间可将 `busyAction` 设为对应按钮，完成后清除。 |

工作台按状态码分别保留本次编辑中的配置。登录、权限申请和重试使用本地演示数据，业务接入时由调用方处理导航、鉴权和请求。
