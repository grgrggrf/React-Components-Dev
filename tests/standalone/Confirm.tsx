import { useRef, useState } from "react";
import { ConfirmDialog } from "../../src/uiComponents/ConfirmDialog";

export default function Confirm() {
  const [result, setResult] = useState("");
  const writes = useRef(0);
  const id = useRef("");
  const fault = new URLSearchParams(location.search).get("fault");
  return result ? <output>{result}</output> :
    <ConfirmDialog open title="确认变更" layout="sheet" timeoutMs={450}
      gate={{ type: "phrase", phrase: "确认变更" }} confirmText="提交变更"
      onCancel={() => setResult("已取消")}
      onConfirm={async request => {
        id.current = request.operationId;
        if (++writes.current === 1) {
          if (fault === "server") return { status: "failed", message: "暂时无法保存" };
          await new Promise(resolve => setTimeout(resolve, 1200));
        }
        return { status: "success" };
      }}
      onCheck={request => request.operationId === id.current ? { status: "success" } : { status: "unknown" }}
      onSuccess={() => setResult("写入次数 " + writes.current)} />;
}
