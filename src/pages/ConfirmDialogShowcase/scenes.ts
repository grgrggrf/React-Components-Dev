import type { SceneConfig, Selection } from "./Example";

const presets = [
  ["publish", "发布视频 · 自定义", "创作中心", "发布视频", "确认发布这条视频？", "发布后所有人都可以观看、评论和分享。已关注你的用户会收到更新提醒。", "确认发布", "继续编辑", "正在发布", "send", "#1D63DF"],
  ["unlist", "批量下架 · 跳过锁定", "商品管理", "批量下架", "下架选中的商品？", "下架后商品将停止销售。活动锁定的商品会自动跳过，已付款订单不受影响。", "下架 {数量} 件", "暂不下架", "正在下架", "layers", "#CE3946"],
  ["access", "成员授权 · 权限期限", "成员管理", "修改权限", "授予项目管理权限？", "周屿将能够邀请成员、编辑项目设置和导出项目数据。到期后自动恢复为编辑者。", "确认授权", "取消", "正在授权", "shield-check", "#265ED1"],
  ["conflict", "版本冲突 · 保留副本", "方案同步", "处理冲突", "保留哪个版本？", "同事已更新「评论点赞」。保留两份会将本机修改另存为副本，云端版本保持不变。", "保留两份", "暂不处理", "正在同步", "dependency", "#5852CF"],
  ["refund", "订单退款 · 金额核对", "售后订单", "发起退款", "确认原路退款？", "请核对本次退款的商品。款项将退回订单原支付账户，提交后不能撤销。", "确认退款", "取消", "正在退款", "credit-card", "#C63846"],
  ["return", "审批退回 · 必填理由", "审批中心", "退回申请", "退回这份报销申请？", "申请人将收到退回理由，补充材料后可以重新提交。", "退回申请", "继续审核", "正在退回", "reply", "#C64532"],
  ["upload", "中断上传 · 保留进度", "上传任务", "停止上传", "停止上传这个文件？", "已上传的部分可以保留 24 小时。选择立即丢弃后，下次需要从头开始。", "停止上传", "继续上传", "正在停止", "stop", "#CD3C48"],
  ["devices", "退出登录 · 选择设备", "登录设备", "退出登录", "退出哪些设备？", "勾选的设备将需要重新登录。未勾选的设备可以继续使用。", "退出 {数量} 台", "取消", "正在退出", "log-in", "#225FD8"],
  ["favorite", "取消收藏 · 单项确认", "我的收藏", "取消收藏", "取消收藏这份方案？", "仅移除下方方案，其他收藏不受影响。", "取消收藏", "保留方案", "正在移除", "heart", "#DC384C"],
  ["sync", "登录同步 · 合并确认", "账号与同步", "合并收藏", "合并本机与账号收藏？", "将本机方案同步到林知夏的账号。相同配置只保留一份，同名的不同配置会分别保留。", "合并收藏", "暂不同步", "正在合并", "refresh", "#206CE7"],
  ["leave", "离开页面 · 保存修改", "图标库", "离开编辑页", "离开前保存修改？", "「评论点赞」有未保存的修改。现在离开，这些修改将会丢失。", "保存并离开", "继续编辑", "正在保存", "edit", "#206CE7"],
  ["delete", "永久删除 · 输入确认", "回收站", "永久删除", "永久删除这批方案？", "选中的 12 份方案将从回收站彻底移除。此操作无法撤销。", "永久删除", "取消", "正在删除", "shield-check", "#D83343"],
  ["history", "手机 · 底部确认", "浏览历史", "清空历史", "清空浏览历史？", "清除后无法恢复，收藏的作品不受影响。", "清空 {数量} 条记录", "取消", "正在清空", "trash", "#DB3549"],
] as const;
export type SceneId = typeof presets[number][0];
export const scenes = presets.map(([value, label, area, trigger, , , , , , icon, color]) => ({ value, label, area, trigger, icon, color }));

export function makeScene(id: SceneId): SceneConfig {
  const item = presets.find(preset => preset[0] === id) ?? presets[0];
  const [, , area, trigger, title, body, yes, no, busy, symbol, accent] = item;
  const config: SceneConfig = {
    id, words: {
      area, trigger, title, body, yes, no, busy, alt: id === "leave" ? "放弃修改" : "",
      ack: id === "access" ? "我已核对成员身份和授权范围" : "我已了解此次操作的影响",
      prefix: "请输入", suffix: "以确认", phrase: id === "delete" ? "旧版图标" : "确认",
      reason: "操作理由", custom: area, customInfo: "操作对象 · 1 项", retry: "重新提交", failed: "操作未完成",
    },
    art: {
      symbol: { name: symbol }, close: { name: "close" }, custom: { name: "folder", color: "#3477db" },
      yes: { name: "none" }, no: { name: "none" }, alt: { name: "none" },
      retry: { name: "none" }, failed: { name: "circle-alert" },
    },
    gate: id === "delete" ? "phrase" : id === "access" ? "check" : id === "return" ? "reason" : "none",
    detail: "scene", minimum: 4, seconds: 3,
    appearance: { accent, radius: id === "history" ? 22 : 17, width: id === "history" ? 354 : 442,
      roundIcon: false, layout: id === "history" ? "sheet" : "center", theme: "auto",
      primaryFirst: false, showClose: true, mask: true, maskClosable: false },
  };
  const { words, art } = config;
  function subject(name: string, info: string, image: SceneConfig["art"][string]) {
    config.summary = "subject";
    words.subject = name;
    words.subjectInfo = info;
    art.subject = image;
  }
  switch (id) {
    case "publish":
      subject("山间列车的清晨", "旅行日记 · 公开 · 1080P", { name: "poster" });
      break;
    case "unlist":
      config.multiple = true;
      config.choices = [{ id: "bag", selected: true }, { id: "cup", selected: true }, { id: "book", selected: true }, { id: "chair", locked: true }];
      Object.assign(words, { bag: "帆布托特包", bagMeta: "余量 36 件", cup: "轻量旅行杯", cupMeta: "余量 18 件",
        book: "旅行手账本", bookMeta: "余量 42 件", chair: "露营折叠椅", chairMeta: "活动锁定", tally: "本次下架" });
      break;
    case "access":
      subject("周屿", "编辑者　→　项目管理员", { name: "avatar" });
      config.choices = [{ id: "day" }, { id: "week", selected: true }, { id: "month" }];
      Object.assign(words, { group: "授权时长", day: "1 天", week: "7 天", month: "30 天" });
      break;
    case "conflict":
    case "leave": {
      const conflict = id === "conflict";
      config.summary = "compare";
      Object.assign(words, conflict
        ? { before: "本机修改 · 14:32", beforeValue: "42 px · 黄色", after: "云端最新 · 14:36", afterValue: "32 px · 红色",
          both: "保留两份", bothMeta: "推荐", replace: "用本机覆盖云端", replaceMeta: "替换原方案",
          overwrite: "我已核对云端版本，同意覆盖同事的修改", replaceAction: "确认覆盖" }
        : { before: "原方案", beforeValue: "32 px · #F43F5E", after: "当前修改", afterValue: "42 px · #F6B713" });
      const red = { name: "heart-filled", size: 32, color: "#F43F5E" } as const;
      const yellow = { name: "heart-filled", size: 42, color: "#F6B713" } as const;
      art.before = conflict ? yellow : red;
      art.after = conflict ? red : yellow;
      art.connector1 = { name: conflict ? "dependency" : "arrow-right" };
      if (conflict) config.choices = [{ id: "both", selected: true }, { id: "replace" }];
      break;
    }
    case "refund":
      subject("订单 SO-1204-148", "支付金额 ¥118.50 · 尾号 0621", { name: "credit-card", color: "#167e85" });
      config.multiple = true;
      config.choices = [{ id: "cup", cents: 7900, selected: true }, { id: "book", cents: 3950, selected: true }];
      Object.assign(words, { cup: "轻量旅行杯", book: "旅行手账本", tally: "本次退款" });
      break;
    case "return":
      subject("差旅报销 · ¥1,280.00", "陈悦 · 市场部 · BX-2408", { name: "book-open", color: "#4c75df" });
      Object.assign(words, { invoice: "缺少发票附件", amount: "报销金额与发票不一致", breakdown: "请补充费用明细" });
      config.suggestions = ["invoice", "amount", "breakdown"];
      break;
    case "upload":
      subject("海边日记.mp4", "已上传 340 MB / 500 MB", { name: "play", color: "#3274d3" });
      config.summary = "progress";
      config.choices = [{ id: "save", selected: true }, { id: "drop" }];
      Object.assign(words, { save: "保留上传进度", saveMeta: "稍后续传", drop: "丢弃已上传部分", dropMeta: "不可恢复", dropAction: "停止并丢弃" });
      break;
    case "devices":
      config.multiple = true;
      config.choices = [{ id: "computer", selected: true }, { id: "phone" }, { id: "tablet" }];
      Object.assign(words, { computer: "当前电脑", computerMeta: "Windows · Chrome", phone: "我的手机",
        phoneMeta: "iPhone · 10 分钟前", tablet: "客厅平板", tabletMeta: "iPad · 昨天", tally: "即将退出" });
      break;
    case "favorite":
      subject("评论点赞", "爱心 · 32 px · #F43F5E", { name: "heart-filled", size: 32, color: "#F43F5E" });
      words.folder = "社区互动";
      art.folder = { name: "folder" };
      break;
    case "sync":
      config.summary = "merge";
      Object.assign(words, { local: "本机", localValue: "5", cloud: "账号", cloudValue: "3", merged: "合并后", mergedValue: "7",
        tip: "已识别 1 份重复方案，合并后可在其他设备使用。" });
      art.connector1 = { name: "plus" };
      art.connector2 = { name: "arrow-right" };
      break;
    case "delete":
      subject("旧版图标", "12 份方案 · 回收站", { name: "folder", color: "#d79b2c" });
      break;
    case "history":
      config.choices = [{ id: "week", selected: true }, { id: "all" }];
      Object.assign(words, { week: "最近 7 天", weekMeta: "3 条", all: "全部时间", allMeta: "4 条" });
      break;
  }
  return config;
}

export function resultText({ words, id, detail }: SceneConfig, selection: Selection) {
  const count = selection.selectedIds.length;
  const first = selection.selectedIds[0];
  if (detail !== "scene") return "已执行「" + (words.yes.includes("{数量}") ? words.trigger : words.yes) + "」";
  switch (id) {
    case "publish": return "已发布「" + words.subject + "」";
    case "unlist": return "已下架 " + count + " 件商品，已跳过 1 件锁定商品";
    case "access": return "已授予" + words.subject + " " + words[first] + " 项目管理权限";
    case "conflict": return selection.overwrite ? "云端已更新为本机版本" : "已另存本机副本，云端原版已保留";
    case "refund": return "已提交 ¥" + ((selection.amountCents ?? 0) / 100).toFixed(2) + " 原路退款申请";
    case "return": return "报销申请已退回";
    case "upload": return first === "save" ? "上传已停止，进度保留 24 小时" : "已停止上传并丢弃临时文件";
    case "devices": return "已退出 " + count + " 台设备";
    case "favorite": return "已取消收藏「" + words.subject + "」";
    case "sync": return "已合并 " + words.mergedValue + " 份方案";
    case "leave": return "修改已保存，已离开编辑页";
    case "delete": return "已永久删除「" + words.subject + "」";
    default: return "已清空 " + (first === "week" ? 3 : 4) + " 条浏览记录";
  }
}
