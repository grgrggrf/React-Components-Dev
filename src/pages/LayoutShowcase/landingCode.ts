import { landingBlocks, landingRegions, type LandingPageConfig, type LandingSlots } from "../../uiComponents/ResponsiveLayout";
import { MemberAvatar } from "../../uiComponents/MemberAvatar";
import { Rating } from "../../uiComponents/Rating";
import { SearchInput } from "../../uiComponents/SearchInput";
import { ProgressBar } from "../../uiComponents/ProgressBar/ProgressBar";
import { lazy } from "react";

export const TableWidget = lazy(() => import("../../uiComponents/BusinessTable").then(m => ({ default: m.BusinessTable })));
const available = {
  video: { name: "VideoPlayer", component: lazy(() => import("../../uiComponents/VideoPlayer").then(m => ({ default: m.VideoPlayer }))) },
  directory: { name: "EpisodeDirectory", component: lazy(() => import("../../uiComponents/EpisodeDirectory").then(m => ({ default: m.EpisodeDirectory }))) },
  comments: { name: "CommentSection", component: lazy(() => import("../../uiComponents/CommentSection").then(m => ({ default: m.CommentSection }))) },
  steps: { name: "StepFlow", component: lazy(() => import("../../uiComponents/StepFlow").then(m => ({ default: m.StepFlow }))) },
  auth: { name: "DemoAuthForm", component: lazy(() => import("../../uiComponents/AuthForm/DemoAuthForm").then(m => ({ default: m.DemoAuthForm }))) },
  history: { name: "DemoHistory", component: lazy(() => import("../../uiComponents/BrowsingHistory/DemoHistory").then(m => ({ default: m.DemoHistory }))) },
  peer: { name: "PeerChat", component: lazy(() => import("../../uiComponents/PeerChat").then(m => ({ default: m.PeerChat }))) },
  support: { name: "SupportChat", component: lazy(() => import("../../uiComponents/SupportChat").then(m => ({ default: m.SupportChat }))) },
  assistant: { name: "AIChat", component: lazy(() => import("../../uiComponents/AIChat").then(m => ({ default: m.AIChat }))) },
  table: { name: "BusinessTable", component: TableWidget },
  progress: { name: "ProgressBar", component: ProgressBar },
  avatar: { name: "MemberAvatar", component: MemberAvatar },
  search: { name: "SearchInput", component: SearchInput },
  rating: { name: "Rating", component: Rating },
};
export const slots: LandingSlots = {
  video: available.video.component, directory: available.directory.component, comments: available.comments.component,
  steps: available.steps.component, auth: available.auth.component, history: available.history.component,
  peer: available.peer.component, support: available.support.component, assistant: available.assistant.component,
  table: available.table.component, progress: available.progress.component,
  avatar: available.avatar.component, search: available.search.component, rating: available.rating.component,
};

/** 编辑器保留隐藏侧栏，发布时只带当前页面用到的区域和控件。 */
export function landingCode(published: LandingPageConfig) {
  const used = new Set<string>();
  for (const area of landingRegions[published.variant]) {
    for (const block of landingBlocks(published[area]?.items ?? [])) {
      used.add(block.kind);
      if (block.series?.directory) used.add("directory");
      if (block.kind === "profile") { used.add("history"); used.add("avatar"); }
      if (block.kind === "chat") used.add(block.chat ?? "support");
      if (block.kind === "form") used.add("steps");
    }
  }
  const paths: Record<string, string> = { progress: "ProgressBar/ProgressBar", auth: "AuthForm/DemoAuthForm", history: "BrowsingHistory/DemoHistory" };
  const api = published.sources?.some(s => s.mode === "api");
  const imports: string[] = [], links: string[] = [];
  for (const kind of Object.keys(available) as (keyof typeof available)[]) {
    if (!used.has(kind)) continue;
    const { name } = available[kind];
    const path = paths[kind] ?? name;
    imports.push('import { ' + name + ' } from "./uiComponents/' + path + '";');
    links.push(kind + ": " + name);
  }
  const json = JSON.stringify(published, null, 2).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");
  return [
    'import { LandingPage, type LandingPageConfig, type LandingPageProps } from "./uiComponents/ResponsiveLayout";',
    ...imports, "",
    ...(api ? ['import { axiosGet } from "./services/axios";', 'const loadData = (path: string, signal: AbortSignal) => axiosGet<unknown>(path, undefined, { signal });', ""] : []),
    "const config: LandingPageConfig = " + json + ";", "",
    'export default function Page(props: Omit<LandingPageProps, "config"> = {}) {',
    "  return <LandingPage config={config}" + (api ? " loadData={loadData}" : "") + " {...props}" +
      (links.length ? " slots={{ " + links.join(", ") + ", ...props.slots }}" : "") + " />;",
    "}",
  ].join("\n");
}
