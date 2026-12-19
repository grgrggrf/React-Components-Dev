import { OrderCard } from "../../uiComponents/OrderCard";
import { Studio } from "../../components/Studio";
export default function OrderCardShowcase() {
  return (
    <Studio
      name="OrderCard"
      title="订单卡片"
      emptyText="暂时没有相关订单"
      items={[
        {
          id: "SO-1035",
          status: "待收货",
          goods: [{ name: "旅行背包", quantity: 1, price: 269 }],
          tracking: "快递已到达本市分拨中心",
        },
        { id: "SO-1034", status: "待付款", goods: [{ name: "旅行摄影集", quantity: 2, price: 89 }] },
      ]}
      defaults={{ tracking: true, actions: true }}
      controls={[
        { key: "tracking", label: "显示物流" },
        { key: "actions", label: "显示订单操作" },
      ]}
      render={(props) => <OrderCard {...props} />}
    />
  );
}
