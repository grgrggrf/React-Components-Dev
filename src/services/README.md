# 组件数据源与 HTTP 接入

演示和复制示例默认用前端数据。业务项目在组件外创建稳定的数据源，或传入受控数据和事件回调。页面卸载或删除后，组件仍然可以从宿主项目接收数据。C#、Java、Go、PHP、Node.js 等服务只需遵循约定的 HTTP 请求和响应格式。数据库访问、持久化、权限判定和实际审核由服务端完成。

| 组件 | 前端演示 | 业务接入点 |
| --- | --- | --- |
| [评论区](../uiComponents/CommentSection/README.md) | 内存中的评论、角色、审核和图片 | `source` 可传 [createHttpCommentSource](../api/comments.ts)，也可实现 `CommentSource` |
| [登录注册](../uiComponents/AuthForm/README.md) | `createDemoAuthAdapter()` | `createHttpAuthAdapter({ baseUrl: "/api/auth" })` 或自定义 `AuthAdapter` |
| [管理表格和可编辑工作表](../uiComponents/BusinessTable/README.md) | 本地行数据 | `TableSource.load/save/exportExcel`，附件中的 File 要用 FormData 上传 |
| [浏览历史](../uiComponents/BrowsingHistory/README.md) | 本地记录 | `BrowsingHistoryStore` 负责查询、记录、开关和删除 |
| 选集、懒加载分页 | 数组或模拟分批加载 | `EpisodeSource.loadRange`、`loadPage`，请求传递 AbortSignal |
| 头像 | 示例头像和模拟审核 | `onSubmit` 上传文件、`onSelectPreset` 保存预设 ID，使用 `review` 和 `src` 回填审核结果 |
| [视频播放器](../uiComponents/VideoPlayer/README.md) | 示例弹幕、本地屏蔽词和模拟转写 | `comments`、`onSend`、`onDanmakuAction`、`blockedWordsApi`、`portraitSocial` 和 `transcriptionEndpoint` |
| [主题](../uiComponents/Theme/README.md) | 设备时间和指定时区 | `getServerTime` 读取带时区的 `utcTime` |
| 搜索、评分、下拉框、轮播、步骤、导航等 | 本地列表、数值和操作 | 宿主通过 props 传入结果，回调发起请求并更新状态。已过滤的搜索结果设置 `filterSuggestions={false}` |

## 共用请求配置

`axiosInstance`、`axiosGet`、`axiosPost` 均为具名导出。后两个函数返回 `response.data`。默认地址为同源 `/api`，超时 10 秒。需要单独部署时，在 Vite 项目的 `.env.local` 配置公开地址并重启开发服务。原来使用本机 7234 端口的项目可以这样保留原地址。

```dotenv
VITE_API_BASE_URL=https://localhost:7234/api
```

配置地址只影响走这个实例的相对请求。登录适配器、主题时间和语音转写有各自的显式地址。设置变量不会自动把任何 Mock 切到线上。业务 API 在 `src/api/` 中转换返回结构，例如把 `{ code, data, message }` 中的业务错误转为拒绝的 Promise，再把成功数据传给组件。接口失败时请保留失败状态，避免写入操作显示虚假成功。

```ts
import { axiosGet, axiosPost } from "../services/axios";

interface User {
  id: number;
  name: string;
}
interface CreateUser {
  name: string;
}

// GET 查询参数会放入 URL。可按需指定第二个泛型约束参数类型。
const users = await axiosGet<User[]>("/users", { page: 1, pageSize: 10 });

// POST 数据作为请求体；JSON 对象由 Axios 负责序列化。
const user = await axiosPost<User, CreateUser>("/users", { name: "小明" });

// 按需传原生 Axios 配置，例如自定义请求头、超时和取消信号。
const controller = new AbortController();
const request = axiosGet<User[]>("/users", undefined, {
  signal: controller.signal,
  timeout: 5000,
  headers: { "X-Request-Source": "demo" },
});
controller.abort();
try {
  await request;
} catch (error) {
  // 判断 axios.isCancel(error)；其余网络错误、超时、非 2xx 响应也从这里处理。
}
```

单次请求可通过第三个参数覆盖 `baseURL`。跨域和 HTTPS 证书由后端及部署环境处理。

泛型只是 TypeScript 编译期约束，不能验证服务器返回的数据。真实服务返回什么结构，应按照实际接口声明类型；需要运行时校验时可在业务 API 层使用 Zod。下载文件可以传入 `responseType: 'blob'` 并将响应类型设为 `Blob`。

业务 API 放在 `src/api/`，组件不直接创建 Axios 实例。此封装不会重试请求，不会自动登录或刷新凭证；这些行为需要根据后端协议单独设计。

## 由你手动测试

1. 先在终端执行 `npm run lint` 和 `npm run build` 检查代码。
2. 准备你自己控制的测试后端，提供 `GET /users?page=1` 和 `POST /users`；让服务允许当前前端来源跨域。在临时页面或业务 API 中调用上面的示例，并通过第三个参数的 `baseURL` 指向该测试服务。
3. 在浏览器开发者工具 Network 中确认 GET 的查询字符串、POST 的 JSON 请求体，以及结果是否与服务响应体完全一致。不要使用真实用户资料。
4. 令后端返回 400 或 500，确认调用方 `catch` 能收到 Axios 错误，`axios.isAxiosError(error)` 为 true，HTTP 状态可从 `error.response?.status` 读取。
5. 使用会延迟响应的测试接口，分别设置较短 `timeout`、调用 `AbortController.abort()`，确认请求被拒绝，取消请求可由 `axios.isCancel(error)` 判断。
6. 不传 `baseURL` 时，确认请求使用当前环境的地址或同源 `/api`。
