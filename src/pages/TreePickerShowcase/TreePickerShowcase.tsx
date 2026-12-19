import { TreePicker } from "../../uiComponents/TreePicker";
import { Studio } from "../../components/Studio";
export default function TreePickerShowcase() {
  return (
    <Studio
      name="TreePicker"
      title="树形选择器"
      emptyText="暂无可选节点"
      items={[
        {
          id: "a",
          label: "华东分部",
          children: [
            { id: "aa", label: "研发部" },
            { id: "ab", label: "销售部" },
          ],
        },
        { id: "b", label: "华南分部", children: [{ id: "ba", label: "产品部" }] },
      ]}
      defaults={{ multiple: true, cascade: true, expand: true, placeholder: "搜索部门" }}
      controls={[
        { key: "multiple", label: "允许多选" },
        { key: "cascade", label: "父子联动" },
        { key: "expand", label: "默认展开" },
        { key: "placeholder", label: "搜索提示" },
      ]}
      render={(props) => <TreePicker {...props} />}
    />
  );
}
