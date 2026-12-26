# 营收分析 RevenueAnalytics

工作台入口为「数据展示 → 营收分析」或 `/revenue-analytics`。先选周期、部门和产品，再按月或季度查看。点图表或选择时段可读出本期和对照期金额，点击构成行可继续筛选。点「全公司」清除部门与产品。

## 复制与接入

将调试页生成的 TSX 放在目标项目的 `src` 下。保留本目录、`src/shared/dataExport`、`src/shared/icons`（含图稿和资源）、`src/shared/network/context.ts`，以及 `src/utils` 下的 `network/request`、`delay`、`downloadBlob`、`clampFinite` 和 `clamp`。沿用 React 19.3、ECharts 6、ExcelJS 4、es-toolkit、CSS Modules 和 Vite 的资源导入支持。无需工作台、其他公共组件、Ant Design 样式或额外 Provider。

```tsx
import { RevenueAnalytics, createRevenueDemo } from "./uiComponents/RevenueAnalytics";

const source = createRevenueDemo();

export default function RevenuePage() {
  return <RevenueAnalytics badge="模拟数据" source={source}
    defaultView={{ range: "2025", department: "华东销售部", grain: "quarter" }}
    formats={["xlsx", "pdf", "png", "csv"]} />;
}
```

### 使用自己的数据

少量本地数据直接传 `records`。异步场景提供稳定引用的 `source`，同时传入时优先使用它。更换数据源或卸载时会中止旧请求。以下为建议的 HTTP 接口，项目没有启动对应服务。把 `source` 替换成下面的函数并移除模拟徽记，按实际服务修改路径和响应适配。

```ts
import { axiosGet } from "./services/axios";
import type { RevenueRecord, RevenueSource } from "./uiComponents/RevenueAnalytics";

export const source: RevenueSource = signal =>
  axiosGet<RevenueRecord[]>("/reports/monthly-revenue", { from: "2023-01", to: "2025-12" }, { signal });
```

```json
[
  { "month": "2025-01", "department": "华东销售部", "product": "协作套件", "revenue": 1260000.25, "target": 1280000 }
]
```

- 返回当前用户可见的月度汇总，每个 `month + department + product` 组合只能有一条。部门和产品使用非空名称。月份为 `YYYY-MM`。同名实体应在适配层区分。金额为非负人民币元，精确到分，汇总时使用整数分。可省略目标。不要把订单流水直接传入。
- 应同时提供对比所需的历史月。组件在浏览器中筛选，按当前区间内出现过的部门和产品组合计算。每个应报组合都要提供记录，整段缺报也请显式传 `revenue: null`。发生过零收入的月份填 `0`。任一应报月缺失会使相关汇总为空，缺报月份的曲线断开。服务返回 `[]` 表示首次无数据。无匹配可清除筛选，请求失败应抛错以保留重试入口。
- 同比取去年同期，分期环比取上一月或上一季度，区间环比取前一个等长区间。增长率等于差额除以对照期收入，目标达成率等于本期收入除以目标。分母为零或缺报时显示「—」，导出的表格留空。

## 参数与导出

| 参数 | 用法 |
| --- | --- |
| `title / badge / actions / emptyText` | 标题、标记、头部操作插槽和空数据文案。正式数据请去掉模拟标记。 |
| `defaultView` | 初始筛选。周期支持 `2025`、`2025H1`、`2025H2`、`2025Q1` 至 `2025Q4` 等。未指定时取数据最新年份。空部门或空产品表示该维度的全部授权数据。 |
| `view / onViewChange` | 受控用法由宿主回传新视图，可用导出的 `defaultRevenueView` 初始化。粒度 `month/quarter`，对比 `yoy/previous`，图表 `mix/bars/lines`，构成 `department/product/time`。检视期 `point` 填首月。 |
| `accent / curve / theme` | 当前营收和对照系列颜色。主题可选 `auto/light/dark`，自动跟随工作台或系统。 |
| `height / radius / smooth / numbers` | 图高 180–700 px、圆角 0–36 px、平滑曲线、标注营收金额。小屏隐藏重叠标注。 |
| `metrics / composition` | 切换顶部指标与底部构成，只有显示效果，授权仍由服务端决定。 |
| `timeoutMs` | 读取超时，默认 10000 毫秒。HTTP 客户端若设有更短的超时，以先触发的为准。 |
| `formats / fileName / watermark` | 允许的文件格式与顺序，空数组隐藏导出入口。文件名默认含标题、周期和范围。水印显示在 PDF 和 PNG 右上角。 |
| `beforeExport(format, view, signal)` | 可选的异步授权或审计回调。抛错阻止本次下载，用户取消会中止等待。服务端必须校验访问权限。 |

导出使用弹窗显示的筛选范围，选中的检视期只影响读数。所有文件由浏览器本地生成。报表展示金额以万元计，Excel 和 CSV 金额以元计。

| 格式 | 内容 |
| --- | --- |
| Excel | 区间汇总、分期明细，可附加当前维度的构成。金额和百分比为数值单元格，按需加载 ExcelJS。 |
| PDF | A4 横向图片报表，含趋势、指标、分期明细和可选构成。每页最多 14 条明细。文字不可搜索或选择。 |
| PNG | 白底 1684 × 930 趋势图，保留配色、图表类型、范围和图例，适合插入文档。 |
| CSV | UTF-8 BOM。可选分期明细或构成，文本中可能触发公式的前缀会加单引号。 |

只返回获准查看和导出的汇总数据，客户端隐藏按钮无法保护已下发的数据。超大报表建议改由服务端分批生成。图片报表依赖本机中文字体，下载需要浏览器支持 Canvas、原生 dialog 和 Blob。

## 模拟与验证

在调试页点「调整」编辑当前范围的单月收入、去年同期和目标，单位为万元，步长 0.1。改动按原占比分摊，可以逐次撤销。复制和收藏保留视图、外观、格式和金额修改。演示提供 2023 至 2025 年数据，最早一年没有更早的同比基数。

[示例数据](demo.ts)提供 `createRevenueDemo(edits, mode, gapMonth)`。正常、慢加载、无数据、无匹配、缺报、断网、超时和服务器出错分别对应 `normal/loading/empty/none/gap/offline/timeout/server`。故障模拟首次失败后重试恢复。无匹配演示移除「华东销售部 × 协作套件」。工作台另有「加载营收」「导出报表」两项网络模拟，默认关闭。调试故障不写入复制代码。

[独立验证脚本](../../../tests/revenue-standalone.mjs)覆盖复制代码、依赖隔离、金额口径、交互、异常及文件下载。验证范围见[检查记录](../component-copy-audit.md)。
