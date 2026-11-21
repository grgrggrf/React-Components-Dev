# AuthForm 登录与注册

在工作台「输入与选择 → 登录与注册」（`/auth`）选择表单风格，再配置登录、注册账号和获取验证码三个操作。点击「复制组件」可获得含导入、当前参数、适配器和 React 入口的 TSX 示例。示例默认从同级的 `./uiComponents` 导入。

## 组件用法

```tsx
import { useState } from "react";
import { AuthForm, createAuthConfig, createDemoAuthAdapter } from "./uiComponents";

const config = createAuthConfig("paper");
config.policies.login.fixed = "managed";
config.visibility.account.style = "both";
config.buttons.login.label = "进入文档";

export default function Example() {
  const [adapter] = useState(createDemoAuthAdapter);
  return <AuthForm config={config} adapter={adapter} demoTools />;
}
```

| 参数 | 用途 |
| --- | --- |
| `config` | 通过 `createAuthConfig("landscape" / "mobile" / "paper")` 取得完整默认值。可设置初始登录或注册视图、账号方式、文字、占位符、图标及外观。 |
| `adapter` | 接收稳定的 `AuthAdapter` 实例，负责出题、验题、发码、登录、注册和找回密码。 |
| `onSuccess(context)` | 登录或注册成功后执行。业务页面可在这里刷新用户资料或跳转。 |
| `renderManagedChallenge({ challenge, onProof })` | 接入验证服务商的前端控件，将服务商签发的响应交给 `onProof`。初始化参数可经 `challenge.providerData` 传入。 |
| `demoTools` | 显示演示提示和虚构资料填充入口。默认关闭。文案与图标编辑由工作台提供的 `onTextChange`、`onBrandClick` 开启。 |
| `onViewChange(mode, channel)` | 用户切换表单或凭证方式时通知宿主。 |
| `ref` | 可调用 `focusAction(action)` 定位按钮，或用 `validate()` 检查当前字段。 |

字段使用 React Hook Form 校验，可选择字段文字、气泡或顶部汇总。获取验证码只检查收件账号。注册密码至少 8 位，需要再次确认。短信预设按中国大陆 11 位手机号校验。

### 按钮验证策略

三个操作各有一份 `policies`。表单通过所需字段的校验后才请求挑战。

- `mode: "off"` 直接继续。固定模式使用 `fixed` 指定的题型。随机模式从 `pool` 的 1 至 4 个候选中抽一道。
- 顺序点图、托管式验证、灯阵回放、光轨截停支持固定或随机。图片字符码可作为固定题型。
- `placement` 控制居中弹层或表单内展开。`mask` 与 `maskOpacity` 控制遮罩和 0–100% 的不透明度。
- 工作台支持单独配置各字段默认可见性及切换控件，默认只有密码显示眼睛按钮。动漫和 Q 版品牌图标默认按原图比例渲染，选用高清时保留源图细节。

## 接入 HTTP 后端

组件请求 JSON 接口，数据库访问由服务端处理。C#、Java、Go 等服务可以实现下列契约，也可以按现有 API 实现自己的 `AuthAdapter`。提供 `confirmDevice` 回调后，表单会显示通行密钥入口。

```tsx
import { AuthForm, createAuthConfig, createHttpAuthAdapter } from "./uiComponents";

const config = createAuthConfig("paper");
const adapter = createHttpAuthAdapter({ baseUrl: "/api/auth" });

export default function AccountEntry() {
  return <AuthForm config={config} adapter={adapter} />;
}
```

默认相对于 `baseUrl` 发送以下 POST 请求。所有操作共享的上下文包含 `action`、`mode`、`channel` 和 `account`。时间均为 Unix 毫秒。

| 接口 | 请求 | 成功响应 |
| --- | --- | --- |
| `challenges` | 操作上下文 | `{ challenge: { id, expiresAt, method, ... } }`；服务端允许跳过时返回 `{ challenge: null }` 或 HTTP 204 |
| `challenges/verify` | 上下文、`challengeId`、`answer` | `{ ticket: "一次性凭证" }` |
| `codes` | 上下文、`ticket` | `{ resendAt: 绝对时间戳 }` |
| `login`、`register` | 上下文、`ticket`，及当前方式需要的 `password`、`code` 或 `deviceProof` | HTTP 2xx，可通过 HttpOnly Cookie 建立会话 |
| `password/reset` | `{ email }` | HTTP 2xx，向用户显示统一的找回密码提示 |

可用 `paths` 覆盖各接口路径，传入 `fetch` 添加既有项目的请求头或 CSRF 令牌。错误响应可返回 `{ message: "可向用户展示的说明" }`。组件将取消信号传给 API，并丢弃过期响应。通行密钥使用 `confirmDevice(context, signal)` 接入业务的 WebAuthn 创建或认证流程，再由后端核验设备凭证。

本地适配器在内存中演示交互，密码登录使用演示资料，获取验证码会显示模拟码。正式环境由后端决定验证策略，校验服务商凭证、会话和操作绑定，执行发码频率控制、验证码过期及一次性消费。字符码可由后端返回 `imageUrl` 展示题图。组件库提供的前端演示题用于体验流程，真实的防自动化能力取决于服务端和验证服务商。
