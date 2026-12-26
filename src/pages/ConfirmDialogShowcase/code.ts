import source from "./Example.tsx?raw";
import type { SceneConfig } from "./Example";

const template = source.replaceAll('"../../uiComponents/', '"./uiComponents/').replaceAll('"../../shared/', '"./shared/');

export function generateCode(config: SceneConfig) {
  return [
    template.trim(), "",
    "const config: SceneConfig = " + JSON.stringify(config, null, 2) + ";",
    "",
    "// 这是本地演示。接入业务时替换 submit 和 check，按 operationId 核对同一笔操作。",
    'let completedId = "";',
    "function submit(request: ConfirmRequest, selection: Selection): ConfirmResult {",
    "  request.signal.throwIfAborted();",
    "  // 业务端接收 selection.selectedIds 和 request.reason，自行验证权限并计算金额。",
    '  if (!selection.scene) return { status: "failed", message: "未指定操作" };',
    "  completedId = request.operationId;",
    '  return { status: "success" };',
    "}",
    "function check({ operationId }: ConfirmRequest): ConfirmResult {",
    '  return completedId === operationId ? { status: "success" } : { status: "failed", message: "未执行，可重试" };',
    "}",
    "",
    "export default function Example() {",
    "  const [open, setOpen] = useState(false);",
    "  const [session, start] = useState(0);",
    '  const [message, setMessage] = useState("");',
    '  function close(text = "") { setOpen(false); setMessage(text); }',
    "  return <>",
    '    <button type="button" onClick={() => { start(n => n + 1); setOpen(true); }}>{config.words.trigger}</button>',
    '    <span role="status">{message}</span>',
    "    <SceneDialog key={session} open={open} config={config} onSubmit={submit} onCheck={check}",
    '      onCancel={() => close()} onDone={() => close("操作已完成")} onExtra={() => close(config.words.alt)} />',
    "  </>;",
    "}",
  ].join("\n");
}
