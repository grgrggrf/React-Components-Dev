import { useWorkbenchText } from "../components/WorkbenchLanguage/text";
import { NetworkLab } from "../components/NetworkLab";
import { Activity, Suspense, useRef, useState, type SyntheticEvent } from "react";
import { useLocation, useMatches } from "react-router";
import type { ShowcaseEntry } from "../routes/showcaseCatalog";
import { workbenchHistory, workbenchVisit } from "../routes/workbenchHistory";
import { useRecordPageVisit } from "../uiComponents/BrowsingHistory/useRecordPageVisit";
import { knownVideoDuration } from "../uiComponents/BrowsingHistory/videoDuration";
import WorkbenchNavigation from "./WorkbenchNavigation";
import WorkbenchGuide from "./WorkbenchGuide";
import { PresetScope } from "../components/WorkbenchPresets/PresetScope";
import { WorkbenchPresets } from "../components/WorkbenchPresets/WorkbenchPresets";
import presetStyles from "../components/WorkbenchPresets/presets.module.css";

export default function TabsTest() {
  const t = useWorkbenchText();
  const navigation = useRef<HTMLDivElement>(null);
  const matches = useMatches();
  const active = matches[matches.length - 1].handle as ShowcaseEntry;
  const location = useLocation();
  const [media, setMedia] = useState<{ key: string; seconds?: number }>({ key: location.key });
  if (media.key !== location.key) setMedia({ key: location.key });
  const visit = workbenchVisit(active);
  if (visit?.type === "video" && media.key === location.key) visit.durationSeconds = media.seconds;
  useRecordPageVisit(visit, location.key, workbenchHistory);

  function captureDuration(event: SyntheticEvent) {
    const seconds = event.target instanceof HTMLVideoElement ? event.target.duration : undefined;
    if (!knownVideoDuration(seconds)) return;
    // 工作台每次路由访问只记一条，以该次打开时首次载入的视频为准。
    setMedia(previous => previous.key === location.key && previous.seconds === undefined ? { key: location.key, seconds } : previous);
  }
  // 只在首次访问时挂载页面，返回时保留之前编辑的参数。
  const [visited, setVisited] = useState([active]);
  if (!visited.includes(active)) setVisited([...visited, active]);

  return <div className="min-h-dvh min-w-0 bg-app-page p-2 text-app-text sm:p-4">
    <div className="flow-root" ref={navigation}>
      <WorkbenchNavigation active={active} />
      <nav aria-label={t("当前位置")} className="mx-1 my-3 flex flex-wrap items-center gap-2 text-xs text-app-secondary">
        <span>{t("组件工作台")}</span><span aria-hidden="true">／</span>
        <span>{t(active.category)}</span><span aria-hidden="true">／</span>
        <span aria-current="page" className="font-medium text-app-heading">{t(active.label)}</span>
      </nav>
    </div>
    <div className={presetStyles.workspace}>
      <div className="min-w-0">
        {visited.map(({ path, label, Page }) => <PresetScope key={path} path={path} label={label}>
          <Activity mode={path === active.path ? "visible" : "hidden"}>
            <NetworkLab path={path}><Suspense fallback={<p role="status">{t("正在加载")} {t(label)}…</p>}>
              {path === "/video-player" ? <div onLoadedMetadataCapture={active.path === path ? captureDuration : undefined}
                onDurationChangeCapture={active.path === path ? captureDuration : undefined}><Page /></div> : <Page />}
            </Suspense></NetworkLab>
          </Activity>
        </PresetScope>)}
      </div>
      <WorkbenchPresets path={active.path} />
    </div>
    <WorkbenchGuide path={active.path} navigation={navigation} />
  </div>;
}
