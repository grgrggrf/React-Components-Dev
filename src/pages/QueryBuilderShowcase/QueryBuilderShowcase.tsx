import { QueryBuilder } from "../../uiComponents/QueryBuilder";
import { Studio } from "../../components/Studio";
export default function QueryBuilderShowcase() {
  return (
    <Studio
      name="QueryBuilder"
      title="高级筛选器"
      emptyText="没有可筛选的记录"
      items={[
        { id: "1", name: "蓝牙耳机", category: "数码", amount: 499 },
        { id: "2", name: "旅行背包", category: "户外", amount: 269 },
        { id: "3", name: "户外音箱", category: "数码", amount: 699 },
      ]}
      defaults={{ logic: "并且", noResults: "没有符合条件的记录" }}
      controls={[
        { key: "logic", label: "组间关系", choices: ["并且", "或者"] },
        { key: "noResults", label: "无匹配提示" },
      ]}
      render={(props) => <QueryBuilder {...props} />}
    />
  );
}
