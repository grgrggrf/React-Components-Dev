import { FilePreview } from "../../uiComponents/FilePreview";
import { Studio } from "../../components/Studio";
export default function FilePreviewShowcase() {
  return (
    <Studio
      name="FilePreview"
      title="文件预览"
      emptyText="暂无预览文件"
      items={[
        { name: "交付清单.txt", text: "01 采购合同\\n02 发货凭证\\n03 签收记录" },
        { name: "海岸.webp", url: "/carousel/coast.webp" },
      ]}
      defaults={{ height: 340, pickable: true }}
      controls={[
        { key: "height", label: "预览高度" },
        { key: "pickable", label: "允许本地选取" },
      ]}
      render={(props) => <FilePreview {...props} />}
    />
  );
}
