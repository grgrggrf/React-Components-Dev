import { ImageViewer } from "../../uiComponents/ImageViewer";
import { Studio } from "../../components/Studio";
export default function ImageViewerShowcase() {
  return (
    <Studio
      name="ImageViewer"
      title="图片查看器"
      emptyText="暂无可查看的图片"
      items={[
        { name: "海岸", url: "/carousel/coast.webp" },
        { name: "远山", url: "/carousel/mountain.webp" },
      ]}
      defaults={{ height: 360, thumbnails: true }}
      controls={[
        { key: "height", label: "预览高度" },
        { key: "thumbnails", label: "底部缩略图" },
      ]}
      render={(props) => <ImageViewer {...props} />}
    />
  );
}
