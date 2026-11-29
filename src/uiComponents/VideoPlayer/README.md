# VideoPlayer 视频播放器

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

将示例资源地址替换为自己的片源。独立移植需要 React 和 React DOM 19.2 或更高的兼容版本、`hls.js`、CSS Modules 和静态图片导入支持。保留项目中的 `VideoPlayer`、`CommonIcon` 及其资源、`utils/clampFinite` 和 `utils/clamp`。复制包含选集的工作台示例时还需要现有的 `EpisodeDirectory` 及其依赖。播放器和复制示例均可脱离 `pages` 目录使用。

## 片源与清晰度

- `kind: "file"` 支持浏览器可解码的视频文件，例如 MP4、WebM。每个清晰度对应同一视频的一份编码文件。单个地址只显示该档，多档之间切换会尝试续播到原来的时间。
- HLS 源使用 `source={{ kind: "hls", src: "/media/master.m3u8" }}`。播放器按需加载 hls.js，从清单读取可选档位。在只能原生播放 HLS 的环境中，清晰度交由浏览器自动选择。
- `videoId` 标识一集内容。切集时更换 ID，同一集切画质时保持 ID，多个分集共用一个 URL 也能分别从头播放。
- `captions` 接受 WebVTT 字幕，例如 `[{ src: "/subs/zh.vtt", label: "中文", lang: "zh" }]`。使用跨域字幕时，配置原生视频元素的 `crossOrigin="anonymous"`，并让资源服务器返回相应的 CORS 响应头。

## 交互参数

| 参数 | 用途 |
| --- | --- |
| `rates`、`defaultRate` | 自定义可选倍速和初始值，范围大于 0 且最高 5×。界面显示设备实际采用的速度。 |
| `menuDirection` | `up` / `down` 控制清晰度与倍速菜单的展开方向。桌面悬停展开，触屏点按展开。 |
| `defaultVolume` | 初始音量 0–100。音量菜单展开后再次点击可静音，再次点击恢复之前的音量。部分手机通过系统按键调节音量。 |
| `buttonBackground`、`buttonColor`、`accentColor` | 控制按钮底色、文字和图标颜色、进度条和选中项的强调色。 |
| `buttonScale`、`borderRadius` | 播放器按钮缩放 75%–200%，画面圆角 0–60 px。 |
| `playButtonPosition`、`playButtonX`、`playButtonY` | 使用 `default`、`center` 或 `custom`。自定义位置按画面宽高的百分比设置。 |
| `showDanmaku`、`defaultDanmakuOpacity`、`danmakuFontSize` | 控制弹幕功能、默认透明度 0–100、字号 12–32 px。鼠标悬停某条弹幕时，只暂停该条。 |
| `comments`、`onSend` | 接收包含 `id`、`time`（秒）、`text` 的弹幕列表。发送后回调提供同样结构，可由业务页保存。 |
| `autoPlay`、`autoNext`、`onNext`、`onAutoNextChange`、`onEnded` | 控制起播与连播。业务页在 `onNext` 中切换片源；末集或下一集受限时省略此回调。 |

点击视频画面可以播放或暂停，焦点位于画面时也可以按空格。移动端全屏优先使用浏览器的全屏接口，接口不可用时使用页内全屏。

## 屏蔽词对接后端

默认 Mock 使用当前浏览器的本地存储。需要同步到账户时，给 `blockedWordsApi` 传入稳定的适配器对象，由服务端按登录用户读取、添加和删除记录。下面是一个使用同源 API 的示例，接口路径可按项目替换。

```tsx
import type { BlockedWordsApi } from "./uiComponents/VideoPlayer";

const endpoint = "/api/me/blocked-words";

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error("屏蔽词请求失败");
  return response;
}

export const blockedWordsApi: BlockedWordsApi = {
  async list() {
    return (await request(endpoint)).json(); // [{ id, text }]
  },
  async add(text) {
    const result = await request(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    return result.json(); // 服务端保存后的 { id, text }
  },
  async remove(id) {
    await request(endpoint + "/" + encodeURIComponent(id), { method: "DELETE" });
  },
};
```

使用 `<VideoPlayer source={source} blockedWordsApi={blockedWordsApi} />` 接入。添加和删除成功后即更新过滤结果；请求失败会在屏蔽词面板提示重试。
