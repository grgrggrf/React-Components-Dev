import { SkuSelector } from "../../uiComponents/SkuSelector";
import { Studio } from "../../components/Studio";
export default function SkuSelectorShowcase() {
  return (
    <Studio
      name="SkuSelector"
      title="商品规格选择器"
      emptyText="暂无可售规格"
      items={[
        { id: "1", options: { 颜色: "黑色", 容量: "16 L" }, price: 239, stock: 5 },
        { id: "2", options: { 颜色: "黑色", 容量: "28 L" }, price: 299, stock: 0 },
        { id: "3", options: { 颜色: "米白", 容量: "28 L" }, price: 289, stock: 12 },
      ]}
      defaults={{ limit: 8, button: "确认规格" }}
      controls={[
        { key: "limit", label: "单次限购" },
        { key: "button", label: "确认文案" },
      ]}
      render={(props) => <SkuSelector {...props} />}
    />
  );
}
