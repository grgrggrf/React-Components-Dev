import { useState } from "react";
import { StepFlow } from "../../src/uiComponents/StepFlow";

export default function Steps() {
  const [blocked, block] = useState(true);
  return <>
    <button onClick={() => block(false)}>解除限制</button>
    <StepFlow mode="compact" defaultCurrent={-5} size={999} linear
      items={[{ title: "开始" }, { title: "待处理", disabled: blocked }, { title: "结束" }]} />
  </>;
}
