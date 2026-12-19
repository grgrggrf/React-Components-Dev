import { ContentPublisher } from "../../uiComponents/ContentPublisher";
import { Studio } from "../../components/Studio";
export default function ContentPublisherShowcase() {
  return (
    <Studio
      name="ContentPublisher"
      title="内容发布器"
      emptyText="暂无发布内容，写下你的第一篇动态吧！"
      items={[{ id: "1", text: "春日徒步，在山顶遇见云海。", topic: "旅行" }]}
      defaults={{ limit: 500, media: true, button: "发布动态" }}
      controls={[
        { key: "limit", label: "字数上限" },
        { key: "media", label: "允许附件" },
        { key: "button", label: "发布文案" },
      ]}
      render={(props) => <ContentPublisher {...props} />}
    />
  );
}
