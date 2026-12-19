import type { TableField, TableRecord } from "../../uiComponents/BusinessTable/types";
import { choice, date, id, quantity, text, textAttachment, type Scene } from "./sceneFields";
import { defectRate, purchaseTotal, validateAttendance, validateInspection, validateLeave, validatePurchase } from "./rowRules";

type Sample = [title: string, name: string, channel: string, state: string, time: string, details: TableRecord["values"]];

// 所有场景共用的查询字段保持一致，业务列及其校验规则由场景定义。
function records(prefix: string, samples: Sample[], attachment?: [string, string]): TableRecord[] {
  return samples.map(([title, name, channel, state, time, details], i) => ({
    id: `${prefix}-2612-${108 - i}`,
    values: { title, name, channel, state, time: "2026-" + time, ...details },
    attachments: i === 0 && attachment ? [textAttachment(...attachment)] : undefined,
  }));
}

function money(key: string, label: string): TableField {
  return { key, label, type: "money", required: true, min: 0, max: 1e10 };
}

function transition(label: string, from: string, to: string) {
  return { label, field: "state", from, to };
}

export const additionalScenes = {
  erp: {
    label: "ERP 采购管理", brand: "远川制造", area: "供应链中心", description: "采购订单 · 供应商与交付跟踪",
    icon: "cart", accent: "#1d637d", title: "采购订单", noun: "采购单", scopeKey: "channel",
    batchAction: transition("提交采购审核", "草稿", "待审核"), validate: validatePurchase,
    fields: [
      id("采购单号"), text("title", "采购物料"), text("name", "供应商"),
      choice("channel", "物料类别", ["标准件", "原材料", "包装材料"]), choice("state", "采购状态", ["草稿", "待审核", "已下单", "已收货"]),
      date("制单时间"), quantity("qty", "采购数量", 1, 1000000), money("price", "含税单价（元）"),
      { key: "total", label: "采购总额（元）", type: "money", readonly: true, derive: purchaseTotal, dependsOn: ["price", "qty"] },
      text("buyer", "采购员"),
    ],
    rows: records("PO", [
      ["深沟球轴承", "启航轴承", "标准件", "草稿", "12-11 15:20", { qty: 480, price: 18.6, buyer: "叶晴" }],
      ["防静电周转箱", "安宁包装", "包装材料", "待审核", "12-11 11:05", { qty: 80, price: 42, buyer: "林畅" }],
      ["铝合金型材", "合川金属", "原材料", "已下单", "12-10 16:35", { qty: 160, price: 86.5, buyer: "周南" }],
      ["内六角螺栓", "明达紧固件", "标准件", "草稿", "12-10 10:15", { qty: 3000, price: 0.42, buyer: "叶晴" }],
      ["瓦楞纸箱", "安宁包装", "包装材料", "已收货", "12-09 14:20", { qty: 1200, price: 3.8, buyer: "林畅" }],
      ["冷轧钢板", "合川金属", "原材料", "已下单", "12-08 10:25", { qty: 110, price: 326, buyer: "周南" }],
      ["推力球轴承", "启航轴承", "标准件", "待审核", "12-07 09:42", { qty: 200, price: 24.5, buyer: "叶晴" }],
      ["气泡缓冲袋", "安宁包装", "包装材料", "已收货", "12-06 16:50", { qty: 600, price: 1.15, buyer: "林畅" }],
    ], ["报价说明.txt", "本次报价含税含运费，分两批到货，每批 240 件。"]),
  },
  crm: {
    label: "CRM 客户管理", brand: "青屿科技", area: "销售中心", description: "销售机会 · 客户跟进与预计成交额",
    icon: "users", accent: "#365fa3", title: "客户跟进", noun: "商机", scopeKey: "channel",
    batchAction: transition("开始跟进", "新线索", "跟进中"),
    fields: [
      id("商机编号"), text("title", "客户名称"), text("name", "客户经理"),
      choice("channel", "线索来源", ["官网咨询", "行业展会", "客户转介"]), choice("state", "销售阶段", ["新线索", "跟进中", "已报价", "已成交", "已关闭"]),
      date("更新时间"), money("amount", "预计成交额（元）"), text("note", "跟进记录", false),
    ],
    rows: records("CRM", [
      ["青山物流", "沈言", "官网咨询", "新线索", "12-11 16:20", { amount: 48000, note: "咨询仓储系统对接" }],
      ["南栖酒店", "林墨", "客户转介", "已报价", "12-11 15:10", { amount: 126000, note: "等待门店数确认" }],
      ["海岸文创", "苏禾", "行业展会", "跟进中", "12-11 10:25", { amount: 26800, note: "周一演示会员管理" }],
      ["森谷制造", "沈言", "行业展会", "新线索", "12-10 17:30", { amount: 300000, note: "需要生产排程方案" }],
      ["一方设计", "苏禾", "官网咨询", "已成交", "12-10 12:20", { amount: 16800, note: "已转交实施团队" }],
      ["蓝桥零售", "林墨", "官网咨询", "跟进中", "12-09 15:00", { amount: 75500, note: "安排试用" }],
      ["启文教育", "苏禾", "客户转介", "已关闭", "12-08 14:12", { amount: 36000, note: "本年度预算暂停" }],
      ["远帆供应链", "沈言", "客户转介", "已报价", "12-07 11:20", { amount: 92000, note: "补充培训计划" }],
    ]),
  },
  hr: {
    label: "HR 人力资源", brand: "云杉集团", area: "人力资源部", description: "员工档案 · 2026 年 11 月考勤核对",
    icon: "user-plus", accent: "#805077", title: "员工考勤", noun: "考勤记录", scopeKey: "channel",
    batchAction: transition("提交复核", "待核对", "复核中"), validate: validateAttendance,
    fields: [
      id("考勤编号"), text("staffId", "员工工号"), text("name", "员工姓名"), text("title", "岗位"),
      choice("channel", "所属部门", ["研发部", "运营部", "生产部", "行政部"]), choice("state", "核对状态", ["待核对", "复核中", "待补正", "已确认"]),
      date("统计时间"), quantity("scheduled", "应出勤天数", 0, 31), quantity("present", "出勤天数", 0, 31),
      { key: "overtime", label: "加班时数", type: "number", min: 0, required: true },
    ],
    rows: records("ATT", [
      ["产品经理", "林知夏", "研发部", "待核对", "12-03 15:12", { staffId: "E018", scheduled: 21, present: 21, overtime: 4 }],
      ["装配员", "陆嘉", "生产部", "待补正", "12-03 14:30", { staffId: "E052", scheduled: 22, present: 20, overtime: 2 }],
      ["内容编辑", "唐可", "运营部", "复核中", "12-03 10:45", { staffId: "E065", scheduled: 21, present: 20, overtime: 0 }],
      ["前端工程师", "周远", "研发部", "待核对", "12-02 17:30", { staffId: "E027", scheduled: 21, present: 21, overtime: 1.5 }],
      ["行政专员", "许青", "行政部", "已确认", "12-02 15:18", { staffId: "E011", scheduled: 21, present: 21, overtime: 0 }],
      ["检验员", "余澄", "生产部", "已确认", "12-02 11:05", { staffId: "E074", scheduled: 22, present: 22, overtime: 6 }],
      ["用户运营", "方宁", "运营部", "待核对", "12-01 14:05", { staffId: "E043", scheduled: 21, present: 19, overtime: 3 }],
      ["测试工程师", "沈言", "研发部", "复核中", "12-01 10:10", { staffId: "E032", scheduled: 21, present: 21, overtime: 2 }],
    ]),
  },
  finance: {
    label: "财务系统", brand: "望海商贸", area: "财务中心", description: "收支流水 · 多币种原币金额与报销审批",
    icon: "credit-card", accent: "#216652", title: "收支与报销", noun: "流水", scopeKey: "channel",
    batchAction: transition("提交复核", "待提交", "待复核"),
    fields: [
      id("流水号"), text("title", "业务摘要"), text("name", "经办人"),
      choice("channel", "收支类型", ["收入", "支出", "费用报销"]), choice("state", "审批状态", ["待提交", "待复核", "已退回", "已入账"]),
      date("发生时间"), choice("currency", "币种", ["CNY", "USD", "EUR"]),
      { key: "amount", label: "原币金额", type: "number", financial: true, required: true, min: 0, max: 1e10 },
      text("account", "结算账户"),
    ],
    rows: records("FIN", [
      ["杭州差旅报销", "吴凡", "费用报销", "待提交", "12-11 15:40", { currency: "CNY", amount: 1862.5, account: "基本户" }],
      ["海外订单尾款", "沈言", "收入", "已入账", "12-11 11:30", { currency: "USD", amount: 9360, account: "美元户" }],
      ["仓库租金", "陈露", "支出", "待复核", "12-10 16:10", { currency: "CNY", amount: 26000, account: "基本户" }],
      ["软件订阅续费", "孟凡", "支出", "待提交", "12-10 10:45", { currency: "EUR", amount: 459.9, account: "欧元户" }],
      ["展会交通补贴", "吴凡", "费用报销", "已退回", "12-09 12:40", { currency: "CNY", amount: 325, account: "基本户" }],
      ["渠道服务费", "陈露", "支出", "已入账", "12-08 17:20", { currency: "USD", amount: 1200, account: "美元户" }],
      ["售后服务回款", "沈言", "收入", "待复核", "12-08 09:30", { currency: "EUR", amount: 4180, account: "欧元户" }],
      ["办公用品报销", "安然", "费用报销", "已入账", "12-07 10:15", { currency: "CNY", amount: 214.8, account: "基本户" }],
    ], ["差旅明细.txt", "往返交通 962.50 元，住宿 900.00 元。"]),
  },
  oa: {
    label: "OA 协同办公", brand: "栖木设计", area: "行政中心", description: "请假申请 · 假别与审批记录",
    icon: "file", accent: "#5a519b", title: "请假审批", noun: "请假单", scopeKey: "channel",
    batchAction: transition("受理申请", "待受理", "审批中"), validate: validateLeave,
    fields: [
      id("申请单号"), text("title", "请假事由"), text("name", "申请人"),
      choice("channel", "假别", ["年假", "调休", "事假", "病假"]), choice("state", "审批状态", ["待受理", "审批中", "已批准", "已退回"]),
      date("开始时间"), { ...date("结束时间"), key: "end" }, text("approver", "审批人"), text("note", "审批意见", false),
    ],
    rows: records("OA", [
      ["年末休假", "陈晨", "年假", "待受理", "12-21 09:00", { end: "2026-12-23 18:00", approver: "林文" }],
      ["周末值班调休", "方宁", "调休", "审批中", "12-18 13:30", { end: "2026-12-18 18:00", approver: "苏禾" }],
      ["家庭事务", "周远", "事假", "待受理", "12-17 09:00", { end: "2026-12-17 12:00", approver: "林文" }],
      ["异地探亲", "顾远", "年假", "已批准", "12-14 09:00", { end: "2026-12-16 18:00", approver: "苏禾", note: "交接完成" }],
      ["门诊复查", "乔一", "病假", "已批准", "12-11 09:00", { end: "2026-12-11 12:00", approver: "江南", note: "已核实" }],
      ["夜班调休", "陆嘉", "调休", "已退回", "12-10 13:30", { end: "2026-12-10 18:00", approver: "林文", note: "请补充值班日期" }],
      ["搬家", "余澄", "事假", "已批准", "12-08 09:00", { end: "2026-12-08 18:00", approver: "江南", note: "同意" }],
      ["错峰休假", "张庭", "年假", "已批准", "12-03 09:00", { end: "2026-12-04 18:00", approver: "苏禾", note: "已排班" }],
    ]),
  },
  qms: {
    label: "QMS 质量管理", brand: "远川制造", area: "质量中心", description: "质量检测 · 抽检不良率与不良品处置",
    icon: "shield-check", accent: "#28708b", title: "质量检验单", noun: "检验单", scopeKey: "channel",
    batchAction: transition("提交复判", "待复判", "复判中"), validate: validateInspection,
    fields: [
      id("检验单号"), text("title", "检验物料"), text("name", "检验员"),
      choice("channel", "检验环节", ["来料检验", "过程检验", "出货检验"]), choice("state", "处置状态", ["待复判", "复判中", "已放行", "已退货", "已返工"]),
      date("检验时间"), quantity("lotSize", "批次数量", 1), quantity("sample", "抽检数", 1), quantity("defects", "不良数", 0),
      { key: "rate", label: "不良率（%）", type: "number", readonly: true, derive: defectRate, dependsOn: ["defects", "sample"] },
      text("issue", "缺陷描述", false),
    ],
    rows: records("QC", [
      ["铝合金型材", "余澄", "来料检验", "待复判", "12-11 15:30", { lotSize: 600, sample: 80, defects: 3, issue: "表面划痕" }],
      ["减速箱总成", "韩星", "出货检验", "已放行", "12-11 10:40", { lotSize: 120, sample: 32, defects: 0 }],
      ["温控模块", "林琪", "过程检验", "复判中", "12-10 16:15", { lotSize: 300, sample: 50, defects: 2, issue: "温漂超差" }],
      ["深沟球轴承", "余澄", "来料检验", "已退货", "12-10 09:35", { lotSize: 480, sample: 50, defects: 8, issue: "转动异响" }],
      ["定位法兰", "林琪", "过程检验", "待复判", "12-09 11:10", { lotSize: 180, sample: 32, defects: 1, issue: "孔径超差" }],
      ["采集板", "韩星", "出货检验", "已返工", "12-08 14:20", { lotSize: 250, sample: 50, defects: 3, issue: "焊点不良" }],
      ["传动轴", "林琪", "过程检验", "已放行", "12-07 14:00", { lotSize: 90, sample: 20, defects: 0 }],
      ["瓦楞纸箱", "余澄", "来料检验", "已放行", "12-07 08:40", { lotSize: 1200, sample: 80, defects: 0 }],
    ], ["检验说明.txt", "发现 3 件表面划痕，已单独隔离并标记批次。"]),
  },
  equipment: {
    label: "设备管理", brand: "远川制造", area: "设备保障部", description: "设备台账 · 运行状态与维修保养计划",
    icon: "settings", accent: "#886024", title: "设备维保", noun: "设备", scopeKey: "channel",
    batchAction: transition("安排检修", "待检修", "检修中"),
    fields: [
      id("设备编号"), text("title", "设备名称"), text("name", "负责人"),
      choice("channel", "所属车间", ["机加车间", "电子车间", "装配车间"]), choice("state", "设备状态", ["运行中", "待检修", "检修中", "停用"]),
      date("上次维保时间"), { ...date("下次保养时间"), key: "nextService", required: false }, text("task", "维保项目"),
    ],
    rows: records("EQ", [
      ["数控车床", "冯强", "机加车间", "待检修", "12-11 14:00", { nextService: "2026-12-18 09:00", task: "检查主轴振动" }],
      ["回流焊炉", "钱源", "电子车间", "运行中", "12-11 10:00", { nextService: "2027-01-11 10:00", task: "温区校准" }],
      ["扭矩测试仪", "顾远", "装配车间", "检修中", "12-10 15:00", { nextService: "2026-12-15 14:00", task: "更换传感器" }],
      ["立式加工中心", "冯强", "机加车间", "运行中", "12-09 11:20", { nextService: "2027-01-09 11:00", task: "导轨润滑" }],
      ["贴片机", "钱源", "电子车间", "待检修", "12-08 10:00", { nextService: "2026-12-16 08:00", task: "校正取料偏差" }],
      ["气密性检测台", "赵平", "装配车间", "运行中", "12-06 13:20", { nextService: "2027-01-06 09:00", task: "检查密封圈" }],
      ["影像测量仪", "周南", "机加车间", "停用", "12-03 10:10", { task: "封存检查" }],
      ["自动锁螺丝机", "赵平", "装配车间", "运行中", "12-01 15:20", { nextService: "2026-12-15 15:00", task: "清洁送料轨道" }],
    ]),
  },
  video: {
    label: "视频网站后台", brand: "星屿视频", area: "内容治理", description: "视频审核 · 评论管理与账号处置模拟",
    icon: "tv", accent: "#875383", title: "内容审核", noun: "审核单", scopeKey: "channel",
    batchAction: transition("领取审核单", "待领取", "审核中"),
    fields: [
      id("审核单号"), text("title", "关联内容"), text("name", "用户昵称"), text("userId", "用户 ID"),
      choice("channel", "审核类型", ["视频审核", "评论举报", "账号举报", "账号申诉"]),
      choice("state", "审核状态", ["待领取", "审核中", "待复核", "已结案"]), date("提交时间"),
      choice("action", "处置意见", ["待定", "通过", "下架视频", "隐藏评论", "封禁账号", "解除封禁", "维持原判"]),
      text("reason", "审核备注", false),
    ],
    rows: records("MOD", [
      ["海岸来信 · 第 4 集", "灯塔观察员", "视频审核", "待领取", "12-11 15:20", { userId: "U0168", action: "待定" }],
      ["评论 C2048", "柠檬汽水", "评论举报", "审核中", "12-11 14:52", { userId: "U0916", action: "待定", reason: "疑似重复推广" }],
      ["账号异常活动", "午后山风", "账号举报", "待复核", "12-10 16:50", { userId: "U2016", action: "封禁账号", reason: "频繁发布垃圾评论" }],
      ["城市影像手记", "向海", "视频审核", "已结案", "12-10 12:20", { userId: "U3278", action: "通过" }],
      ["评论 C2031", "北岛", "评论举报", "已结案", "12-09 17:30", { userId: "U0598", action: "隐藏评论", reason: "含引流广告" }],
      ["账号解封申请", "纸船", "账号申诉", "待领取", "12-09 10:02", { userId: "U9062", action: "待定" }],
      ["周末影像合集", "野渡", "视频审核", "已结案", "12-08 09:38", { userId: "U5214", action: "下架视频", reason: "重复搬运" }],
      ["封禁复查申请", "雨过天青", "账号申诉", "已结案", "12-07 09:20", { userId: "U0625", action: "解除封禁", reason: "申诉通过" }],
    ]),
  },
  system: {
    label: "系统管理", brand: "云杉集团", area: "账号中心", description: "用户管理 · 角色与数据权限范围模拟",
    icon: "key", accent: "#455b93", title: "用户与权限", noun: "用户", scopeKey: "channel",
    batchAction: transition("提交权限复核", "待提交", "复核中"),
    fields: [
      id("用户编号"), text("title", "登录账号"), text("name", "用户姓名"), text("department", "部门"),
      choice("channel", "角色", ["系统管理员", "部门主管", "业务专员", "审计员"]),
      choice("state", "账号状态", ["待提交", "复核中", "已启用", "已停用"]), date("申请时间"),
      choice("scope", "数据权限", ["仅本人", "本部门", "本部门及下级", "全公司"]),
    ],
    rows: records("USR", [
      ["lin.wen", "林文", "部门主管", "待提交", "12-11 16:00", { department: "运营部", scope: "本部门及下级" }],
      ["shen.yan", "沈言", "业务专员", "复核中", "12-11 11:20", { department: "销售部", scope: "仅本人" }],
      ["jiang.nan", "江南", "审计员", "已启用", "12-10 15:30", { department: "审计部", scope: "全公司" }],
      ["zhou.yuan", "周远", "系统管理员", "已启用", "12-09 14:05", { department: "信息部", scope: "全公司" }],
      ["yu.cheng", "余澄", "业务专员", "待提交", "12-09 10:30", { department: "质量部", scope: "本部门" }],
      ["su.he", "苏禾", "部门主管", "已启用", "12-08 15:00", { department: "销售部", scope: "本部门" }],
      ["qiao.yi", "乔一", "业务专员", "已停用", "12-07 10:40", { department: "运营部", scope: "仅本人" }],
      ["xu.qing", "许青", "业务专员", "已启用", "12-06 10:00", { department: "行政部", scope: "本部门" }],
    ]),
  },
} satisfies Record<string, Scene>;
