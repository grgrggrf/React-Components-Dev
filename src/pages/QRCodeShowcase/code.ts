import type { Settings } from "./config";

const json = (v: unknown) => JSON.stringify(v, null, 2).replaceAll("<", "\\u003c");

export function generateCode({ content, appearance }: Settings) {
  const lines = ["const appearance = " + json(appearance) + " as const;", ""];
  let imports: string;
  let react = "";
  if (content.kind === "custom") {
    imports = "QRCode, type QRStatus";
    react = 'import { useState } from "react";';
    lines.push("export default function Example() {",
      "  const [status, setStatus] = useState<QRStatus>(" + json(content.status) + ");",
      "  return <QRCode {...appearance} value={" + json(content.value) + "} caption tools",
      '    status={status} onRefresh={() => setStatus("ready")} />;', "}");
  } else if (content.kind === "app") {
    imports = "QRDownload";
    const { view, limit, ttl, ...config } = content;
    lines.push("const config = " + json(config) + " as const;", "",
      "// 智能一码和引导页需部署对应入口。入口服务校验有效期和次数，直链双码不设限。",
      "export const entryPolicy = " + json({ ttlSeconds: ttl, maxOpens: limit }) + ";",
      'export default function Example({ state = "normal" }: { state?: import("./uiComponents/QRCode").QRDownloadState }) {',
      '  return <QRDownload config={config} appearance={appearance} view="' + view + '" state={state} />;', "}");
  } else if (content.kind === "video" || content.kind === "profile") {
    imports = "QRShare";
    lines.push("const config = " + json(content) + " as const;", "", "export default function Example() {",
      "  return <QRShare config={config} appearance={appearance} />;", "}");
  } else {
    imports = "QRSession, createQRDemo, type QRSource";
    react = 'import { useState } from "react";';
    lines.push("const config = " + json(content) + " as const;", "",
      "// 传入稳定的业务接口后隐藏模拟手机和验票操作。金额、权限和最终结果均由服务端校验。",
      "export default function Example({ source }: { source?: QRSource }) {",
      "  const [demo] = useState(() => createQRDemo(config));",
      "  return <QRSession config={config} appearance={appearance} source={source ?? demo}",
      "    simulate={!source} pollMs={source ? 3000 : undefined} />;", "}");
  }
  return [react, 'import { ' + imports + ' } from "./uiComponents/QRCode";', "", ...lines].join("\n").trim();
}
