# Theme 主题组件

用途：提供独立的太阳／月亮动画按钮，以及可配置的白天／黑夜主题。支持手动、本地时间、服务器时间、系统外观四种切换方式。

组件复用 Ant Design 的 ConfigProvider 和配色算法，动画使用原生按钮与 CSS。在支持 CSS Modules 的 React + TypeScript + Ant Design 项目中保留 `src/uiComponents/Theme` 和 `src/utils/clampFinite` 的相对位置即可接入。服务器时间请求通过回调注入。

## 在本项目中使用

打开 `/theme` 或顶部“主题”标签。修改参数后即时应用；白天、黑夜分别保存。切换“白天配色／黑夜配色”编辑标签不会改变自动策略，点击“预览此配色”才转为手动模式。

项目入口的 `AppThemeProvider` 使用 Zustand 保存配置，写入浏览器 localStorage，键名 `react-components-theme-v1`。刷新后恢复上次配置。存储不可用时仍可修改主题，页面提示配置只在当前打开期间有效。“恢复默认配置”重置主题相关参数。

拖动取色器或黑夜深度滑块时，控件立即显示当前值。整页预览复用 `throttle(fn, 80)` 限制更新频率，`debounce(fn, 250)` 在输入暂停 250 毫秒后保存最新配置。取色器失焦、滑块结束拖动或离开主题页时，会立即应用并保存待处理的最终值。

“复制完整示例”包含当前配置、必要 imports、状态、事件与内容，服务器模式还包含 Axios Instance 请求函数。示例使用 React 状态管理，刷新后回到复制时的初始值；如需持久化，可接入目标项目自己的配置存储。

## 最小完整接入

```tsx
import { useState } from "react";
import { Button } from "antd";
import { ThemeProvider, ThemeToggle, useAppTheme, defaultThemeSettings, normalizeThemeSettings } from "./uiComponents/Theme";

function Content() {
  const { mode, setMode, settings } = useAppTheme();
  const [count, setCount] = useState(0);
  return (
    <main style={{ minHeight: "100dvh", padding: 24, background: "var(--app-page)", color: "var(--app-text)" }}>
      <ThemeToggle {...settings.toggle} mode={mode} onChange={setMode} />
      <h1>我的应用</h1>
      <Button type="primary" onClick={() => setCount(value => value + 1)}>已点击 {count} 次</Button>
    </main>
  );
}

export default function App() {
  const [settings, setSettings] = useState(() => normalizeThemeSettings(defaultThemeSettings));
  return (
    <ThemeProvider settings={settings} onSettingsChange={setSettings} global>
      <Content />
    </ThemeProvider>
  );
}
```

独立按钮也可直接使用 `<ThemeToggle defaultMode="light" />`，此时只切换按钮自身外观。通过 `mode` 和 `onChange` 可接入任意主题系统。

## 日夜按钮风格

在主题页的「切换方式 → 日夜按钮风格」中选择。顶部按钮、页内按钮与「复制完整示例」同步使用 `settings.toggle.variant`，刷新后恢复选中的风格。只调整风格时会保留当前主题及自动切换策略。

| `variant` | 风格 | 操作与外观 |
| --- | --- | --- |
| `sky` | 云朵星空（默认） | 太阳与云朵、月球与星星之间滑动 |
| `segmented` | 分段选择 | 并排显示太阳、月亮，点击目标图标或使用方向键选择 |
| `icon` | 日月图标 | 圆角方形按钮，显示当前模式的太阳或月牙 |
| `switch` | 标准滑钮 | 白天滑块靠左，黑夜滑块靠右 |
| `text` | 文字按钮 | 用「切换到黑夜」或「切换到白天」显示点击后的目标 |
| `origami` | 折纸日月 | 用折面表现太阳和月牙 |
| `horizon` | 地平线 | 圆形山景随主题显示落日或星月 |

在已有 `ThemeProvider` 的 React 组件里可以单独指定风格。点击后 `onChange` 收到 `"light"` 或 `"dark"`，下例通过 `setMode` 更新应用主题。

```tsx
import { ThemeToggle, useAppTheme } from "./uiComponents/Theme";

export function ToolbarThemeButton() {
  const { mode, setMode } = useAppTheme();
  return <ThemeToggle variant="icon" mode={mode} onChange={setMode} showLabel={false} />;
}
```

## 参数与返回值

`ThemeProvider` 渲染上下文、Ant Design ConfigProvider 和主题作用域容器。

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| settings | 必填 | 完整 ThemeSettings；可用 normalizeThemeSettings 从部分配置生成 |
| onSettingsChange | 必填 | 接收新配置；调用方须保存并回传，否则受控模式不会更新 |
| getServerTime | 无 | `(url, signal) => Promise<string>`，返回带时区的 ISO 时间 |
| global | false | true 时同步 documentElement 的 CSS 变量、data-app-theme、color-scheme；卸载时恢复 |
| children | 必填 | 页面内容；普通 DOM 使用 CSS 变量，Ant Design 自动使用配置 |

`useAppTheme()` 须在 Provider 内使用，返回：

| 字段 | 含义 |
| --- | --- |
| mode | 最终生效的 light / dark |
| settings | 校正后的完整设置 |
| palette | 当前模式和黑夜深度计算后的实际颜色 |
| setMode(mode) | 切换到指定模式，同时将 policy 设为 manual |
| clockStatus | 当前时间来源、校准或回退情况的说明 |
| syncFailed | 最近一次服务器校准是否失败 |

`ThemeSettings`：

| 字段 | 默认值 / 范围 | 说明 |
| --- | --- | --- |
| policy | manual | manual / local / server / system |
| manualMode | light | 手动模式采用的主题 |
| light / dark | 两套默认配色 | 相互独立，字段见下表 |
| darkDepth | 50 / 0–100 | 0 更灰、50 使用原始配色、100 更黑 |
| radius | 12 / 0–32 | 控件基础圆角和页面卡片圆角，px |
| fontSize | 14 / 12–24 | 基础字号，px；本项目页面 rem 尺寸也随之缩放 |
| shadowOpacity | 12 / 0–60 | 阴影不透明度百分比 |
| toggle | 见下表 | 切换按钮外观；animated / duration 控制按钮动画，页面大面积配色即时更新 |
| schedule.dayStart | 07:00 | 白天开始，HH:mm |
| schedule.nightStart | 19:00 | 黑夜开始，HH:mm；不能与白天相同，支持跨午夜 |
| schedule.serverUrl | 空字符串 | 留空用设备时间和配置时区模拟，填写 HTTP(S) 地址或同源路径后才请求服务器 |
| schedule.serverTimeZone | Asia/Shanghai | IANA 时区，例如 UTC、Europe/London |
| schedule.syncMinutes | 5 / 1–60 | 服务器时间校准间隔，分钟 |

两套 `ThemePalette` 均支持以下颜色，格式为不透明 `#RRGGBB`：

| 字段 | 用途 |
| --- | --- |
| page / surface / elevated / input | 页面、卡片、浮层、输入框背景 |
| heading / text / secondary / disabledText | 标题、正文、辅助、禁用文字 |
| primary / link / selected | 主题强调色、链接、选中背景 |
| button / buttonText | 主按钮背景、文字 |
| buttonHover / buttonActive / buttonDisabled | 主按钮悬停、按下、禁用背景 |
| border / divider / shadow | 边框、分隔线、阴影颜色 |

深度仅改变 dark 的 page、surface、elevated、input。它们从自定义底色向灰色或近黑色端点混合；50 为未混合值，0/100 为固定端点。文字和主按钮保留独立配色。深度生效后的色值可在实时预览查看。

`ThemeToggle` 参数：

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| mode / defaultMode | 未受控 / light | 受控或初始主题 |
| onChange | 无 | 点击后返回下一主题，受控使用时应更新 mode |
| variant | sky | 风格见上表。旧配置或存储中的未知值使用 sky |
| size | 108 | 基础尺寸 64–160 px。云朵和分段用作宽度，图标、折纸和地平线的边长为一半，滑钮按比例缩放，文字按钮按内容扩宽 |
| duration | 500 | 动画时长 0–2000 ms |
| animated / showLabel | true / true | 控制过渡及按钮旁的当前主题文字。文字按钮始终保留操作文案 |
| dayTrack / nightTrack | 浅蓝 / 深蓝 | 两种天空背景 |
| sun / moon / cloud / stars | 默认场景配色 | 太阳、月亮、云朵、星星 |
| disabled | false | 禁用点击 |
| className / style | 无 | 外层容器类名和样式 |

单按钮支持 Tab 聚焦、空格或 Enter 切换。分段选择使用单选组语义，支持方向键。系统启用减少动态效果时停用按钮过渡。图标与风景均在组件内绘制。配色项随风格显示，标准滑钮的开启色跟随主题主按钮背景。

`normalizeThemeSettings(value)` 返回完整、安全范围内的设置；丢弃未知字段，对不合法颜色、时间和数字使用默认值或边界值，不修改输入。`resolveThemePalette(settings, mode)` 返回当前实际配色；独立调用时先规范化设置。不要修改导出的 defaultThemeSettings 对象。

## 服务器时间协议

本组件不附带后端。项目内由 `src/api/themeTime.ts` 复用统一 Axios Instance，默认相对接口地址以当前网站为基准，超时 10 秒，附加 `_themeTime` 查询参数避免陈旧缓存。跨域接口需配置 CORS；已有登录鉴权由项目请求封装处理。

接口示例响应（时间应由服务器实时生成）：

```json
{ "utcTime": "2026-11-15T10:00:00Z" }
```

支持 ISO 8601 的 Z 或显式 `+08:00` 偏移，拒绝没有时区的时间。返回时间表示当前服务器时刻，不是服务器“白天／黑夜”的字符串。日夜划分按 `serverTimeZone` 和用户设置时段计算，时区夏令时交给浏览器 Intl 处理。

首次启用、修改地址、达到校准间隔、页面重新可见或获得焦点时请求服务器。同一时刻最多一个请求；离开服务器模式或卸载会中止未完成请求。自定义 getServerTime 应处理 AbortSignal 并设置请求超时。

获取时间后用单调时钟推进，并用半程往返耗时近似补偿网络延迟。这适合主题切换，不用于精密授时。首次校准失败回退到设备时间；已有成功结果时继续使用最后校准时间，并在下次校准重试。服务器模式回退时仍使用配置的服务器时区。本地模式始终使用设备时区。

页面活动时按分钟边界更新，浏览器后台节流或设备休眠可能延迟执行；回到页面时重新计算，服务器模式还会重新校准。手动切换持续生效，直到重新选择自动策略。

## 全项目配色与限制

组件同时输出 CSS 变量（如 `--app-page`、`--app-text`、`--app-button-text`、`--app-shadow-color`、`--app-shadow`、`--app-radius`）。本项目在 index.css 中映射为 Tailwind 的 `bg-app-surface` 等语义类；复制组件到其他项目不依赖 Tailwind。

本项目页面外壳、参数面板、代码展示和主要控件使用主题颜色。侧栏、标签、搜索框等未自定义配色时跟随主题；显式设置的组件颜色优先。图标原画、加载器装饰和用于说明布局分区的色块保留其语义配色。主题不会自动修改任意图片或第三方写死的颜色，新增页面应继续使用这些变量或 Ant Design 主题 Token。

颜色由用户自由配置，不强制纠正对比度；需要同时调整背景与文字以保持清晰。CSS 变量作用域默认局部；要让挂载到 body 的自定义弹层消费这些变量，可使用单个 global Provider，或把弹层挂在局部作用域内。Ant Design 弹层本身通过 ConfigProvider 接收实际色值。

首次实现遵照用户要求未运行测试。后续主题切换性能问题获得专项测试授权，已进行类型检查、生产构建、浏览器性能对照及状态保留、键盘切换、动画开关检查；结果见项目 `docs/theme-performance-report.md`。
