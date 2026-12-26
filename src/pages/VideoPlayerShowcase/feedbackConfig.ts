import { getLibraryIcon, libraryArtwork, libraryIconImport, type IconChoice } from "../../components/IconPicker/libraryArtwork";
import type { VideoFeedbackAction, VideoFeedbackKind, VideoFeedbackOptions, VideoUnavailable } from "../../uiComponents/VideoPlayer";
import { videoFeedbackDefaults } from "../../uiComponents/VideoPlayer/feedback";

export const stateNames = {
  loading: "视频加载中", timeout: "加载超时", offline: "网络断开", network: "连接失败",
  server: "服务器出错", unknown: "原因未知", damaged: "视频损坏", missing: "片源缺失", removed: "视频下架", empty: "暂无片源",
} satisfies Record<VideoFeedbackKind, string>;
export const actionNames = {
  retry: "重新加载", back: "返回原进度", author: "联系作者", support: "联系客服", next: "观看下一集",
} satisfies Record<VideoFeedbackAction, string>;
export type Scene = VideoFeedbackKind | "real" | "successDemo" | "timeoutDemo";
export type EditKey = VideoFeedbackKind | VideoFeedbackAction;
export function unavailable(scene: Scene): scene is VideoUnavailable {
  return scene === "empty" || scene === "damaged" || scene === "missing" || scene === "removed";
}
export function isStatus(key: EditKey): key is VideoFeedbackKind {
  return Object.hasOwn(stateNames, key);
}
export type CustomItem = { title?: string; description?: string; icon?: IconChoice | null };
export type FeedbackDraft = typeof videoFeedbackDefaults & {
  contactAuthor: boolean;
  contactSupport: boolean;
  custom: Partial<Record<EditKey, CustomItem>>;
};
export const initialFeedback: FeedbackDraft = { ...videoFeedbackDefaults, contactAuthor: true, contactSupport: true, custom: {} };

// 预览节点与复制的 JSX 由同一份图标配置生成。React 元素本身不能写入 JSON。
export function buildFeedback({ contactAuthor, contactSupport, custom, ...settings }: FeedbackDraft) {
  const states: NonNullable<VideoFeedbackOptions["states"]> = {};
  const actions: NonNullable<VideoFeedbackOptions["actions"]> = {};
  const imports = new Set<string>();
  const rows = { states: [] as string[], actions: [] as string[] };
  for (const key of Object.keys(custom) as EditKey[]) {
    const entry = custom[key];
    if (!entry) continue;
    const { title, description, icon } = entry;
    const item = icon && getLibraryIcon(icon.id);
    const art = item && icon ? libraryArtwork(item, icon, isStatus(key) ? settings.iconSize : 16) : undefined;
    if (art) imports.add(libraryIconImport(art.component));
    const node = icon === null ? null : art?.node;
    if (isStatus(key)) states[key] = { title, description, icon: node };
    else actions[key] = { label: title, icon: node };
    const props = isStatus(key) ? { title, description } : { label: title };
    const fields = Object.entries(props).filter(([, value]) => value !== undefined)
      .map(([name, value]) => name + ": " + JSON.stringify(value));
    if (art || icon === null) fields.push("icon: " + (art?.jsx() ?? "null"));
    if (fields.length) rows[isStatus(key) ? "states" : "actions"].push("    " + key + ": { " + fields.join(", ") + " },");
  }
  const code = [
    "const feedback: NonNullable<VideoPlayerProps[\"feedback\"]> = {",
    ...Object.entries(settings).map(([name, value]) => "  " + name + ": " + value + ","),
    ...(rows.states.length ? ["  states: {", ...rows.states, "  },"] : []),
    ...(rows.actions.length ? ["  actions: {", ...rows.actions, "  },"] : []),
    "};",
  ].join("\n");
  return { options: { ...settings, states, actions }, code, imports, contactAuthor, contactSupport };
}
