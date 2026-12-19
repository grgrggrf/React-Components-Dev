import { PrintPreview } from "../../uiComponents/PrintPreview";
import { Studio } from "../../components/Studio";
export default function PrintPreviewShowcase() {
  return (
    <Studio
      name="PrintPreview"
      title="打印预览"
      emptyText="暂无可打印的记录"
      items={[
        { id: "PO-001", name: "入库单", amount: 239 },
        { id: "PO-002", name: "调拨单", amount: 478 },
        { id: "PO-003", name: "发货单", amount: 717 },
        { id: "PO-004", name: "入库单", amount: 956 },
        { id: "PO-005", name: "调拨单", amount: 1195 },
        { id: "PO-006", name: "发货单", amount: 1434 },
        { id: "PO-007", name: "入库单", amount: 1673 },
        { id: "PO-008", name: "调拨单", amount: 1912 },
        { id: "PO-009", name: "发货单", amount: 2151 },
      ]}
      defaults={{ header: "青禾商贸 · 月度清单", footer: "复核人 ______________", landscape: false, size: 6 }}
      controls={[
        { key: "header", label: "页眉" },
        { key: "footer", label: "页脚" },
        { key: "landscape", label: "A4 横向" },
        { key: "size", label: "每页条数" },
      ]}
      render={(props) => <PrintPreview {...props} />}
    />
  );
}
