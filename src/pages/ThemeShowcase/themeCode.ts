import type { ThemeSettings } from "../../uiComponents/Theme";

/** 完整入口示例：复制 Theme 文件夹后，无须依赖本项目的 store 或请求封装。 */
export function createThemeCode(settings: ThemeSettings) {
  const server = settings.policy === "server" && !!settings.schedule.serverUrl.trim();
  return `import { useState } from "react";
import { Button, Input } from "antd";
${server ? 'import axios from "axios";\n' : ""}import { ThemeProvider, ThemeToggle, useAppTheme } from "./uiComponents/Theme";
import type { ThemeSettings } from "./uiComponents/Theme";

const initialSettings: ThemeSettings = ${JSON.stringify(settings, null, 2)};
${server ? `
const timeClient = axios.create({ timeout: 10000 });
async function getServerTime(url: string, signal: AbortSignal): Promise<string> {
  const { data } = await timeClient.get<{ utcTime: string }>(url, {
    signal, params: { _themeTime: Date.now() },
  });
  if (typeof data?.utcTime !== "string") throw new Error("时间接口缺少 utcTime");
  return data.utcTime;
}
` : ""}
function Content() {
  const { mode, settings, setMode, clockStatus } = useAppTheme();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <main style={{ minHeight: "100dvh", padding: 24, background: "var(--app-page)", color: "var(--app-text)" }}>
      <ThemeToggle {...settings.toggle} mode={mode} onChange={setMode} />
      <p>{clockStatus}</p>
      <section style={{ maxWidth: 480, padding: 24, borderRadius: "var(--app-radius)", background: "var(--app-surface)", boxShadow: "var(--app-shadow)" }}>
        <h1>个人设置</h1>
        <Input aria-label="显示名称" placeholder="显示名称" value={name} onChange={event => { setName(event.target.value); setSaved(false); }} />
        <Button type="primary" style={{ marginTop: 16 }} onClick={() => setSaved(true)}>保存</Button>
        <p role="status">{saved ? "当前名称：" + (name || "未填写") : "调整主题后，页面与按钮同步更新。"}</p>
      </section>
    </main>
  );
}

export default function App() {
  const [settings, setSettings] = useState<ThemeSettings>(initialSettings);
  return (
    <ThemeProvider settings={settings} onSettingsChange={setSettings}${server ? " getServerTime={getServerTime}" : ""} global>
      <Content />
    </ThemeProvider>
  );
}
`;
}
