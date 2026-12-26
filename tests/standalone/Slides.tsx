import { useState } from "react";
import { MediaCarousel } from "../../src/uiComponents/MediaCarousel";

export default function Slides() {
  const [show, toggle] = useState(true);
  return <>
    <button onClick={() => toggle(!show)}>切换数据</button>
    <MediaCarousel defaultIndex={99} layout="split" loop={false} emptyText="图片列表已清空"
      items={show ? [{ id: "image", title: "待补图片", image: "" }] : []} />
  </>;
}
