import { NotificationCenter } from "../../uiComponents/NotificationCenter";
import { Studio } from "../../components/Studio";
export default function NotificationCenterShowcase() {
  return (
    <Studio
      name="NotificationCenter"
      title="消息通知中心"
      emptyText="暂时没有新消息"
      items={[
        { id: "1", category: "互动", title: "你的评论收到了一条回复", read: false, url: "/comments" },
        { id: "2", category: "业务", title: "订单已发货", read: false },
        { id: "3", category: "系统", title: "资料审核通过", read: true },
      ]}
      defaults={{ unread: false, remove: true }}
      controls={[
        { key: "unread", label: "仅显示未读" },
        { key: "remove", label: "允许删除" },
      ]}
      render={(props) => <NotificationCenter {...props} />}
    />
  );
}
