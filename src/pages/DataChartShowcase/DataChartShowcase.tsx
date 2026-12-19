import { DataChart } from "../../uiComponents/DataChart";
import { Studio } from "../../components/Studio";
export default function DataChartShowcase() {
  return (
    <Studio
      name="DataChart"
      title="通用图表"
      emptyText="暂无图表数据"
      items={[
        { name: "一月", value: 45 },
        { name: "二月", value: 62 },
        { name: "三月", value: 55 },
        { name: "四月", value: 92 },
        { name: "五月", value: 81 },
        { name: "六月", value: 108 },
      ]}
      defaults={{ kind: "折线图", height: 330, legend: true, series: "新增客户" }}
      controls={[
        { key: "kind", label: "图表类型", choices: ["折线图", "柱状图", "饼图", "面积图", "雷达图"] },
        { key: "height", label: "图表高度" },
        { key: "legend", label: "显示图例" },
        { key: "series", label: "系列名称" },
      ]}
      render={(props) => <DataChart {...props} />}
    />
  );
}
