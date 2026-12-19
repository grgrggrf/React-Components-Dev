import { DetailView } from "../../uiComponents/DetailView";
import { Studio } from "../../components/Studio";
export default function DetailViewShowcase() {
  return (
    <Studio
      name="DetailView"
      title="业务详情"
      emptyText="暂无详情信息"
      items={[
        { group: "客户信息", label: "客户名称", value: "青禾科技" },
        { group: "客户信息", label: "联系电话", value: "13800001234", private: true },
        { group: "合同信息", label: "合同金额", value: 23000, money: true },
        { group: "合同信息", label: "附件", url: "/carousel/mountain.webp", value: "查看附件" },
      ]}
      defaults={{ mask: true, fallback: "—" }}
      controls={[
        { key: "mask", label: "隐藏敏感字段" },
        { key: "fallback", label: "缺失值占位" },
      ]}
      render={(props) => <DetailView {...props} />}
    />
  );
}
