import { Activity, Suspense, useState } from "react";
import { useMatches } from "react-router";
import type { ShowcaseEntry } from "../routes/showcaseCatalog";
import WorkbenchNavigation from "./WorkbenchNavigation";

export default function TabsTest() {
  const matches = useMatches();
  const active = matches[matches.length - 1].handle as ShowcaseEntry;
  // 只在首次访问时挂载页面，返回时保留之前编辑的参数。
  const [visited, setVisited] = useState([active]);
  if (!visited.includes(active)) setVisited([...visited, active]);

  return <div className="min-h-dvh min-w-0 bg-app-page p-2 text-app-text sm:p-4">
    <WorkbenchNavigation active={active} />
    <nav aria-label="当前位置" className="mx-1 my-3 flex flex-wrap items-center gap-2 text-xs text-app-secondary">
      <span>组件工作台</span><span aria-hidden="true">／</span>
      <span>{active.category}</span><span aria-hidden="true">／</span>
      <span aria-current="page" className="font-medium text-app-heading">{active.label}</span>
    </nav>
    {visited.map(({ path, label, Page }) => <Activity key={path} mode={path === active.path ? "visible" : "hidden"}>
      <Suspense fallback={<p role="status">正在加载{label}…</p>}><Page /></Suspense>
    </Activity>)}
  </div>;
}
