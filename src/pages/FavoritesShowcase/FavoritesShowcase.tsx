import { Favorites } from "../../uiComponents/Favorites";
import { Studio } from "../../components/Studio";
export default function FavoritesShowcase() {
  return (
    <Studio
      name="Favorites"
      title="收藏夹"
      emptyText="还没有收藏任何内容，遇到喜欢的内容就收藏起来吧！"
      items={[
        { id: "1", name: "产品设计指南", group: "文档" },
        { id: "2", name: "周末徒步路线", group: "生活" },
        { id: "3", name: "项目说明", group: "文档" },
      ]}
      defaults={{ batch: true, groupName: "默认收藏" }}
      controls={[
        { key: "batch", label: "启用批量操作" },
        { key: "groupName", label: "默认分组" },
      ]}
      render={(props) => <Favorites {...props} />}
    />
  );
}
