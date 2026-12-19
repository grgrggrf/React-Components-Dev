import { landingBlocks, landingRegions, type LandingBlock, type LandingPageConfig, type LandingRegion, type LandingZone } from "../../uiComponents/ResponsiveLayout";
import { makeBlock, newId, regions, type DocumentConfig, type Frame, type LayerState, type Source } from "./studioModel";
import { tablePreset, type PageType } from "./businessTemplates";

type Zone = {
  key: string; area: LandingRegion; path: string[]; name: string; label: string; zone: LandingZone;
  locked: boolean; hidden: boolean;
};
type Layer = {
  item: LandingBlock; parent: Zone; index: number; locked: boolean; hidden: boolean;
};

/** 路径只记录容器 id。同一次移动先移除再插入时，兄弟序号可能变化。 */
export function buildTree(config: DocumentConfig) {
  const layers = new Map<string, Layer>();
  const zones = new Map<string, Zone>();
  function visit(parent: Zone) {
    zones.set(parent.key, parent);
    let count = 0;
    parent.zone.items.forEach((item, index) => {
      const state = config.layers?.[item.id];
      const locked = parent.locked || !!state?.locked;
      const hidden = parent.hidden || !!state?.hidden;
      layers.set(item.id, { item, parent, index, locked, hidden });
      if (!item.container) return;
      const name = "容器 " + ++count;
      visit({
        key: item.id, area: parent.area, path: [...parent.path, item.id], zone: item.container,
        name, label: parent.label + " / " + name, locked, hidden,
      });
    });
  }
  for (const area of landingRegions[config.variant]) {
    visit({ key: area, area, name: regions[area], label: regions[area], path: [], zone: config[area], hidden: false, locked: false });
  }
  function accepts(source: Source, target: Zone) {
    if (target.locked || target.hidden) return false;
    if ("kind" in source) return true;
    const layer = layers.get(source.id);
    return !!layer && !layer.locked && !layer.hidden && !target.path.includes(source.id);
  }
  return { layers, zones, accepts };
}
type TreeIndex = ReturnType<typeof buildTree>;

export function changeZone(config: DocumentConfig, target: Zone, change: (zone: LandingZone) => LandingZone) {
  function descend(zone: LandingZone, depth: number): LandingZone {
    if (depth === target.path.length) return change(zone);
    const items = zone.items.map(item => item.id === target.path[depth] && item.container
      ? { ...item, container: descend(item.container, depth + 1) } : item);
    return { ...zone, items };
  }
  return { ...config, [target.area]: descend(config[target.area], 0) };
}

export function patchLayer(config: DocumentConfig, layer: Layer, patch: Partial<LandingBlock>) {
  return changeZone(config, layer.parent, zone => ({
    ...zone, items: zone.items.with(layer.index, { ...layer.item, ...patch }),
  }));
}

export function insert(frame: Frame, tree: TreeIndex, source: Source, target: Zone, at: number, type: PageType): Frame {
  if (!tree.accepts(source, target)) return frame;
  let config = frame.config;
  let item: LandingBlock;
  if ("from" in source) {
    const layer = tree.layers.get(source.id)!;
    item = layer.item;
    if (layer.parent === target) {
      if (at > layer.index) at--;
      if (at === layer.index) return frame;
    }
    config = changeZone(config, layer.parent, zone => ({ ...zone, items: zone.items.toSpliced(layer.index, 1) }));
  } else {
    item = makeBlock(source.kind, source.kind === "table" ? tablePreset(type === "dashboard") : undefined);
  }
  config = changeZone(config, target, zone => ({ ...zone, items: zone.items.toSpliced(at, 0, item) }));
  return { config, selection: { area: target.area, id: item.id } };
}

export function remapLinks(item: LandingBlock, resolve: (id: string) => string): LandingBlock {
  if (!item.targets && !item.events) return item;
  const updated = { ...item };
  if (item.targets) updated.targets = item.targets.map(resolve);
  if (item.events) updated.events = Object.fromEntries(Object.entries(item.events).map(([key, event]) =>
    [key, event.kind === "section" ? { ...event, value: resolve(event.value) } : event]));
  return updated;
}

export function duplicateLayer(config: DocumentConfig, layer: Layer): Frame {
  const layers = { ...config.layers };
  // 导航可以指向排在后面的组件。先生成整棵子树的编号，再重写树内链接。
  const ids = new Map<string, string>();
  for (const item of landingBlocks([layer.item])) ids.set(item.id, newId());
  function clone(item: LandingBlock): LandingBlock {
    const id = ids.get(item.id)!;
    if (layers[item.id]) layers[id] = { ...layers[item.id] };
    const copy = { ...remapLinks(item, target => ids.get(target) ?? target), id };
    if (item.discussion?.contentId === item.id) copy.discussion = { ...item.discussion, contentId: id };
    if (item.container) copy.container = { ...item.container, items: item.container.items.map(clone) };
    return copy;
  }
  const copy = clone(layer.item);
  return {
    config: changeZone({ ...config, layers }, layer.parent, zone => ({
      ...zone, items: zone.items.toSpliced(layer.index + 1, 0, copy),
    })),
    selection: { area: layer.parent.area, id: copy.id },
  };
}

export function removeLayer(config: DocumentConfig, layer: Layer): Frame {
  const layers = { ...config.layers };
  for (const item of landingBlocks([layer.item])) delete layers[item.id];
  return {
    config: changeZone({ ...config, layers }, layer.parent, zone => ({
      ...zone, items: zone.items.toSpliced(layer.index, 1),
    })),
    selection: { area: layer.parent.area, id: layer.parent.path.at(-1) },
  };
}

export function toggleState(config: DocumentConfig, layer: Layer, key: keyof LayerState) {
  if (layer.parent.locked || layer.parent.hidden || (key === "hidden" && layer.locked)) return config;
  const id = layer.item.id;
  const layers = { ...config.layers };
  layers[id] = { ...layers[id], [key]: !layers[id]?.[key] };
  if (!layers[id].locked && !layers[id].hidden) delete layers[id];
  return { ...config, layers };
}

/** 画布、交互预览与复制共用最终配置，隐藏整棵子树时不携带其中的文案和控件引用。 */
export function publish(document: DocumentConfig, tree = buildTree(document)): LandingPageConfig {
  const { layers, ...config } = document;
  const used = new Set<string>();
  function visible(zone: LandingZone): LandingZone {
    const items = zone.items.filter(item => !layers?.[item.id]?.hidden).map(item => {
      if (item.container) return { ...item, container: visible(item.container) };
      if (item.binding) used.add(item.binding.source);
      // 草稿保留隐藏目标的编号，恢复图层时链接会再次生效。
      return remapLinks(item, id => tree.layers.get(id)?.hidden === false ? id : "");
    });
    return { ...zone, items };
  }
  return {
    ...config, header: visible(config.header), content: visible(config.content), footer: visible(config.footer),
    sider: config.variant === "stack" ? undefined : visible(config.sider),
    sources: config.sources?.filter(source => used.has(source.id)),
  };
}
