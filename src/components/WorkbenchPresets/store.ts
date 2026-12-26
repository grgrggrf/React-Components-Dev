import { create } from "zustand";
import { createRecordId } from "../../shared/records/createRecordId";
import { indexedPresets, PresetConflict } from "../../shared/presets/indexedDb";
import { presetSchema, presetVersion, type Preset, type Snapshot } from "../../shared/presets/model";

export interface Restoration {
  key: string;
  sourceId?: string;
  snapshot: Snapshot;
}
type Editor = { shot: Snapshot; original?: Preset; editOnly: boolean };
type Collection = {
  items: Preset[];
  ready: boolean;
  busy: boolean;
  problem: string;
  drawer: boolean;
  related?: string;
  editor?: Editor;
  applied: Record<string, Restoration>;
  sources: Record<string, string>;
};

export const usePresets = create<Collection>(() => ({
  items: [], ready: false, busy: false, problem: "", drawer: false, applied: {}, sources: {},
}));
const { getState, setState } = usePresets;
export const drafts = new Map<string, { snapshot: () => Snapshot; sourceId?: string; disabled?: boolean; visible: boolean }>();
export const beforeRestore = new Map<string, () => void>();

export async function loadPresets() {
  if (getState().busy) return;
  setState({ busy: true });
  try {
    const { items, skipped } = await indexedPresets.list();
    setState({ items, ready: true, problem: skipped ? "部分收藏格式异常，已跳过并保留原数据。" : "" });
  } catch {
    setState({ problem: "无法读取本机收藏，请检查浏览器存储权限后重试。" });
  } finally {
    setState({ busy: false });
  }
}

export function restorePreset(snapshot: Snapshot, sourceId?: string) {
  const active = { key: createRecordId(), snapshot, sourceId };
  setState(state => ({ drawer: false, related: undefined, editor: undefined, applied: { ...state.applied, [snapshot.path]: active },
    sources: { ...state.sources, [snapshot.group]: sourceId ?? "" } }));
}

// 仅在 IndexedDB 事务提交后更新界面。撤销同样需要核对上次写入的版本。
export async function writePreset(previous: Preset | undefined, next: Preset | undefined) {
  const { busy, ready } = getState();
  const id = next?.id ?? previous?.id;
  if (!id || busy || !ready) throw new Error("收藏库暂不可用，请稍后重试。");
  setState({ busy: true });
  try {
    const parsed = next && presetSchema.safeParse({ ...next, stamp: createRecordId(), updated: Date.now() });
    if (parsed && !parsed.success) throw new Error("方案包含无法保存的字段，请检查名称和组件参数。");
    const value = parsed?.data;
    try {
      await indexedPresets.write(id, previous?.stamp, value);
    } catch (error) {
      if (error instanceof PresetConflict) {
        const { items } = await indexedPresets.list();
        setState({ items });
        throw new Error("此方案已在其他标签页更改，请核对后重新操作。");
      }
      if (error instanceof DOMException && error.name === "QuotaExceededError") {
        throw new Error("本机存储空间不足，未保存。请释放空间后重试。");
      }
      throw new Error("无法写入本机收藏，请检查浏览器存储权限后重试。");
    }
    const others = getState().items.filter(item => item.id !== id);
    setState({ items: value ? [value, ...others] : others });
    return value;
  } finally {
    setState({ busy: false });
  }
}

export function newPreset(shot: Snapshot, name: string, folder: string, original?: Preset): Preset {
  return { ...shot, name, folder, version: presetVersion, id: original?.id ?? createRecordId(),
    stamp: original?.stamp ?? "", updated: Date.now() };
}
