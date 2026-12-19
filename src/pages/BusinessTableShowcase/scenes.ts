import { productionProgress, validateProduction } from "./rowRules";
import { choice, date, id, quantity, text, textAttachment, type Scene } from "./sceneFields";
import { additionalScenes } from "./additionalScenes";

const shopRows = ([
  ["SO-1204-148", "山海之间", "林知夏", "小程序", "待发货", "12-04 15:42", 88, 1],
  ["SO-1204-147", "城市散步指南", "沈言", "线上商城", "已发货", "12-04 11:16", 64, 1],
  ["SO-1204-146", "留白手帐", "周一禾", "小程序", "已完成", "12-04 09:08", 39, 2],
  ["SO-1203-145", "海岸植物志", "许青", "线上商城", "待发货", "12-03 15:42", 128, 1],
  ["SO-1203-144", "四季食谱", "顾远", "小程序", "已取消", "12-03 11:16", 96, 1],
  ["SO-1203-143", "夜航诗集", "陈南", "门店", "已发货", "12-03 09:08", 56, 2],
  ["SO-1202-142", "城市散步指南", "方宁", "小程序", "待发货", "12-02 15:42", 64, 2],
  ["SO-1202-141", "山海之间", "梁安", "门店", "已完成", "12-02 11:16", 88, 1],
  ["SO-1202-140", "海岸植物志", "韩星", "线上商城", "已发货", "12-02 09:08", 128, 2],
  ["SO-1201-139", "夜航诗集", "苏禾", "小程序", "待发货", "12-01 15:42", 56, 1],
  ["SO-1201-138", "留白手帐", "陆川", "线上商城", "已完成", "12-01 11:16", 39, 1],
  ["SO-1201-137", "四季食谱", "叶言", "门店", "已完成", "12-01 09:08", 96, 1],
] as const).map(([id, title, name, channel, state, time, price, qty], index) => ({
  details: {
    出库点: channel === "门店" ? "城南书店" : index % 2 ? "杭州一仓" : "上海二仓",
    配送方式: channel === "门店" ? "到店自提" : "快递配送",
    订单备注: ["请加固书角", "礼品包装", "无需纸质小票"][index % 3],
  },
  attachments: index === 0 ? [textAttachment("配货单.txt", title + " × " + qty),
    textAttachment("发货备注.txt", "请核对商品数量后发货。")] : undefined,
  id, values: { title, name, phone: "1380000" + (1234 + index), channel, state, time: "2026-" + time, price, qty, paid: price * qty, checked: "待核对" },
}));

const mesRows = ([
  ["MO-2612-418", "泵体精加工", "机加一线", "生产中", "12-04 16:00", 500, 320, "精铣密封面", "CNC-07"],
  ["MO-2612-417", "伺服驱动板", "电子二线", "待下达", "12-04 14:00", 240, 0, "贴片回流", "SMT-02"],
  ["MO-2612-416", "减速箱总成", "装配一线", "已下达", "12-04 08:00", 120, 0, "齿轮组装", "ASSY-03"],
  ["MO-2612-415", "定位法兰", "机加一线", "已完工", "12-03 16:00", 600, 600, "精车外圆", "CNC-11"],
  ["MO-2612-414", "温控模块", "电子二线", "生产中", "12-03 14:00", 200, 84, "通电检测", "ICT-01"],
  ["MO-2612-413", "传动轴", "机加一线", "待下达", "12-03 08:00", 360, 0, "轴端车削", "LAT-02"],
  ["MO-2612-412", "阀体总成", "装配一线", "生产中", "12-02 16:00", 80, 56, "密封测试", "ASSY-06"],
  ["MO-2612-411", "采集板", "电子二线", "已完工", "12-02 14:00", 300, 300, "外观检测", "AOI-01"],
] as const).map(([id, title, name, state, time, plan, done, step, machine], index) => ({
  details: { 工艺路线: "备料 → " + step + " → 终检", 设备编号: machine, 责任班组: index % 2 ? "乙班" : "甲班" },
  attachments: index < 2 ? [textAttachment("工艺说明.txt", title + " · " + step + " · " + machine)] : undefined,
  id, values: { title, name, state, time: "2026-" + time, plan, done, extra: `工序：${step} · 设备：${machine}` },
}));

const wmsRows = ([
  ["IN-1204-286", "深沟球轴承", "零件仓", "采购入库", "待复核", "15:12", 480, "A-03-02", "LOT-2612-20"],
  ["OUT-1204-285", "铝合金型材", "原料仓", "生产领料", "待过账", "14:50", 160, "B-02-08", "LOT-2612-21"],
  ["IN-1204-284", "包装纸箱", "辅料仓", "采购入库", "已过账", "13:40", 1200, "C-01-04", "LOT-2612-22"],
  ["OUT-1204-283", "不锈钢螺栓", "零件仓", "生产领料", "待复核", "11:30", 3000, "A-06-01", "LOT-2612-23"],
  ["OUT-1204-282", "硅胶垫片", "零件仓", "销售出库", "待复核", "10:12", 960, "A-02-03", "LOT-2612-24"],
  ["OUT-1204-281", "保护膜", "辅料仓", "销售出库", "已过账", "09:42", 75, "C-05-02", "LOT-2612-25"],
  ["IN-1204-280", "冷轧钢板", "原料仓", "采购入库", "待复核", "08:54", 110, "B-01-07", "LOT-2612-26"],
] as const).map(([id, title, name, channel, state, clock, amount, bin, lot]) => ({
  id, values: { title, name, channel, state, time: "2026-12-04 " + clock, amount, extra: `库位：${bin} · 批次：${lot}` },
}));

const itRows = ([
  ["INC-2612-932", "门店收银终端离线", "未分派", "门店系统", "待受理", "15:45", 1, "华东门店"],
  ["INC-2612-931", "新员工邮箱开通", "未分派", "办公服务", "待受理", "15:30", 3, "人事部"],
  ["INC-2612-930", "报表导出超时", "周远", "数据平台", "处理中", "14:18", 2, "财务部"],
  ["INC-2612-929", "无线网络频繁断开", "江禾", "办公服务", "待确认", "12:55", 2, "行政部"],
  ["INC-2612-928", "数仓同步延迟", "陈青", "数据平台", "处理中", "11:46", 1, "运营部"],
  ["INC-2612-927", "小票模板调整", "林墨", "门店系统", "已关闭", "10:13", 4, "华南门店"],
  ["INC-2612-926", "会议室投屏异常", "未分派", "办公服务", "待受理", "09:28", 3, "行政部"],
] as const).map(([id, title, name, channel, state, clock, amount, department]) => ({
  id, values: { title, name, channel, state, time: "2026-12-04 " + clock, amount, extra: "提单部门：" + department },
}));

const catalog = {
  shop: {
    label: "电商零售", brand: "纸间书店", area: "运营工作台", description: "交易记录 · 2026 年 12 月 1–4 日",
    icon: "book-open", accent: "#843d43", title: "订单管理", noun: "订单", scopeKey: "channel", rows: shopRows,
    batchAction: { label: "标记已核对", field: "checked", from: "待核对", to: "已核对" },
    fields: [
      id("订单号"), text("title", "商品"), text("name", "客户"), text("phone", "手机号", false), text("channel", "销售渠道"),
      choice("state", "订单状态", ["待发货", "已发货", "已完成", "已取消"]), date("下单时间"),
      { key: "price", label: "单价（元）", type: "money", required: true, min: 0, max: 1e10 },
      { ...quantity("qty", "数量", 1), totalLabel: "总数量" },
      { key: "paid", label: "实付金额（元）", type: "money", totalLabel: "总金额", required: true, min: 0, max: 1e10 },
      choice("checked", "核对状态", ["待核对", "已核对"]),
    ],
  },
  mes: {
    label: "MES 制造执行", brand: "制造执行中心", area: "车间调度", description: "十二月排程 · 报工数量与计划进度",
    icon: "settings", accent: "#276258", title: "生产工单", noun: "工单", scopeKey: "name", rows: mesRows,
    batchAction: { label: "下达工单", field: "state", from: "待下达", to: "已下达" }, validate: validateProduction,
    fields: [
      id("工单号"), text("title", "产品"), text("name", "生产线"),
      choice("state", "工单状态", ["待下达", "已下达", "生产中", "已完工"]), date("计划开工"),
      quantity("plan", "计划数量", 1), quantity("done", "报工数量", 0),
      { key: "progress", label: "报工进度（%）", type: "number", readonly: true, derive: productionProgress, dependsOn: ["plan", "done"] },
      text("extra", "作业备注", false),
    ],
  },
  wms: {
    label: "WMS 仓储", brand: "仓储作业中心", area: "收发存管理", description: "当日仓库作业 · 单据复核与过账",
    icon: "truck", accent: "#345e8a", title: "出入库单", noun: "单据", scopeKey: "channel", rows: wmsRows,
    batchAction: { label: "复核通过", field: "state", from: "待复核", to: "待过账" },
    fields: [
      id("单据号"), text("title", "物料"), text("name", "仓库"), text("channel", "业务类型"),
      choice("state", "单据状态", ["待复核", "待过账", "已过账"]), date("制单时间"), quantity("amount", "收发数量", 1),
      text("extra", "作业备注", false),
    ],
  },
  it: {
    label: "IT 服务台", brand: "企业服务台", area: "事件管理", description: "运维值班队列 · 事件受理与跟进",
    icon: "user", accent: "#60528a", title: "服务工单", noun: "工单", scopeKey: "channel", rows: itRows,
    batchAction: { label: "由我受理", field: "state", from: "待受理", to: "处理中", values: { name: "我（值班员）" } },
    fields: [
      id("工单号"), text("title", "问题摘要"), text("name", "处理人"), text("channel", "服务组"),
      choice("state", "工单状态", ["待受理", "处理中", "待确认", "已关闭"]), date("提交时间"),
      quantity("amount", "优先级（1–4）", 1, 4), text("extra", "工单备注", false),
    ],
  },
  ...additionalScenes,
} satisfies Record<string, Scene>;

export type SceneKey = keyof typeof catalog;
export const scenes: Record<SceneKey, Scene> = catalog;
export const sceneKeys = Object.keys(catalog) as SceneKey[];
