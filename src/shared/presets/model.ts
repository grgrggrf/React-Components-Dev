import { z } from "zod";

export interface PresetItem {
  id: string;
  name: string;
  folder: string;
  group: string;
  label: string;
  summary: string;
}

export const defaultFolder = "默认收藏夹";
export const presetVersion = 1;

// 只接受普通配置数据。保留可选字段的 undefined，避免恢复时意外回退到默认值。
function plain(value: unknown, depth = 0): boolean {
  if (depth > 85) return false;
  if (value == null || typeof value === "boolean" || typeof value === "string") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(child => plain(child, depth + 1));
  return typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype &&
    Object.entries(value).every(([key, child]) =>
      key !== "__proto__" && key !== "prototype" && key !== "constructor" && plain(child, depth + 1));
}

const label = z.string().trim().min(1);
export const presetSchema = z.object({
  id: label.max(128), stamp: label.max(128), version: z.number().int().positive(),
  name: label.max(48), folder: label.max(24), updated: z.number().finite(),
  path: label.startsWith("/"), group: label, label, summary: z.string(),
  params: z.record(z.string(), z.unknown()).refine(value => plain(value)),
  code: z.string().refine(value => value.trim().length > 0),
});
export type Preset = z.infer<typeof presetSchema>;
export type Snapshot = Pick<Preset, "path" | "label" | "group" | "summary" | "params" | "code">;

export function matchingPreset(items: readonly Preset[], shot: Snapshot) {
  // 预览选项（如示例数据源）可能不写入 TSX。仅在代码相同时进一步核对参数。
  return items.find(p => p.version === presetVersion && p.group === shot.group && p.path === shot.path &&
    p.code === shot.code && JSON.stringify(p.params) === JSON.stringify(shot.params));
}

export function canWritePreset(current: unknown, expectedStamp?: string) {
  if (expectedStamp === undefined) return current === undefined;
  return typeof current === "object" && current !== null && "stamp" in current && current.stamp === expectedStamp;
}

export function duplicateName(items: PresetItem[], folder: string, name: string, except?: string) {
  return items.some(p => p.id !== except && p.folder === folder && p.name.toLowerCase() === name.trim().toLowerCase());
}

export function filterPresets<T extends PresetItem>(items: readonly T[], query: string, folder: string) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  const groups = new Map<string, T[]>();
  for (const item of items) {
    if (folder && item.folder !== folder) continue;
    const content = [item.name, item.label, item.summary, item.group, item.folder].join(" ").toLowerCase();
    if (terms.some(term => !content.includes(term))) continue;
    const group = groups.get(item.group) ?? [];
    group.push(item);
    groups.set(item.group, group);
  }
  return groups;
}
