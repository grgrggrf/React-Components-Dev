# 颜色库 ColorPalette

**2026-12-21 脱离 `pages` 独立使用测试通过。** 详见[验收范围与复测命令](../component-copy-audit.md)。

工作台「外观与图标 → 颜色库」对应 `/colors`。先切换视图、选色、调整参数，再点「复制组件」或「收藏方案」。每种视图可以收藏多份配置。在「图标库」的颜色或背景颜色旁点「色板」，可直接预览当前图标。

| 视图 | 操作 |
| --- | --- |
| `overview` 色板总览 | 宽屏列出 13 个色系 × 10 个色阶。窄屏先切换色系，再选色阶。默认点击色块就复制，也可关掉开关，仅在点「复制色值」时复制。 |
| `detail` 色阶详情 | 选色后对照大色块和四种输出，点需要的格式单独复制。「复制整组 CSS」输出所示色系全部 10 档原始色值的 `:root` 定义。 |
| `picker` 组件内取色 | 输入 HEX、选取色阶或拖动不透明度。预览和复制使用草稿，「应用颜色」提交。点底部当前应用的色值可恢复。 |

## 独立接入

将工作台生成的示例放在 `src` 下。保留 `src/uiComponents/ColorPalette` 整个目录、`src/shared/icons`（含图稿、样式和图片资源）、`src/utils/copyText`、`src/utils/isHexColor6`。沿用项目的 React、React DOM、Ant Design、CSS Modules 和 Vite 资源处理配置。TypeScript 需允许 `.ts` 导入后缀。无需调试页、工作台收藏、全局 Provider 或后端接口。

```tsx
import { useState } from "react";
import { ColorPalette, formatPaletteColor, type PaletteColor } from "./uiComponents/ColorPalette";

export default function Example() {
  const [accent, setAccent] = useState<PaletteColor>({ hex: "#228BE6", opacity: 100 });
  return (
    <div style={{ width: "100%", maxWidth: 382 }}>
      <h2 style={{ color: formatPaletteColor(accent, "RGB") }}>已应用的标题颜色</h2>
      <ColorPalette
        view="picker"
        defaultValue={accent}
        appliedValue={accent}
        onApply={setAccent}
        renderPreview={draft => (
          <strong style={{ color: formatPaletteColor(draft, "RGB") }}>预览标题</strong>
        )}
      />
    </div>
  );
}
```

## 参数与数据流

`PaletteColor` 为 `{ hex: string, opacity: number }`。输入支持带或不带井号的三位、六位 HEX。回调统一输出带井号的六位大写 HEX 和 0–100 的整数不透明度。无效的外部初始值回退到默认颜色。编辑框输入无效时会提示并禁用复制和应用，按 Esc 可撤销编辑。

| 参数 | 用法 |
| --- | --- |
| `view` | `overview`（默认）、`detail`、`picker`。按容器宽度布局，嵌入弹窗时应提供可用宽度。 |
| `value`、`defaultValue`、`onChange` | 受控选色、非受控初始颜色、选色回调。总览默认 `#228BE6`，详情 `#7950F2`，取色 `#E64980`。输入框在失焦或按回车时提交合法值，拖动在结束时提交。 |
| `format`、`defaultFormat`、`onFormatChange` | 受控格式、初始格式（默认 `HEX`）、切换回调。详情同时提供所有格式。 |
| `copyOnSelect`、`defaultCopyOnSelect`、`onCopyOnSelectChange` | 总览点色块复制的受控值、初始值（默认开）、开关回调。自定义取色、切换色系和格式不会自动写剪贴板。 |
| `onCopy(text, success)` | 报告最近一次写入结果。需要浏览器授权和安全上下文。写入失败会打开可全选的文本框，手动复制不回报成功。 |
| `allowAlpha` | 仅取色面板支持不透明度，默认开启。关闭时输出 100%。 |
| `appliedValue`、`onApply` | 已应用颜色与应用回调。未传已应用值时组件自行记录。若对接 API，可在保存成功后回写 `appliedValue`，失败时保留草稿以便重试。 |
| `renderPreview(color)` | 取色面板的自定义预览，默认显示 64 px 爱心。拖动中会频繁调用，避免在此写入业务状态。 |
| `theme`、`accent` | `auto` 继承父级 `color-scheme`，可指定 `light` 或 `dark`。主按钮和总览复选框默认 `#1768DE`。 |
| `radius`、`swatchHeight` | 圆角 0–20 px，默认 7。色块基准高度 30–64 px，默认 36，取色面板默认 44。详情展示时加高，触控区域保留最小高度。 |
| `showHex` | 宽屏总览矩阵默认显示 HEX，选中项显示勾号。 |

受控模式需用对应回调更新参数。`defaultValue` 等初始参数只在挂载时读取。总览与详情的最近五个不同颜色仅保留在组件实例内，切换工作台视图会清空。收藏保存选择和设置，不保存剪贴板或历史记录。

## 颜色输出

- `formatPaletteColor("#228BE6", "CSS")` 输出 `--oc-blue-6: #228BE6;`，自定义颜色使用 `--oc-custom`。在样式中定义后可用 `var(--oc-blue-6)` 引用。
- `paletteGroupCss("Blue")` 返回完整的蓝色色系。`openColorFamilies` 为只读色板数据。
- 不透明度小于 100% 时，HEX 使用八位颜色，RGB 和 HSL 使用 `rgba()` 和 `hsla()`。八位值按 255 量化，HSL 使用整数。保存配置建议存储原始 `PaletteColor`，避免格式转换产生舍入差异。
- [图标库接入示例](../../pages/IconLibrary/IconPaletteButton.tsx)使用 `allowAlpha={false}`，图标未选中状态的不透明度由原滑块单独管理。应用颜色后，图标的复制代码和收藏方案使用更新后的配置。

色值来自 [Open Color v1.9.1](https://github.com/yeun/open-color)。色板在本地，无需在线请求或 Mock。复制或分发时请保留 [MIT 许可和版权说明](LICENSE.open-color)。
