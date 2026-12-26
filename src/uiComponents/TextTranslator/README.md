# TextTranslator 文本翻译

打开工作台 `/text-translator`。默认是本地示例，输入「你好」、Hello 或「好久不见，最近过得怎么样？」试用。可按 Ctrl 或 Command + Enter 翻译，交换语言、编辑译文、复制、收藏或回看历史。切换工作台语言不会改写原文。

## 最小接入

```tsx
import { TextTranslator } from "./uiComponents/TextTranslator";

export default function Example() {
  return <TextTranslator from="auto" to="ja" defaultText="你好！" />;
}
```

保留本目录、`shared/language`（含字幕示例用的 coast.svg）、`shared/icons`、`shared/network/context` 及它们引用的 utils。使用项目现有的 React 19.3、CSS Modules 和 SVG 资源加载能力。无需挂载工作台、路由、其他 UI 组件或请求 Provider。页面可选用 `InterfaceLanguage.Provider` 统一界面语言，单个实例的 `interfaceLanguage` 优先。支持 zh、en、ja、ko、fr、es。

## 场景和配置

| 配置 | 效果 |
| --- | --- |
| `variant="text"` | 原文和译文对照，窄容器自动上下排列。支持手动译文、历史、收藏和示例。 |
| `comments`、`reading`、`product` | 传 `items: { id, text, from?, label? }[]`，按条或全部翻译。id 应稳定且唯一。评论默认收起，阅读和商品默认展开。长列表由调用方分页，每个展开的条目单独请求。 |
| `chat` | `items[0]` 是收到的消息，`from` 为客服语言、`to` 为收件人语言，`replies` 提供快捷回复。确认译文后调用 `onSend({ text, from, to, tone, translation }, signal)`，缺省只在本地演示。超过 timeoutMs 后通过 AbortSignal 取消等待，保留草稿并锁定发送。核对会话后，选「已核对，已发送」可结束本次发送，选「已核对，未发送」可继续编辑。实际业务用消息 ID 在服务端去重，切换会话时用会话 ID 作为 React key。 |
| `subtitles` | 每条增加 `start`、`end`，单位秒，缺省每条 5 秒。可切换双语、原文、译文和关闭，完整翻译后可复制双语 SRT。内置封面和时间轴供演示。对接播放器时传 `currentTime` 与 `onSeek(seconds)`，由宿主控制播放与时间。 |
| `from`、`to`、`defaultText` | 原文可设 auto，目标语指定六语之一。自动识别只按例句、字符和少量词汇推断，短句和纯汉字日文可能需手动选语言。目标语与原文相同会提示。 |
| `tone` | natural、formal、casual。本地前三组场景提供三种版本，其他例句只有一种译法。浏览器翻译不提供语气改写。 |
| `autoTranslate`、`delayMs`、`timeoutMs` | 文本默认自动翻译，防抖 360 ms，超时 30000 ms。原文或语种变化会取消旧请求。 |
| `maxLength`、`showSamples`、`showHistory`、`showSpeech` | 输入默认 2000 字符，示例、历史与收藏、朗读可分别隐藏。朗读仅用匹配语言的本地语音。历史和收藏仅在当前实例内存中保留，最多 10 和 30 条。 |
| `title`、`accent`、`fontSize`、`radius`、`theme` | 场景标题、六位十六进制颜色、字号、圆角和明暗主题。auto 继承容器 color-scheme。 |
| `onTranslate`、`onSettingsChange` | 获取请求与成功译文，或同步编辑器中修改的参数。复制和工作台收藏包含配置中的原文，请勿使用私密资料。 |

## 数据来源和异常

默认 `demoTranslation` 查询 [phrases.ts](phrases.ts) 的 44 组六语例句，未匹配时提示手动填写。调试页「场景模拟」通过 [createTranslationDemo](source.ts) 对首个请求模拟慢响应、空返回、断网、超时、服务错误、额度不足或不支持，重试恢复。清空内容可看初始空态。模拟故障不会写进复制代码。

传 `source={browserTranslation}` 走浏览器 Translator 接口。首次运行建议关闭自动翻译，由用户点击翻译来触发可能的语言包下载。受浏览器、运行环境及语对限制，不可用时提示用户。不会自动回退到外部翻译服务。

真实 HTTP 服务可由宿主注入，前端无需第三方密钥。下面的路径是示例，需要实现相应后端。

```tsx
import { axiosInstance } from "./services/axios";
import { TextTranslator, type TranslationSource, type TranslationResult } from "./uiComponents/TextTranslator";

const source: TranslationSource = async (request, signal) => {
  const { data } = await axiosInstance.post<TranslationResult>("/translations", request, { signal });
  return data;
};

export default function Example() {
  return <TextTranslator source={source} autoTranslate={false} from="zh" to="en" />;
}
```

请求示例 `{"text":"你好","from":"zh","to":"en","tone":"natural"}`，响应示例 `{"text":"Hello","detected":"zh"}`。返回空文本、结构错误、网络故障、超时、429 等有不同提示。服务端负责授权、限额、隐私和审计。业务侧应保持 source 引用稳定，避免重新触发自动翻译。
