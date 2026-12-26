# 可复用方案列表 PresetLibrary

[PresetLibrary.tsx](PresetLibrary.tsx) 是受控数据列表。它负责搜索、按收藏夹过滤、按组件分组、两项对比与操作菜单。调用方负责提供数据、渲染预览、执行操作和显示成功或失败。可以用于主题模板、图表配置和其他方案库。

保留 `PresetLibrary.tsx`、`library.module.css` 和 `model.ts`。依赖 React、Ant Design、`@ant-design/icons`、Zod 和 CSS Modules。列表本身无需工作台、路由、Zustand、IndexedDB 或特定 Provider。可通过宿主的 Ant Design 主题和 `--app-border`、`--app-secondary`、`--app-page` 变量定制外观。

```tsx
import { PresetLibrary } from "./shared/presets/PresetLibrary";
import type { PresetItem } from "./shared/presets/model";

type Scheme = PresetItem & { color: string; size: number };

<PresetLibrary<Scheme>
  items={schemes}
  preview={item => <span style={{ color: item.color, fontSize: item.size }}>Aa</span>}
  compare={(a, b) => <p>{a.size} px / {b.size} px</p>}
  onApply={apply}
  onCopy={copy}
  onEdit={edit}
  onRemove={confirmRemove}
/>
```

| 属性 | 作用 |
| --- | --- |
| `items` | 传入排好序的只读数组，每条包含唯一的 `id`、方案名 `name`、分类名 `folder`、稳定的分组键 `group`、分组标题 `label` 和摘要 `summary` |
| `preview`、`compare` | 可选的单项缩略图和两项差异内容，组内至少两项时提供对比 |
| `canApply` | 返回 false 时保留复制入口并隐藏应用按钮 |
| `onApply`、`onCopy` | 分别应用和复制当前项，均收到完整记录 |
| `onEdit`、`onRemove` | 用于打开编辑窗口、确认取消收藏，由外部提交后更新数组 |
| `emptyAction` | 首次无数据时的可选操作，筛选无结果时提供清除筛选 |

工作台使用了更具体的 [Preset](model.ts) 结构，另存路由、参数、代码、版本、更新时间和并发写入标记。[indexedDb.ts](indexedDb.ts) 提供本机实现。改用 HTTP 存储时实现 `PresetStorage.list` 与 `write` 并替换[工作台状态层](../../components/WorkbenchPresets/store.ts)中的适配器，服务端需校验归属及写入版本。纯展示列表可完全跳过这部分。
