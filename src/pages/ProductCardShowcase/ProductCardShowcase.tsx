import { ProductCard } from "../../uiComponents/ProductCard";
import { Studio } from "../../components/Studio";
export default function ProductCardShowcase() {
  return (
    <Studio
      name="ProductCard"
      title="商品卡片"
      emptyText="暂无上架商品"
      items={[
        {
          id: "1",
          name: "山野轻行 · 防水旅行背包",
          price: 269,
          stock: 10,
          sales: 120,
          tag: "新品",
          image: "/carousel/mountain.webp",
        },
        {
          id: "2",
          name: "海岛旅行摄影集",
          price: 89,
          stock: 0,
          sales: 328,
          tag: "特价",
          image: "/carousel/coast.webp",
        },
      ]}
      defaults={{ sales: true, stock: true, button: "选择商品" }}
      controls={[
        { key: "sales", label: "显示销量" },
        { key: "stock", label: "显示库存" },
        { key: "button", label: "选购文案" },
      ]}
      render={(props) => <ProductCard {...props} />}
    />
  );
}
