import { useMemo } from "react";
import { ChatPanel } from "../../shared/chat/ChatPanel";
import { message } from "../../shared/chat/model";
import type { ChatProps, ChatSource, SupportMode } from "../../shared/chat/types";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { delay } from "../../utils/delay/delay";
import "./support.css";
export type * from "../../shared/chat/types";

export interface SupportOrder {
  name: string;
  description: string;
  amount: string;
  status: string;
  tracking?: string[];
}
export interface SupportChatProps extends ChatProps {
  mode?: SupportMode;
  title?: string;
  allowHandoff?: boolean;
  showOrder?: boolean;
  order?: SupportOrder;
  quickQuestions?: boolean;
  questions?: string[];
  agentNames?: Partial<Record<SupportMode, string>>;
}
const agents = { bot: "小屿 · 机器人", ai: "小屿 · AI 客服", human: "小林 · 人工客服" };
const example: SupportOrder = {
  name: "沿海慢行",
  description: "精装版 × 1",
  amount: "¥ 68.00",
  status: "运输中 · 尾号 8261",
  tracking: ["今天 09:35　到达杭州分拨中心", "昨天 17:10　快递已揽收"],
};
const topics = ["修改地址", "退换货", "开发票"];
function createMock(mode: SupportMode, order: SupportOrder | undefined, names: typeof agents): ChatSource {
  return {
    async load() {
      const author = names[mode];
      const hello =
        mode === "human"
          ? "您好，我是人工客服。请问有什么可以帮您？"
          : mode === "ai"
            ? "你好，我是小屿 AI 客服。可以直接告诉我你遇到的问题。"
            : "你好，我是书店小助手。你可以选择下方的问题，或输入关键词。";
      const messages = [message(author, hello, "10:18")];
      if (order) {
        messages.push(
          message("我", "昨天买的书，什么时候能到？", "10:19"),
          message(
            author,
            mode === "human"
              ? "我刚查过了，包裹预计明天下午送到。"
              : mode === "ai"
                ? "《" + order.name + "》预计明天下午送达。如果不方便收件，我可以帮你整理改约步骤。"
                : "查询到最近一笔订单，预计明天送达。",
            "10:19",
            { tracking: order.tracking },
          ),
        );
      }
      return [{ id: "support", name: "在线咨询", agent: mode, messages }];
    },
    async action(_id, action, signal) {
      if (action.type === "handoff") await delay(1300, { signal });
    },
    async send({ agent = mode, roomId, message: m, replyId, handoffRequested }, emit, signal) {
      if (handoffRequested) return;
      const logistics = /物流|到达|快递|送到|什么时候/.test(m.text);
      const answer = logistics
        ? order
          ? "预计明天送达。"
          : "请先提供订单编号。"
        : /发票/.test(m.text)
          ? "打开订单详情，选择「申请发票」，填写抬头和接收邮箱即可。"
          : /退|换货/.test(m.text)
            ? "在「我的订单」里找到对应的书，点击「申请售后」可以查看退换货进度。"
            : /地址|改约/.test(m.text)
              ? "请打开订单的物流详情，点击「联系快递员」确认能否改派。"
              : agent === "bot"
                ? "可以输入「查物流」「修改地址」「退换货」或「开发票」。"
                : agent === "human"
                  ? "收到，我帮你核对一下。方便再说一下希望怎么处理吗？"
                  : "需要查询配送，还是处理售后？告诉我具体情况，我帮你梳理下一步。";
      await delay(agent === "human" ? 1100 : 480, { signal });
      const reply = message(names[agent], answer, undefined, {
        id: replyId,
        tracking: logistics ? order?.tracking : undefined,
      });
      if (agent === "ai") {
        for (let n = 2; n < answer.length; n += 2) {
          emit({
            type: "message",
            roomId,
            message: { ...reply, text: answer.slice(0, n), tracking: undefined },
          });
          await delay(55, { signal });
        }
      }
      emit({ type: "message", roomId, message: reply });
    },
  };
}
export function SupportChat({
  mode = "bot",
  source = "mock",
  title = "纸间书店",
  allowHandoff = true,
  showOrder = true,
  order,
  quickQuestions = true,
  questions = topics,
  agentNames,
  ...props
}: SupportChatProps) {
  const detail = order ?? (source === "mock" ? example : undefined);
  const names = useMemo(() => ({ ...agents, ...agentNames }), [agentNames]);
  const adapter = useMemo(
    () => (source === "mock" ? createMock(mode, detail, names) : source),
    [source, detail, mode, names],
  );
  const visible = showOrder && !!detail;
  return (
    <ChatPanel
      {...props}
      key={mode}
      source={adapter}
      kind="support"
      mock={source === "mock"}
      service={{
        title,
        agent: mode,
        agentNames: names,
        allowHandoff: mode !== "human" && allowHandoff,
        showOrder: visible,
        quick: quickQuestions ? questions : [],
        side: visible
          ? (ask) => (
              <aside className="chat-order" aria-label="关联订单">
                <strong>
                  <IconGlyph name="receipt" size={17} />
                  关联订单
                </strong>
                <div className="chat-ticket">
                  <div className="chat-item">
                    <span className="chat-book">{detail.name}</span>
                    <div className="chat-grow">
                      <strong>{detail.name}</strong>
                      <small>{detail.description}</small>
                      <b>{detail.amount}</b>
                    </div>
                  </div>
                  <div className="chat-delivery">
                    <IconGlyph name="truck" size={16} />
                    {detail.status}
                  </div>
                  <button type="button" className="chat-transfer" onClick={() => ask("查看物流")}>
                    查看物流
                  </button>
                </div>
                {quickQuestions && questions.length > 0 && (
                  <div className="chat-faq">
                    <strong>常见问题</strong>
                    {questions.map((q) => (
                      <button key={q} type="button" onClick={() => ask(q)}>
                        {q}
                        <IconGlyph name="arrow-right" size={15} />
                      </button>
                    ))}
                  </div>
                )}
              </aside>
            )
          : undefined,
      }}
    />
  );
}
