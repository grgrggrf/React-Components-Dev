import { InteractionBar } from "../../uiComponents/InteractionBar";
import { Studio } from "../../components/Studio";
export default function InteractionBarShowcase() {
  return (
    <Studio
      name="InteractionBar"
      title="互动操作栏"
      emptyText="暂无互动，来留下第一份喜欢吧！"
      items={[{ likes: 32, dislikes: 1, stars: 6, liked: false, disliked: false, starred: false }]}
      defaults={{ share: true, link: "", counts: true }}
      controls={[
        { key: "share", label: "允许分享" },
        { key: "link", label: "分享链接" },
        { key: "counts", label: "显示数量" },
      ]}
      render={(props) => <InteractionBar {...props} />}
    />
  );
}
