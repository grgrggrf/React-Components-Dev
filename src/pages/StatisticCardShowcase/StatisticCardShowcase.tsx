import { StatisticCard } from "../../uiComponents/StatisticCard";
import { Studio } from "../../components/Studio";
export default function StatisticCardShowcase() {
  return (
    <Studio
      name="StatisticCard"
      title="数据统计卡片"
      emptyText="暂无统计数据"
      items={[
        {
          name: "本月销售额",
          value: 128560,
          previous: 96300,
          year: 88000,
          trend: [20, 38, 27, 30, 46, 40, 56],
        },
        {
          name: "新增订单",
          value: 846,
          previous: 902,
          year: 640,
          trend: [55, 42, 51, 28, 33, 24],
          count: true,
        },
      ]}
      defaults={{ money: true, trend: true }}
      controls={[
        { key: "money", label: "显示货币符号" },
        { key: "trend", label: "显示迷你趋势图" },
      ]}
      render={(props) => <StatisticCard {...props} />}
    />
  );
}
