export type Field = { kind: "icon" | "text"; key: string };
const labels: Record<string, string> = {
  retry: "重试按钮", failed: "失败提示", replaceAction: "覆盖按钮", dropAction: "丢弃按钮",
  title: "弹窗标题", body: "操作说明", yes: "确认按钮", no: "取消按钮", alt: "第三个按钮",
  subject: "操作对象", subjectInfo: "补充信息", custom: "卡片标题", customInfo: "卡片说明",
  ack: "勾选提示", phrase: "指定文字", symbol: "标题图标", close: "关闭图标", busy: "提交中文案",
  before: "左侧版本", after: "右侧版本", connector1: "连接符号", connector2: "连接符号", folder: "收藏夹",
};
export function editLabel(key: string) {
  return labels[key] ?? "场景内容";
}
export function wordLimit(key: string) {
  if (key === "body") return 140;
  if (["yes", "no", "alt", "replaceAction", "dropAction", "retry", "busy"].includes(key)) return 18;
  if (key === "phrase") return 22;
  return 60;
}
export const optional = (key: string) => ["body", "alt", "subjectInfo", "customInfo"].includes(key);
