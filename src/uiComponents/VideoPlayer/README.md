# VideoPlayer 视频播放器

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。后续新增的分清晰度下载和作者权限尚未运行验收。

在工作台「实用工具 → 视频播放器」调整参数后，点击「复制组件」，把代码放在与 `uiComponents` 同级的 TSX 文件中即可使用当前配置。示例带有关联选集和演示字幕。只需要播放器时，可以直接使用下面的写法。

```tsx
import { VideoPlayer, type VideoSource } from "./uiComponents/VideoPlayer";

const source: VideoSource = {
  kind: "file",
  defaultIndex: 1,
  variants: [
    { label: "1080P", src: "/media/coast-1080.mp4" },
    { label: "720P", src: "/media/coast-720.mp4" },
  ],
};

export default function WatchPage() {
  return <VideoPlayer
    videoId="coast-06"
    source={source}
    allowDownload
    title="第 06 集　风暴之后"
    poster="/media/coast-cover.webp"
    rates={[0.75, 1, 1.25, 1.5, 2, 3, 5]}
    defaultRate={1}
    defaultVolume={70}
    menuDirection="up"
    playButtonPosition="center"
    buttonScale={125}
    buttonBackground="#29444e"
    buttonColor="#fff2db"
    accentColor="#72d6f2"
    comments={[{ id: "c1", time: 2, text: "灯塔出现了" }]}
  />;
}
```

将示例资源地址替换为自己的片源。独立移植需要 React 和 React DOM 19.2 或更高的兼容版本、`hls.js`、`@ant-design/icons`、Axios、`es-toolkit`、CSS Modules 和静态图片导入支持。保留 `uiComponents/VideoPlayer`、`services/axios.ts`、`shared/network/context.ts` 和 `shared/icons` 中的 `MediaIcon.tsx`、`CommonIcon.module.css`、`LICENSE.lucide`。同时复制 `src/utils/` 下的 `formatDuration`、`readStoredJson`、`clampFinite`、`clamp`、`network`、`delay`、`resolveHttpUrl` 和 `downloadBlob` 目录。请求上下文自带默认实现，可脱离工作台运行。依赖安装见[工具迁移指南](../../utils/MIGRATION.md)。

在调试页关闭「显示关联选集」后复制，示例只引入播放器，仍能按列表自动连播。开启后，示例另外引入 `EpisodeDirectory` 显示集数网格。

## 片源与清晰度

- `kind: "file"` 支持浏览器可解码的视频文件，例如 MP4、WebM。每个清晰度对应同一视频的一份编码文件。单个地址只显示该档，多档之间切换会尝试续播到原来的时间。
- HLS 源使用 `source={{ kind: "hls", src: "/media/master.m3u8" }}`。播放器按需加载 hls.js，从清单读取可选档位。在只能原生播放 HLS 的环境中，清晰度交由浏览器自动选择。
- `videoId` 标识一集内容。切集时更换 ID，同一集切画质时保持 ID，多个分集共用一个 URL 也能分别从头播放。
- `captions` 接受 WebVTT 字幕，例如 `[{ src: "/subs/zh.vtt", label: "中文", lang: "zh" }]`。使用跨域字幕时，配置原生视频元素的 `crossOrigin="anonymous"`，并让资源服务器返回相应的 CORS 响应头。

## 按清晰度下载

点击播放器底部的下载图标，选择所需档位。上述示例默认播放 720P，可以直接下载 1080P，播放地址和进度保持不变。建议文件名由标题和清晰度组成，例如 `风暴之后-1080P.mp4`。实际文件名和保存位置以浏览器及服务器响应为准。

- `allowDownload` 控制整个播放器，`authorAllowsDownload` 控制当前视频，两项默认开启。任一值为 `false`，或缺少可用文件、视频损坏或下架时，下载按钮显示锁徽记。点击后说明受限原因，不展示下载档位。此前用 `allowDownload={false}` 隐藏入口的项目请注意这一显示变化。
- 工作台的「模拟视频作者」可以为每集选择「可下载」或「不开放下载」。切集、收藏方案和复制代码均保留该设置。业务项目从接口读取每集的权限，例如 `<VideoPlayer source={episode.source} authorAllowsDownload={episode.authorAllowsDownload} />`。作者设置只影响下载，不影响播放和切换画质。
- 文件源默认使用各档 `variants`，单档也可下载。按集传 `source.downloads` 可覆盖默认列表，只列出允许下载的完整文件，传 `[]` 关闭该集下载。每项包含 `label`、`src` 和可选 MIME 类型 `type`。HLS 需另配完整文件，播放器不会下载播放清单、拼接分片或转码。

```tsx
const stream: VideoSource = {
  kind: "hls",
  src: "/media/coast/master.m3u8",
  downloads: [
    { label: "1080P", src: "/downloads/coast-1080.mp4" },
    { label: "720P", src: "/downloads/coast-720.mp4" },
  ],
};
```

同源文件和本地预览交给浏览器管理，进度与失败原因请看浏览器下载列表。跨域文件通过项目 Axios 实例请求，需要服务器允许 CORS，`crossOrigin="use-credentials"` 时携带凭据。收到完整 Blob 后才交给浏览器保存，等待上限为 30 分钟。已知总大小时显示百分比，下载中可取消，失败后可重新选择档位。切集、关闭下载或卸载播放器会中止尚在读取的跨域文件。

大文件建议由同源下载接口返回文件流和 `Content-Disposition: attachment`，避免页面缓存整片。前端开关只控制交互，服务端需逐档校验权限，未授权时不要下发独立下载链接。已交给浏览器的下载无法通过切换开关撤回。跨域请求返回 401 或 403 时会显示锁徽记和对应档位的错误，保留其他档位和重试入口。工作台会将片源及下载地址写入收藏和复制代码，请用示例地址，业务运行时再获取授权地址。

工作台第 4 集提供 1080P、720P 和 576P。可在「自定义本集片源」输入下载文件，点击「应用片源」。在网络模拟中选择「下载视频」可单独模拟跨域请求失败。

## 加载、重试和片源状态

在工作台「播放状态模拟」演示 01:00 → 15:23。样片时长各异，演示用海岸封面和本地时钟，默认 2 秒就绪，耗时可调到 0.1–3 秒。选择「视频加载中」可定格，选择「演示跳转超时」会等待实际设置的超时时长。选「真实播放」或切集退出。真实媒体的加载由浏览器和 HLS 事件驱动。

在「播放器参数 → 加载与异常提示」选中状态或按钮，点击「预览此项」后编辑。复制示例保留文字、图标 JSX、计时、联系入口和当前集明确指定的不可用状态。定格、演示时钟和临时网络故障不会写入业务配置。使用图标库时，按生成的 import 保留相应的图标组件，或直接传业务自己的 React 节点。

```tsx
import { LoadingOutlined, WarningOutlined, RedoOutlined } from "@ant-design/icons";
import { VideoPlayer, type VideoPlayerProps, type VideoProblem } from "./uiComponents/VideoPlayer";

const feedback: VideoPlayerProps["feedback"] = {
  delayMs: 250, timeoutMs: 10000, metadataTimeoutMs: 30000,
  iconSize: 48, maskOpacity: 38, showTime: true,
  states: {
    loading: { icon: <LoadingOutlined spin />, title: "正在加载视频…" },
    timeout: { icon: <WarningOutlined />, title: "视频加载失败", description: "已等待 {seconds} 秒，请重试。" },
    damaged: { title: "视频已损坏", description: "请联系作者或客服修复。" },
  },
  actions: {
    retry: { icon: <RedoOutlined />, label: "再试一次" },
    back: { label: "回到 {from}" },
    support: { icon: null, label: "提交工单" },
  },
};

export function Watch({ episode, openTicket }: {
  episode: Pick<VideoPlayerProps, "videoId" | "title" | "source" | "availability">;
  openTicket: (problem: VideoProblem) => void;
}) {
  return <VideoPlayer {...episode} feedback={feedback} onContactSupport={openTicket} />;
}
```

| 参数 | 行为 |
| --- | --- |
| `availability` | 业务接口确认的 `available`（默认）、`empty`（未发布片源）、`damaged`（损坏）、`missing`（原文件缺失）、`removed`（已下架）。不可用时保留页面和选集，不挂载视频、封面或字幕。没有 URL 时可传 `source={{ kind: "file", variants: [] }}`。省略状态且地址全空时沿用 `emptyText`。 |
| `feedback.delayMs` | 0–3000 毫秒，默认 250。就绪早于提示时不闪烁。鼠标或触摸拖动先预览，松手提交，连续跳转只等待最后一个目标。 |
| `feedback.timeoutMs`、`metadataTimeoutMs` | 均为 1000–120000 毫秒。跳转与播放中卡顿默认 10 秒，首次或重新加载元数据默认 30 秒。暂停时只需目标帧，播放时等待可继续播放。超时可重试目标位置，跳转前后位置不同时还可返回原进度。恢复会尝试保留倍速、画质、音量和播放意图，浏览器限制自动播放时需手动播放。 |
| `feedback.states` | 按 `loading / timeout / offline / network / server / unknown / empty / damaged / missing / removed` 单独设置 `icon / title / description`。留空标题回落到默认值，说明传空字符串隐藏。自定义空态标题优先于 `emptyText`。 |
| `feedback.actions` | 按 `retry / back / author / support / next` 设置 `icon / label`。状态与按钮图标均接受 ReactNode，传 `null` 隐藏，省略用内置图标。标题、说明和按钮支持 `{from}`、`{target}`、`{seconds}`，未知时间显示「—」。 |
| `feedback.iconSize / maskOpacity / showTime` | 图标大小 24–96 px，默认 48。加载遮罩 0–100%，默认 38%，错误时加深。默认显示跳转起止时间，省略的字段沿用内置样式。 |
| `onContactAuthor / onContactSupport` | 按需提供，回调接收 `{ reason, videoId?, title?, time? }`，时间单位为秒。损坏、缺失可联系作者和客服，下架及原因未知可联系客服。未传回调隐藏对应按钮。工作台与复制示例只预览草稿，实际发送需接入自己的消息或客服服务。下一集受限时省略 `onNext`。 |

服务端负责鉴权和返回业务状态。原生媒体通常无法提供具体 HTTP 状态，单个 404、签名过期或解码失败不能证明永久缺失、下架或文件损坏。播放器仅据可用信号显示网络、超时、服务异常或未知错误。更新片源和状态后可重新播放。

## 交互参数

### 已有字幕自动翻译（方案 A）

在「播放设置 → 字幕」选择带 `AI` 徽记的目标语言即可开始翻译。原字幕继续使用已有时间轴，整轨译完后切换显示。关闭菜单时翻译继续，选择其他语言或关闭字幕会取消当前任务。再次选择已生成的语言可复用本次播放中的译轨。

```tsx
<VideoPlayer
  source={source}
  captions={[{ src: "/subs/zh.vtt", lang: "zh", label: "中文", origin: "human" }]}
  captionTranslationMode="browser"
  captionTranslationTargets={[{ lang: "en", label: "English" }, { lang: "ja", label: "日本語" }]}
  captionTranslationBadge="AI"
/>
```

- `captionTranslationMode` 默认是 `"off"`。选择 `"browser"` 后，播放器优先使用第一条未标为机翻的 WebVTT 字幕作为原文；全部标为机翻时使用第一条。没有源字幕时，方案 A 不提供翻译选项。
- `captionTranslationTargets` 接受语言标记和显示名称。默认提供中、英、日、韩，菜单会过滤源语言和已有的同语言机翻轨。人工与机翻轨可同语言并存。
- 播放器生成的译轨自动显示徽记。外部译轨可设置 `origin: "machine-translated"` 显示同款徽记。省略来源时保持普通字幕显示。徽记文字默认 `AI`。
- 翻译在支持 Translator API 的浏览器中执行，首次使用可能需要下载语言包。设备或语言对不可用时可继续使用已有字幕。

### 从录播原声生成字幕（方案 C）

在调试页「字幕翻译」选择「C · 从视频原声生成字幕」。默认选择前端模拟，打开「播放设置 → 字幕」并点击「载入模拟转写字幕」，即可使用本地示例预览字幕和翻译流程。模拟模式不分析实际音轨。

将「转写数据源」切换为「后端接口」后，点击「从视频原声生成字幕」才会请求服务。成功后显示原语言和「自动转写」徽记。支持浏览器翻译的设备可以继续选择带 `AI` 徽记的目标语言。复制代码时会保留所选数据源。直接使用组件时，若省略 `transcriptionMode`，填写了 `transcriptionEndpoint` 就使用该接口，否则使用前端模拟。

```tsx
<VideoPlayer
  source={source}
  videoId="episode-01"
  captionTranslationMode="speech"
  transcriptionMode="http"
  transcriptionEndpoint="/api/video/transcribe"
  captionTranslationTargets={[{ lang: "zh", label: "中文" }, { lang: "en", label: "English" }]}
/>
```

独立移植播放器时请一并复制 `src/services/axios.ts` 并安装 Axios。服务地址支持同源相对路径和绝对 URL。

**本地运行转写服务**（从项目根目录执行，使用装有 Python 3.11 或 3.12 的环境）：

```powershell
py -3.11 -m venv services/video-transcription/.venv
services/video-transcription/.venv/Scripts/python.exe -m pip install -r services/video-transcription/requirements.txt
services/video-transcription/.venv/Scripts/python.exe -m uvicorn server:app --app-dir services/video-transcription --host 127.0.0.1 --port 8765
```

Vite 开发服务器会把默认接口转发到本机 8765 端口。首次识别时服务会下载 faster-whisper 的多语言 `base` 模型，也可以将环境变量 `WHISPER_MODEL` 指向已下载的模型目录。关闭浏览器请求会取消本次结果的显示，已经开始的服务端识别会继续完成并缓存。本地服务单次处理一个视频，在本进程内保留最近 16 份结果。

**接入业务视频。** 在 `services/video-transcription/media.json` 登记片源，键是浏览器解析后的绝对 URL（多画质取第一项，HLS 取播放列表地址），值是转写服务器可读的本地媒体文件或可信录播地址。可以给 HLS 配置同一时间轴的音频文件。修改登记后重启服务。生产环境应在已有业务后端校验观看权限，并将同源接口转发给内部转写服务。

**替换成自己的后端。** 将 `transcriptionEndpoint` 指向接收 JSON 的 POST 接口即可。请求为 `{ "videoId": "episode-01", "source": "https://media.example.com/01.mp4" }`，成功返回 `{ "lang": "en", "vtt": "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nHello!\n" }`。语言使用实际识别出的语言标记。失败时可返回非 2xx 状态和 `{ "detail": "可展示的错误说明" }`。

### 播放器参数

| 参数 | 用途 |
| --- | --- |
| `showRepeatDanmaku` | 默认开启。在画面顶部居中显示重复的弹幕原文与次数，如「这个镜头很漂亮 ×5」。多个内容同时达标时，显示最近收到一条弹幕的那组。 |
| `repeatDanmakuWindowSeconds` | 以当前播放位置往回统计的秒数，默认 10，范围 1–120。暂停时计数停留，跳转后按新位置统计。 |
| `repeatDanmakuThreshold` | 显示计数所需的最少条数，默认 5，范围 2–100。仅统计可见弹幕，忽略首尾空格、英文字母大小写和全半角差异。窗口内条数低于阈值时，该组退出提示。 |
| `rates`、`defaultRate` | 自定义可选倍速和初始值，范围大于 0 且最高 5×。界面显示设备实际采用的速度。 |
| `menuDirection` | `up` / `down` 控制清晰度与倍速菜单的展开方向。桌面悬停展开，触屏点按展开。 |
| `defaultVolume` | 初始音量 0–100。音量菜单展开后再次点击可静音，再次点击恢复之前的音量。部分手机通过系统按键调节音量。 |
| `buttonBackground`、`buttonColor`、`accentColor` | 控制按钮底色、文字和图标颜色、进度条和选中项的强调色。 |
| `progressThumbIcon` | 播放进度滑块图标，默认使用圆点。可传入字符、SVG、图片或图标组件，例如 `progressThumbIcon={<img src="/icons/star.svg" alt="" />}`。 |
| `progressThumbSize` | 自定义滑块图标尺寸，单位 px，范围 12–48，默认 24。 |
| `buttonScale`、`borderRadius` | 播放器按钮缩放 75%–200%，画面圆角 0–60 px。 |
| `showTitleWhenPaused` | 默认 `true`，待播、暂停和播放结束时在画面上显示 `title`。设为 `false` 可隐藏画面标题。 |
| `playButtonSize` | 画面播放按钮直径，32–128 px，三角图标随按钮等比缩放。省略时跟随 `buttonScale`。底部控制栏仍由 `buttonScale` 调整。 |
| `playButtonPosition`、`playButtonX`、`playButtonY` | 使用 `default`、`center` 或 `custom`。自定义位置按画面宽高的百分比设置。 |
| `showDanmaku`、`defaultDanmakuOpacity`、`danmakuFontSize` | 控制弹幕功能、默认透明度 0–100、字号 12–32 px。鼠标悬停某条弹幕时，只暂停该条。 |
| `allowDanmakuLikes`、`allowDanmakuBlocking` | 分别开启单条弹幕的点赞和屏蔽，默认均开启。再次点赞可取消；屏蔽后可撤销，或从「已屏蔽的弹幕」中恢复。 |
| `defaultDanmakuArea` | 初始显示区域。默认 `"full"`。传入 `{ zones: ["top", "bottom"] }` 可留出中间画面；传入 `{ start: 25, end: 80 }` 可按百分比划定范围，最小跨度为 20 个百分点。 |
| `danmakuArea`、`onDanmakuAreaChange` | 受控显示区域及其变更回调。可用区域排除覆盖在视频上的播放控件；全屏时在「播放设置」内也能调整。 |
| `comments`、`onSend` | 弹幕包含 `id`、`time`（秒）、`text`。未配置回调时本地显示。可通过 `onSend(comment, videoId)` 返回保存请求的 Promise，失败保留输入，成功后显示。若后端更换 ID，返回保存后的完整弹幕。 |
| `portraitSocial.onReactionChange` | `(kind, selected, videoId)` 接收收藏或点赞操作。返回 Promise 时等待成功后更新，失败保留原状态。传入受控的 `favorite` 或 `liked` 时，由宿主同步回填。 |
| `autoPlay`、`autoNext`、`onNext`、`onAutoNextChange`、`onEnded` | 控制起播与连播。业务页在 `onNext` 中切换片源；末集或下一集受限时省略此回调。 |

点击视频画面或在画面获得焦点时按空格可以播放或暂停。手机进入全屏时，`fullscreenDirection` 默认按视频实际宽高选择方向（`auto`），也可指定 `portrait` 或 `landscape`。竖向视频可从右上角的手机图标切换方向。`allowDirectionChange` 控制切换入口，`rememberDirection` 控制是否在本次播放器使用期间记住每集的选择。浏览器不支持原生全屏时使用页内全屏。

竖屏时中央和底部都可以播放或暂停。中央按钮沿用横屏的尺寸。右下角「重试」重新加载当前片源，并在媒体可用时恢复进度和倍速。

| 竖屏参数 | 用法 |
| --- | --- |
| `swipeEpisodes` | 默认开启。下滑调用 `onNext(playing)`，上滑调用 `onPrevious(playing)`。业务页切换本集的 `source`，可用回调中的播放状态设置新一集的 `autoPlay`。 |
| `nextUnavailableMessage`、`previousUnavailableMessage` | 省略对应切集回调时显示边界提示，默认分别是「当前为最后一集」和「当前为第一集」。可替换为访问受限等业务提示。 |
| `showPortraitActions`、`portraitSocial` | 默认显示收藏、评论、点赞、分享。可传入计数、评论和本集分享链接。通过 `favorite`、`liked` 和 `onReactionChange` 对接业务状态。图标使用项目已有的 `@ant-design/icons`。 |

示例的「选择本地视频」使用浏览器对象 URL 临时替换当前集。复制后的示例可以重新选文件，部署时可将业务视频地址直接传给播放器。

进度条和播放按钮覆盖在视频底部。布局按播放器实际宽度调整，540px 及以下可在「播放设置」调节音量，420px 及以下也在此选择播放清晰度。紧凑布局和全屏下，底部工具栏的菜单向画面内展开。

## 单条弹幕互动

桌面悬停、手机轻点或键盘聚焦弹幕即可打开操作菜单。键盘按向下箭头进入菜单，Esc 关闭。单条屏蔽按弹幕 ID 生效，相同文字的其他弹幕仍可显示；屏蔽词继续按文本匹配。

```tsx
<VideoPlayer
  source={source}
  videoId="coast-06"
  defaultDanmakuArea={{ zones: ["top", "bottom"] }}
  comments={[{ id: "lamp", time: 2, text: "灯塔亮起来了", likeCount: 18, liked: false }]}
/>
```

默认互动记录按视频 ID 存在当前浏览器。接入账户服务时，为每条弹幕传入服务端的 `likeCount`（含自己的点赞）、`liked` 和 `hidden`，同时传入 `onDanmakuAction`。回调接收 `{ videoId, comment, action, enabled }`，其中 `action` 为 `"like"` 或 `"hide"`。业务端按目标布尔值保存或撤销，返回保存请求的 Promise。播放器在请求成功后更新状态，请求失败时保留原状态并提示重试。使用该回调时，重新打开页面的初始状态由业务端提供。

## 屏蔽词对接后端

默认 Mock 使用当前浏览器的本地存储。需要同步到账户时，给 `blockedWordsApi` 传入稳定的适配器对象，由服务端按登录用户读取、添加和删除记录。下面是一个使用同源 API 的示例，接口路径可按项目替换。

```tsx
import type { BlockedWord, BlockedWordsApi } from "./uiComponents/VideoPlayer";
import { axiosGet, axiosPost, axiosInstance } from "./services/axios";

const endpoint = "me/blocked-words";

export const blockedWordsApi: BlockedWordsApi = {
  async list() {
    return axiosGet<BlockedWord[]>(endpoint);
  },
  async add(text) {
    return axiosPost<BlockedWord>(endpoint, { text });
  },
  async remove(id) {
    await axiosInstance.delete(endpoint + "/" + encodeURIComponent(id));
  },
};
```

使用 `<VideoPlayer source={source} blockedWordsApi={blockedWordsApi} />` 接入。添加和删除成功后即更新过滤结果；请求失败会在屏蔽词面板提示重试。
