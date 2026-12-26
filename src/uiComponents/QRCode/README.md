# 二维码 QRCode

工作台入口为「实用工具 → 二维码」或 `/qr-code`。在顶部选择业务场景，调整右侧参数，点击「复制组件」或「收藏方案」。预览宽度切换和本地设备、网络、收银模拟不会写入业务配置。「状态模拟」会复制当前展示状态及已编辑的状态样式。

## 最小接入

把生成的 TSX 放到目标工程的 `src` 下。保留本目录（含 CSS Modules、mountains.svg）、`src/shared/icons`、`src/shared/network/context`、`src/shared/records/createRecordId` 和引用到的 `src/utils` 工具及其依赖。沿用本项目的 React 19、Ant Design 6、Zod、es-toolkit 和 Vite 的 SVG / CSS Modules 支持。无额外 Provider 要求。组件不依赖调试页、工作台、全局样式或其他 UI 组件。

```tsx
import { QRCode } from "./uiComponents/QRCode";

export default function LinkCode() {
  return <QRCode value="https://example.com/watch/04" size={224} icon="blocks"
    errorLevel="H" marginSize={4} caption tools
    states={{ expired: { title: "请更新分享码", icon: "timer", action: "重新获取" } }} />;
}
```

| 入口 | 使用场景 | 最小配置 |
| --- | --- | --- |
| `QRCode` | 普通文本、链接、状态模拟 | `value`，可传 `status`、`states`、`onRefresh` |
| `QRDownload` | APP 下载和引导页 | `config` 指定模式、名称、渠道与链接，`view` 选择二维码或引导页 |
| `QRSession` | 登录、门票核销、订单支付 | `config` 指定场景和可见信息，`source` 提供会话 |
| `QRShare` | 视频分享气泡、个人二维码名片 | `config.kind` 选 video 或 profile，`link` 传公开链接 |

### 通用样式与状态

后三种入口通过 `appearance` 接收 [QRAppearance](model.ts)。基础码直接传这些属性。默认使用 224 px、SVG、H 级纠错和四格静区。支持 `type="canvas"`、`color`、`bgColor`、`marginSize`、`bordered`、`boostLevel`、`theme`、`accent`、`radius`。窄容器内自动缩小。建议保留四格留白与足够对比度，按最终显示或印刷尺寸试扫。

- `icon` 可以是内置的 blocks、travel，完整的 HTTP(S) 图片地址或 PNG、JPEG、WebP 的 Base64 数据。工作台上传上限 4 MB，本地裁成 160 × 160。L 级隐藏图标，其他等级上限为码宽 22%。跨域图片须允许匿名读取才能导出。
- [qrStatuses](model.ts) 定义 ready、pending、expired、scanned、done、empty、offline、timeout、server。每种状态可覆盖 icon、image、color、size、title、description、show、action、actionIcon、actionImage。填写 image 优先显示图片，图标名来自共享图稿，none 隐藏图标。按钮需要有 onRefresh 回调。会话核对按钮与通用刷新按钮分开，避免把待核对操作重发。
- `caption` 在正常码下显示说明。`tools` 可选 true、png、svg。Canvas 需要导出时额外生成同值的矢量码，便于保存 SVG。空白、超过当前纠错等级字节容量或非 ready 状态不会渲染可扫描的图案。容量上限按字节模式保守计算。
- 仅将公开内容填入工作台。上传图片、文本和链接可能保存在本地方案及复制的源码中。会话由运行时数据源提供，切勿写入真实令牌。

## APP 下载

1. 在「下载配置」为 iOS App Store 和所需的 Android 渠道填写实际 HTTP(S) 地址。可配华为、小米、OPPO、vivo、Google Play、APK、备用下载页、客服和已安装应用的 HTTPS 唤起链接。上线前对跳转域名做白名单校验。
2. `split` 直接生成 iOS 和所选 Android 渠道两张码。`smart` 与 `landing` 只编码一个入口 URL。将这个地址部署到可公开访问的业务站点，服务端按平台推荐或重定向，也可以在入口页挂载 `view="guide"` 的组件。切换「复制与预览」可以分别复制出码端与引导页。
3. 引导页默认按浏览器信息推荐，允许 `platform` 指定 ios、android、wechat、pc。微信展示外部浏览器提示，未知设备允许手选。通过 `state` 告知已安装、失效、下架、维护、过期、限次或网络故障。用 `onRetry` 重新获取状态，`onNavigate(channel, url)` 可接管跳转。未传该回调时使用普通链接。是否成功唤起由操作系统和应用的链接配置决定。
4. 工作台使用 example.com 和本地打开次数。智能码和引导页的 `entryPolicy` 在复制代码中给出 ttlSeconds 与 maxOpens，0 表示不限。生产环境由入口服务签发标识、核验有效期、原子计数和记录访问，分平台直链不会经过这个服务。二维码本身无法回收已分发的链接，也无法确认是否完成安装。

## 业务会话

[session.ts](session.ts) 定义数据契约，[mock.ts](mock.ts) 提供演示账本。复制默认例子会创建一份独立 Mock。接入真实业务时给复制出来的 Example 传稳定的 `source`，或直接使用 QRSession，关闭 simulate。使用当前项目的 Axios 实例，按已登录用户和业务对象绑定服务端会话。接口可以由任意 HTTP 后端实现。

```tsx
import { QRSession, type QRSource } from "./uiComponents/QRCode";

export function Login({ source }: { source: QRSource }) {
  return <QRSession config={{ kind: "login", title: "我的应用", seconds: 120 }}
    source={source} pollMs={3000} timeoutMs={10000} />;
}
```

- `source(request, signal)` 接收 `{ kind, action, id?, operationId }`，返回 `Promise<QRSnapshot>`。把 signal 传给请求。首次 load 获取业务对象当前状态，refresh 请求新码，check 按原 id 和操作编号只读查询。加载接口应支持重复读取，不能因重新挂载产生重复订单。更换业务对象时更新 source 和组件 key。
- 快照包含非空 id、status，可选 value、message、expiresAt（毫秒时间戳）。ready 必须有可编码的非空 value。其他状态为 scanned、done、cancelled、blocked、failed、unknown、expired、empty。只有明确未执行才返回 failed。异常应抛出，未知结果返回 unknown。超时、回执丢失、核对失败或写入后响应格式错误时，只能核对原操作。服务端持久化待核对记录并在重新加载时恢复。
- 模拟端才显示 scan、confirm、cancel 等手机或验票操作。真实业务由商户、手机端或验票系统执行，展示端通过 check 或 pollMs 查询。pollMs 默认关闭，最短 1 秒。onChange 接收快照，onLockChange 可控制外层编辑。服务端须检查登录主体、票据、金额、有效期、会话绑定和幂等性，不可用前端显示结果授予权限或放行。
- 登录可体验手机确认、取消和过期。门票可模拟错场、未开场、已退款、过期、已核销和再次扫码。支付有微信、支付宝、云闪付三种示例，可分别模拟扣款后丢失回执与未扣款。演示码只包含 DEMO 文本。调试页网络面板可对读取二维码、扫码操作、核对扫码结果分别注入故障。

## 分享

视频气泡按秒写入链接的 `t`，保留其他查询参数和片段。关闭进度时移除 t。播放页自行读取和校验时间，无播放器硬依赖。传入 `onProgressChange` 后由调用端同步 config.progress。名片使用昵称、签名、主页和海岸、日落或松林主题，可导出 PNG。作品和个人信息仍需由目标站点执行访问权限检查。

## 独立验证

[专项脚本](../../../tests/qr-code-standalone.mjs)使用 Node 24、已有的 TypeScript、Vite 及环境中可解析的 Playwright 和 Chrome。只在内存中构建独立示例，网络请求被拦截，无需启动工作台。范围和结果见[独立复用记录](../component-copy-audit.md)。
