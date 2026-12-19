import { RankingList } from "../../uiComponents/RankingList";
import { Studio } from "../../components/Studio";
export default function RankingListShowcase() {
  return (
    <Studio
      name="RankingList"
      title="排名榜"
      emptyText="暂无排名数据"
      items={[
        { name: "华东区", value: 580, previous: 2 },
        { name: "华北区", value: 430, previous: 1 },
        { name: "华南区", value: 430, previous: 4 },
        { name: "西南区", value: 270, previous: 3 },
      ]}
      defaults={{ size: 3, unit: "单", showChange: true }}
      controls={[
        { key: "size", label: "每页数量" },
        { key: "unit", label: "单位" },
        { key: "showChange", label: "显示名次变化" },
      ]}
      render={(props) => <RankingList {...props} />}
    />
  );
}
