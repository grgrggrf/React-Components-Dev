# LanguageSwitcher 语言切换

工作台入口为 `/language-switcher`。在旅行网站示例里切换语言，观察日期、日元价格、按钮及预订提示，人数保持不变。关闭「旅行网站示例」可以只复制切换器。调试页独立模拟，不修改真实 Head 的偏好。

## 最小接入

```tsx
import { useState } from "react";
import { LanguageSwitcher, localized, languageTags, type Language } from "./uiComponents/LanguageSwitcher";

export default function Example() {
  const [lang, setLang] = useState<Language>("zh");
  return <main lang={languageTags[lang]}>
    <LanguageSwitcher storageKey="example.language.v1" onResolved={setLang} />
    <p>{localized(["你好", "Hello", "こんにちは", "안녕하세요", "Bonjour", "Hola"], lang)}</p>
  </main>;
}
```

保留本目录、`shared/language/locales.ts`、`shared/icons`、`utils/readStoredJson`、`utils/isHexColor6` 及其依赖。需要 React 19.3、Ant Design 6 和 CSS Modules。含旅行示例的代码还使用 `shared/language/coast.svg`。无需调试页、翻译服务或专用 Provider。切换器输出语言码，宿主使用词典渲染界面。独立按钮示例只设置文档 lang，请在 onResolved 里接入实际词典。

## 参数和自动判断

- `variant` 可选 button、compact、list。支持 `theme`、`accent`、`disabled` 和 `onOpenChange`。
- `choice` 与 `onChange` 用于受控模式，父组件负责保存和处理 URL。非受控时用 `defaultChoice`，默认 auto。指定 `storageKey` 才会保存。浏览器存储不可用时仍可切换，仅本次有效。应按站点或账号区分键。
- `onResolved(language, origin)` 报告最终语言和命中的信号。显示名称用 `languageNames`，日期、货币和数字用 `languageTags` 配合 Intl。支持简体中文、英文、日文、韩文、法文、西班牙文。词典列顺序固定为 zh、en、ja、ko、fr、es。
- `mode` 默认 auto。prompt 在发现不同的自动建议时让用户确认，明确链接和手动选择直接生效。manual 只接受手动偏好或默认语言。
- `languages` 限制可选语种。无有效选项时恢复六语。默认 `fallback="zh"`，若不在允许列表内则取首项。
- `priority` 默认依次为 url、manual、account、browser、country、timeZone。浏览器会按偏好列表顺序查找第一个可用语言。无有效信号时用 fallback。用户自行指定 priority 时请保留希望参与的来源。
- 不传 `hints` 时读取当前 `?lang=ja`、浏览器偏好和时区。传入时按完整信号集处理，适合模拟。可用 `{ ...browserHints(), account: "fr", country: "JP" }` 合并服务端数据。地区用两字母国家码，时区用 Asia/Tokyo 等 IANA 名称。映射见 [locales.ts](../../shared/language/locales.ts)，不确定的地区允许回退。用户语言与地理位置可能不同。

## 工作台接入

[Provider.tsx](../../components/WorkbenchLanguage/Provider.tsx) 使用 `workbench.language.v1` 保存偏好并同步同源其他标签页。首次访问默认自动判断。手动选择时移除链接中的 lang，保留其他查询参数和锚点。切回自动后重新采用可用信号。语言变化时同步文档 lang、标题、Ant Design 和 [工作台词典](../../components/WorkbenchLanguage/words.ts)。未翻译的界面保留原文，不自动上传或改写用户输入、业务数据和代码。

服务端可以按请求在 HTML 中注入以下可选字段。地区建议由已有网关提供，无需向外部服务传 IP。不要在共享缓存中复用其他用户的偏好。

```html
<meta name="account-language" content="fr">
<meta name="visitor-country" content="JP">
```

不要求 GPS 权限，不请求第三方地区接口。地区冲突、拒绝定位、服务不可用等预设只模拟返回的信号。复制时移除模拟信号，保留语言范围、策略、样式和当前手动偏好。
