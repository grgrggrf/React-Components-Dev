# 工作台方案收藏

这是工作台的项目功能。入口在 [WorkbenchNavigation](../../test/WorkbenchNavigation.tsx) 和调试页的复制区。[TabsTest](../../test/TabsTest.tsx) 为每个已访问的页面提供独立的方案作用域。

| 目录 | 负责的内容 |
| --- | --- |
| `src/components/WorkbenchPresets` | 顶部入口、收藏编辑、预览与对比、路由跳转、参数恢复、Zustand 状态 |
| [src/shared/presets](../../shared/presets/README.md) | 可独立接入的方案列表、筛选、记录校验与存储接口 |
| `src/pages`、[Studio](../Studio.tsx) | 决定哪些可编辑参数应该保存，生成业务项目使用的代码 |
| [src/uiComponents/Favorites](../../uiComponents/Favorites/README.md) | 面向业务用户的作品收藏及收藏夹。与工作台的数据、权限和接口相互独立 |

## 使用

1. 打开 `/icons`，选择支持改色的同一款图标，先设置为 32 px 红色。点「收藏方案」，命名为「评论点赞」，选择或新建收藏夹。
2. 改成 42 px 黄色。选「另存为新方案」，命名为「会员专属」。只有选「更新原方案」并确认后才替换原参数。
3. 在「本组件收藏」中点「对比」，可切换两侧的方案、展开查看不同参数。点「应用」回到对应页面继续调参。直接「复制」取出保存时的 TSX，不改变工作台。
4. 顶部「我的收藏」可跨组件检索，优先展示当前页面。用「…」重命名、移动或取消单份收藏。保存、更新、移动和删除成功后有 6 秒可撤销。宽屏使用右侧栏，窄屏使用抽屉。

同一分组内参数和代码都一致时显示「已收藏」。同一收藏夹中名称不可重复。收藏夹按现有记录归类，最后一项移走后不保留空的自建分类。

## 接入新调试页

先在 [showcaseCatalog](../../routes/showcaseCatalog.tsx) 注册页面。复用 `Studio` 的页面已有入口。自定义调试页可按下方示意接入，原有预览、复制回调和代码生成函数继续共用同一组值。

```tsx
import { PresetButton } from "../../components/WorkbenchPresets/PresetButton";
import { usePresetState } from "../../components/WorkbenchPresets/PresetScope";

// 在调试页组件中
const [size, setSize] = usePresetState("size", 32);
const [color, setColor] = usePresetState("color", "#ff0000");
const code = buildCode(size, color);

<PresetButton params={{ size, color }} code={code} summary={size + " px · " + color}>
  <Button type="primary" onClick={() => copyText(code)}>复制组件</Button>
</PresetButton>
```

- `params` 的键要和 `usePresetState` 的第一个参数对应。值使用普通对象、数组、有限数字、布尔值、字符串、空值或可选的 `undefined`。表示组件种类的选项也需保存，例如聊天类型。不要保存 JSX、事件回调、DOM、File、登录凭证或运行中的请求。
- `code` 和 `params` 可传入生成函数。无该组收藏时，收藏入口不提前生成这些内容。选择方案时只读参数对象，代码仅用于展示和复制，永远不执行保存的代码。
- 同页多种组件时传入稳定的 `group` 和可读的 `title`。图标使用目录 ID 分组。多个挂载实例并存时用 `PresetPart` 包住每个实例，传入同一个组名并指定当前激活项。参考 [LoaderShowcase](../../pages/LoaderShowcase/LoaderShowcase.tsx)。
- 通过 `disabled` 保护不能被打断的编辑，例如尚未保存的工作表草稿。使用 `beforeRestore` 可以先落盘页面自身的待保存数据。普通页面无需额外注册。
- 应用方案会重新挂载目标调试页，未收藏的临时输入和运行状态会被重置。其他路由仍由工作台保留。已访问的页面通常可在提示内撤销应用，撤销只还原捕获的配置。
- 主题方案需确认才写入全局主题。页面搭建方案走模板校验、图层 ID 重映射和副本创建流程，原页面保留。返回原页面可在搭建器中选择，不通过撤销再创建副本。
- 表格与复制代码共用角色可见字段及行数据裁剪。附件仅保留名称、大小和持久网址。评论、倒计时、视频等页面的临时失败模拟不会随方案自动开启。示例输入和自定义数据可能进入参数与代码，保存前请移除敏感内容。

## 存储和兼容性

使用已有 Zustand 管理会话状态，由浏览器 IndexedDB 数据库 `react-workbench-presets` 的 `presets` 表持久保存。按浏览器、用户配置和站点来源隔离，端口改变会切换到另一份数据。没有服务器、账号同步或云端备份。清除站点数据、结束无痕会话等可能丢失收藏。

写入事务提交后才提示成功。切回标签页时重新读取。若同一条记录已被另一个标签页修改或移除，旧编辑不会直接覆盖新版本。存储受限或空间不足时保留编辑输入，修复后重试。无法自动写入剪贴板时提供手动复制。

更改不兼容的参数结构时升级 [presetVersion](../../shared/presets/model.ts)。结构可读的其他版本或已经移除路由的方案保留复制入口。无法解析的记录会提示并跳过，不自动删除。回归用例见 [workbench-presets.test.mjs](../../../tests/workbench-presets.test.mjs)。
