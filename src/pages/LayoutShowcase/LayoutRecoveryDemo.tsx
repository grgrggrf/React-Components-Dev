import { useCallback, useState } from "react";
import { Checkbox } from "antd";
import { LandingPage, type LandingPageConfig, type LandingZone } from "../../uiComponents/ResponsiveLayout";
import { delay } from "../../utils/delay/delay";

const background = { mode: "none", image: "", color: "", end: "", opacity: 100 } as const;
const zone: LandingZone = {
  flow: "stack",
  align: "start",
  columns: 1,
  padding: 16,
  gap: 12,
  background,
  items: [],
};
const config: LandingPageConfig = {
  header: zone,
  footer: zone,
  variant: "stack",
  background,
  brand: "#2563eb",
  siderWidth: 200,
  sources: ["活动公告", "报名人数"].map((name, index) => ({
    id: String(index),
    name,
    endpoint: "/demo/" + index,
    mode: "api",
    mock: "{}",
  })),
  content: {
    ...zone,
    items: [
      { id: "title", kind: "heading", width: "full", texts: ["湖畔摄影 · 周六活动"] },
      { id: "notice", kind: "text", width: "full", texts: [""], binding: { source: "0", path: "message" } },
      { id: "count", kind: "text", width: "full", texts: [""], binding: { source: "1", path: "message" } },
      { id: "picture", kind: "image", width: "half", texts: ["拍摄地点"], images: ["lake"] },
      { id: "works", kind: "cards", width: "full", texts: ["活动作品", "查看全部"], binding: { source: "0", path: "works" } },
    ],
  },
};

export function LayoutRecoveryDemo() {
  const [revision, refresh] = useState(0);
  const [empty, setEmpty] = useState(false);
  const loadData = useCallback(async (path: string, signal: AbortSignal) => {
    const notice = path === "/demo/0";
    await delay(notice ? 850 : 180, { signal });
    if (!notice) return { message: "已报名 18 人 · 剩余 6 个名额" };
    return {
      message: "集合时间 · 上午 9 点，湖畔游客中心",
      works: empty ? [] : [
        { image: "lake", title: "晨雾", note: "湖边栈道" },
        { image: "forest", title: "林间光影", note: "环湖步道" },
      ],
    };
  }, [empty]);
  return (
    <section className="rounded-xl border border-app-border bg-app-surface p-4">
      <p className="mb-3 text-sm">
        可在上方模拟「读取布局数据」失败，或勾选下方选项，让请求成功但作品列表为空。这里仅使用本地模拟数据。
      </p>
      <Checkbox checked={empty} onChange={event => setEmpty(event.target.checked)}>模拟暂无活动作品</Checkbox>
      <button
        type="button"
        className="rounded-md bg-app-primary px-3 py-2 text-white"
        onClick={() => refresh((n) => n + 1)}
      >
        重新加载示例
      </button>
      <LandingPage key={revision} config={config} loadData={loadData} />
    </section>
  );
}
