import { FileUploader } from "../../uiComponents/FileUploader";
import { Studio } from "../../components/Studio";
export default function FileUploaderShowcase() {
  return (
    <Studio
      name="FileUploader"
      title="文件上传"
      emptyText="暂未选择文件，点击或拖动文件到这里上传"
      items={[{ name: "采购清单.xlsx", bytes: 25842 }]}
      defaults={{
        maxMB: 20,
        limit: 8,
        compress: true,
        accept: ".png,.jpg,.jpeg,.webp,.mp4,.pdf,.xlsx,.txt",
        auto: false,
      }}
      controls={[
        { key: "maxMB", label: "单文件上限（MB）" },
        { key: "limit", label: "文件数量上限" },
        { key: "compress", label: "自动压缩" },
        { key: "accept", label: "允许格式" },
        { key: "auto", label: "自动上传" },
      ]}
      render={(props) => <FileUploader {...props} />}
    />
  );
}
