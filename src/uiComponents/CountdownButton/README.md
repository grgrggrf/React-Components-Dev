# 倒计时按钮 CountdownButton

工作台进入「加载与反馈 → 倒计时按钮」，路径 `/countdown-button`。先选开屏广告、视频片头或激励广告，再点「播放预览」。样式修改保留进度，切换场景、时长、校验方式、模拟响应或点击「重播」会创建新的演示任务。

## 选用模式

| 场景 | mode | 完成条件 |
| --- | --- | --- |
| 纯装饰开场、引导页 | local（默认） | 本地到时，或业务明确启用 allowEarly 后提前点击 |
| 开屏、片头之后访问受保护内容 | server | 业务服务端确认身份、任务、截止时间并返回放行回执 |
| 看广告领取权益 | reward | 业务服务端另外确认平台可信回执，完成幂等结算后返回 rewardVerified 为 true 的回执 |

任何人都可以在自己的浏览器改变画面、时钟或回调。前端无法强制观看，服务端计时也只能证明经过了一段时间。请在**获取受保护资源、发放权益的接口**再次校验授权，避免预先把受保护内容发到页面。不要把 onComplete、浏览器计时、媒体 ended 事件或页面展示的积分用作凭证。

## 最小接入

保留整个 `src/uiComponents/CountdownButton` 目录，包含样式、入口和 Mock。按原相对路径保留以下文件及其传递依赖。

- `src/shared/network/context.ts`、`src/utils/network/request.ts`、`src/utils/delay/delay.ts`
- `src/utils/clampFinite/clampFinite.ts`、`src/utils/clamp/clamp.ts`、`src/utils/isHexColor6/isHexColor6.ts`
- `src/shared/records/createRecordId.ts` 为 Mock 提供标识

沿用本项目的 React 19、Ant Design 6、es-toolkit、TypeScript 与 CSS Modules。React 需提供 useEffectEvent，TypeScript 配置支持导入 .ts 扩展名。无必需的 Provider，不需要 pages、广告插画或其他 uiComponents。复制示例按存放在 src 下生成，跨项目使用时调整导入路径。按钮对齐方式由外层容器负责，覆盖广告时可将容器绝对定位在播放器内并为手机安全区留白。

```tsx
import { CountdownButton } from "./uiComponents/CountdownButton";

export function Intro({ close }: { close: () => void }) {
  return <CountdownButton seconds={5} mode="local" allowEarly auto onComplete={close} />;
}
```

「复制组件」可选 Mock 示例或业务接口。Mock 示例用 useState 保持单任务内存状态，保留当前时长、无素材或缺少回执设置。业务接口版由外层传入 taskId 与稳定的 source，不包含演示故障。无论哪个版本，下载内容、跳转、刷新积分等业务动作都由接入者在 handleComplete 中实现。

## 常用参数与状态

| 参数 | 含义 |
| --- | --- |
| seconds | 默认 5 秒，范围 0 到 86400，支持毫秒精度。远端模式用作进度总长，等待时间取服务端返回的 remainingMs |
| taskId、source | server 和 reward 必填。相同任务复用同一 source，避免每次渲染重建。切换用户或登录会话时同时换组件 key 和数据源，避免沿用旧状态 |
| paused | 暂停页面计时和进度动画，保留剩余毫秒。不会暂停真实服务端，也不会取消在途请求。工作台暂停另行冻结模拟时钟 |
| auto、allowEarly | 默认均关闭。auto 到时自动执行一次。allowEarly 仅本地模式允许提前点击，开启后等待时显示操作文案 |
| variant、motion | ring 环形、bar 底部线条、wide 通栏。长于 99 秒的等待使用线条。motion 默认开启，尊重系统减少动画偏好 |
| waitingText、readyText、completedText、emptyText | 等待数字后缀、可点击、完成、无内容文案。显示服务端拒绝原因时只接受可公开的纯文本 |
| accent、opacity、radius、className | 六位十六进制颜色、等待底色不透明度 0 到 1、圆角 0 到 48 像素、根元素附加类 |
| onStatusChange | 返回 phase、剩余整秒 remaining 和可选提示 message。仅 counting 可将 remaining 解释为正在递减的时间 |
| onComplete | 本地返回 status 为 local，远端返回 CountdownGrant。同次挂载的同一任务只通知一次，重新挂载可能读到既有回执，服务端仍需去重 |

常见流程为 opening → counting → ready → claiming → done。自动模式可跳过 ready。本地模式不发请求。首次空结果进入 empty，可重新加载。失败进入 retry。申请超时、断网、丢回执或响应异常时，点击「核对结果」进入 checking。pending 允许继续核对，已结算返回原回执，未执行返回 waiting。核对或申请后仍需等待时，下一次申请由用户触发。失败不会降级成本地放行。

## HTTP 适配器示例

以下路径为示例，需自行对接后端。复用项目 `axiosPost`、同源代理和登录配置，所有操作传递 AbortSignal。请求默认超时 10 秒。取消等待无法撤销已提交的写入。

```tsx
import { axiosPost } from "./services/axios";
import { CountdownButton, type CountdownReply, type CountdownSource } from "./uiComponents/CountdownButton";

const source: CountdownSource = {
  open: (taskId, signal) => axiosPost<CountdownReply>("/countdowns/open", { taskId }, { signal }),
  claim: (session, signal) => axiosPost<CountdownReply>("/countdowns/claim", session, { signal }),
  check: (session, signal) => axiosPost<CountdownReply>("/countdowns/check", session, { signal }),
};

export function AdGate({ taskId, refresh }: { taskId: string; refresh: () => void }) {
  return (
    <CountdownButton mode="reward" taskId={taskId} source={source}
      seconds={15} waitingText="秒后领取" readyText="领取积分" onComplete={refresh} />
  );
}
```

请求类型和返回联合类型见 [types.ts](./types.ts)。支持任何实现相同 HTTP 合约的后端。返回体均含 taskId。除首次无素材外，必须携带非空 sessionId。

| 操作 | 必要行为 |
| --- | --- |
| open | 按当前认证主体与业务任务创建或恢复会话。服务端决定可参与条件、广告位、截止时间与有效期。重复打开应返回原进度或原结果。无可用素材返回 status 为 empty，由业务决定是否提供无广告入口 |
| claim | 接收 taskId、sessionId。验证用户、会话归属、有效期、业务状态和服务端时间。时间未到返回 waiting 和整数 remainingMs。拒绝返回 denied 与安全提示 reason |
| check | 只读查询相同会话。处理中返回 pending，未执行返回 waiting 和 remainingMs，已完成返回原 granted |
| granted | 必须有非空 receiptId。激励任务额外要求 rewardVerified 为 true。前端只验证响应结构和任务绑定，不保存密钥或服务端签名密钥材料 |

业务服务端应按用户与业务任务做原子去重，并校验广告平台签名、事件唯一性、任务与用户绑定、奖励类型和数量。跨标签、重载、重复回调也只能入账一次。平台不支持可信回调时，不应仅凭前端事件发放有价值的奖励。服务端校验工作流可参阅 [OWASP REST 安全指南](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)。平台验签的具体示例见 [Google AdMob SSV 文档](https://developers.google.com/admob/android/ssv)，实际接入以所选广告平台和 Web 支持范围为准。页面仍需独立防范脚本注入，避免执行不可信脚本和直接渲染外部 HTML。

## 演示与排查

- [mock.ts](./mock.ts) 在单个实例内记录截止时间、会话和一次性结果。刷新后丢失，不能当作安全边界。[scenario.ts](../../pages/CountdownButtonShowcase/scenario.ts) 仅用于调试页，不包含真实广告 SDK、签名验证或持久化。
- 倒计时期间选择清零、强行启用、隐藏画面、调快本地时间或伪造回调。演示冻结当前进度，模拟页面变化，再向页内 Mock 发起提前申请。用「恢复并继续」返回正常预览。重放旧凭证应被拒绝，正常完成后「再次请求」应返回相同回执。
- 激励广告选择「缺少平台回执」，到时申请应被拒绝，积分仍为零。点击「模拟收到平台回执」并在画面上重试。演示中的 10 积分只为展示，不写入账户。
- 平台回执与 HTTP 响应是两件事。要模拟已结算但响应丢失，在上方「网络与异常模拟」选择「申请放行」和「执行后丢失回执」，应用后走完正常流程，再点「核对结果」。读取故障请先应用再重播。预设篡改操作直接调用页内 Mock，故障面板作用于真实组件的三个请求。
