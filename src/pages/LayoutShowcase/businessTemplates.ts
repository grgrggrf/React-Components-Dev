import type { LandingBlock, LandingKind, LandingRegion, LandingTable, LandingZone } from "../../uiComponents/ResponsiveLayout";
import type { DocumentConfig } from "./studioModel";

import { contentNames } from "./contentTemplates";
import { appNames } from "./appTemplates";

export const pageTypes = { landing: "落地页", admin: "后台管理", dashboard: "数据看板", ...contentNames, ...appNames };
export type PageType = keyof typeof pageTypes;

function mockTable(sales: boolean): LandingTable {
  const labels = sales ? ["订单号", "客户", "渠道", "实付金额", "订单状态"] : ["工单号", "产品名称", "产线", "计划数量", "生产状态"];
  const options = sales ? ["已完成", "已发货", "待发货"] : ["已完工", "生产中", "待排产"];
  const values = sales ? [
    ["沐川商贸", "门店", 15680, 1], ["澄光文创", "商城", 12600, 0], ["拾山百货", "门店", 8400, 2],
    ["江海供应链", "分销", 24900, 0], ["星港零售", "商城", 18600, 2], ["松林生活", "分销", 10500, 1],
    ["青禾贸易", "门店", 12800, 0], ["南岸设计", "商城", 23200, 0],
  ] as const : [
    ["精密轴套", "A-01", 320, 1], ["电机端盖", "B-02", 240, 1], ["传动法兰", "A-02", 180, 2],
    ["传感器支架", "C-01", 600, 0], ["控制面板", "B-01", 120, 2], ["连接座", "A-01", 400, 0],
    ["定位夹具", "C-02", 80, 1], ["驱动齿轮", "A-02", 260, 0],
  ] as const;
  return {
    fields: [
      { key: "code", label: labels[0], type: "text", required: true },
      { key: "name", label: labels[1], type: "text", required: true },
      { key: "group", label: labels[2], type: "text" },
      { key: "amount", label: labels[3], type: sales ? "money" : "number", required: true },
      { key: "status", label: labels[4], type: "select", options, required: true },
    ],
    rows: values.map(([name, group, amount, state], index) => {
      const code = (sales ? "SO-" : "MO-") + (1208 - index);
      return { id: code, values: { code, name, group, amount, status: options[state] } };
    }),
    pageSize: 4, statusKey: "status", striped: false, editable: !sales,
  };
}

function series(values: number[]) {
  return values.map((value, i) => ({ label: "周" + "一二三四五六日"[i], value }));
}

export function tablePreset(sales: boolean) {
  return { texts: sales ? ["近期订单", "订单"] : ["生产工单", "工单"], table: mockTable(sales) };
}

export function businessDefaults() {
  return {
    menu: { width: "full", texts: ["工作概览", "业务列表", "趋势分析"], targets: ["", "", ""], radius: 7 },
    metric: { width: "full", texts: ["新增订单", "1,268", "较上周 12.6%"], trend: "up", radius: 12, size: 26 },
    chart: { width: "full", texts: ["近七日趋势", "件"], radius: 12, chart: { type: "line", points: series([264, 398, 325, 570, 476, 618, 692]) } },
    progress: { width: "full", texts: ["本月目标进度", "件"], progress: { value: 876, total: 1200, thickness: 9 }, radius: 12 },
    table: { width: "full", ...tablePreset(false), radius: 12 },
  } satisfies Partial<Record<LandingKind, Omit<LandingBlock, "id" | "kind">>>;
}

type Create = (kind: LandingKind, patch?: Partial<LandingBlock>) => LandingBlock;
/** 只在新建草稿时装入样例，发布配置中只保留用户选择的块与数据。 */
export function businessConfig(sales: boolean, create: Create, zones: Record<LandingRegion, LandingZone>): DocumentConfig {
  const brand = sales ? "#087d78" : "#325cd7";
  const bg = zones.content.background;
  function group(columns: number, items: LandingBlock[]) {
    return create("container", { container: { ...zones.content, flow: "grid", columns, padding: 0, gap: 12, items } });
  }
  function metric(label: string, value: string, note: string, trend: LandingBlock["trend"], fill: string) {
    return create("metric", { texts: [label, value, note], trend, fill });
  }
  const summary = sales ? group(4, [
    metric("本周销售额", "¥126,680", "较上周 12.8%", "up", brand),
    metric("成交订单", "1,324", "较上周 8.6%", "up", "#4478d5"),
    metric("客单价", "¥95.68", "较上周 3.9%", "up", "#945cc7"),
    metric("退款率", "1.26%", "0.18 个百分点", "down", "#db9337"),
  ]) : group(3, [
    metric("今日工单", "8", "3 条生产中", "flat", brand),
    metric("待排产", "2", "等待分配设备", "flat", "#d98b21"),
    metric("已完工", "3", "较昨日多 1 单", "up", "#079577"),
  ]);
  const table = create("table", tablePreset(sales));
  const chart = create("chart", sales ? { texts: ["本周销售趋势", "元"], chart: { type: "line", points: series([12420, 18600, 15840, 22500, 16200, 19120, 22000]) } }
    : { texts: ["近七日产出", "件"], chart: { type: "bar", points: series([840, 1020, 980, 1160, 1180, 920, 1260]) } });
  const progress = create("progress", sales
    ? { texts: ["本周销售目标", "元"], progress: { value: 126680, total: 160000, thickness: 10 } }
    : { texts: ["当班产量达成", "件"], progress: { value: 1260, total: 1500, thickness: 10 } });
  const analysis = group(2, [chart, progress]);
  const menu = create("menu", {
    texts: sales ? ["经营概览", "订单明细", "销售趋势"] : ["生产概览", "工单列表", "产能分析"],
    targets: [summary.id, table.id, analysis.id],
  });
  return {
    variant: sales ? "stack" : "full-height-left", brand, siderWidth: 156,
    background: { ...bg, mode: "solid", color: sales ? "#708e9b" : "#6585a6", opacity: 8 },
    header: { ...zones.header, gap: 12, items: [
      create("heading", { width: "auto", size: 19, texts: [sales ? "销售数据看板" : "生产调度"] }),
      create("search", { texts: [sales ? "搜索订单号或客户" : "搜索工单号或产品"] }),
      create("avatar", { texts: ["林"] }),
    ] },
    sider: { ...zones.sider, gap: 18, padding: 12, items: [
      create("brand", { texts: [sales ? "云川零售" : "云川制造"] }), menu,
    ] },
    content: { ...zones.content, padding: 14, gap: 14, items: sales ? [summary, analysis, table] : [summary, table, analysis] },
    footer: { ...zones.footer, items: [create("text", { texts: [sales ? "云川零售 · 经营分析" : "云川制造 · 生产管理系统"] })] },
  };
}
