import { useState } from "react";
import { Tree, type TreeDataNode } from "antd";
import { EyeInvisibleOutlined, EyeOutlined, LockOutlined, UnlockOutlined } from "@ant-design/icons";
import type { LandingZone } from "../../uiComponents/ResponsiveLayout";
import { labels, regions } from "./studioModel";
import type { Studio } from "./useStudio";
import s from "./studio.module.css";

export function LayerTree({ studio }: { studio: Studio }) {
  const { tree, config, visible, choose, toggleLayer } = studio;
  const [folded, setFolded] = useState<string[]>([]);
  function nodes(zone: LandingZone): TreeDataNode[] {
    return zone.items.map(({ id, kind, texts, container }) => {
      const { hidden, locked, parent } = tree.layers.get(id)!;
      const name = tree.zones.get(id)?.name ?? labels[kind];
      const label = name + (texts[0] ? " · " + texts[0] : "");
      const visibility = (hidden ? "显示" : "隐藏") + name;
      const lock = (locked ? "解锁" : "锁定") + name;
      return {
        key: id, isLeaf: !container, children: container && nodes(container),
        title: <div className={s.layerRow} data-destination={container && id}>
          <span title={label} className={hidden ? "opacity-50" : undefined}>{label}</span>
          <button type="button" aria-label={visibility} title={visibility} disabled={parent.hidden || locked}
            onClick={e => { e.stopPropagation(); toggleLayer(id, "hidden"); }}>
            {hidden ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          </button>
          <button type="button" aria-label={lock} title={lock} disabled={parent.hidden || parent.locked}
            onClick={e => { e.stopPropagation(); toggleLayer(id, "locked"); }}>
            {locked ? <LockOutlined /> : <UnlockOutlined />}
          </button>
        </div>,
      };
    });
  }
  const data = visible.map(area => ({
    key: area, title: <strong data-destination={area}>{regions[area]}</strong>, children: nodes(config[area]),
  }));
  const keys = [...tree.zones.keys()];
  return <div className={s.tree}>
    <Tree blockNode treeData={data} selectedKeys={[studio.id ?? studio.area]}
      expandedKeys={keys.filter(key => !folded.includes(key))}
      onExpand={expanded => setFolded(keys.filter(key => !expanded.includes(key)))}
      onSelect={(_, { node }) => {
        const key = String(node.key);
        const layer = tree.layers.get(key);
        const area = layer?.parent.area ?? tree.zones.get(key)?.area;
        if (area) choose({ area, id: layer?.item.id });
      }}
      draggable={{ icon: false, nodeDraggable: node => {
        const layer = tree.layers.get(String(node.key));
        return !!layer && !layer.locked && !layer.hidden;
      } }}
      allowDrop={({ dragNode, dropNode, dropPosition }) => {
        const source = tree.layers.get(String(dragNode.key));
        const key = String(dropNode.key);
        const target = dropPosition === 0 ? tree.zones.get(key) : tree.layers.get(key)?.parent;
        return !!source && !!target && tree.accepts({ from: source.parent.area, id: source.item.id }, target);
      }}
      onDrop={({ dragNode, node, dropPosition, dropToGap }) => {
        const source = tree.layers.get(String(dragNode.key));
        if (!source) return;
        const move = { from: source.parent.area, id: source.item.id };
        const key = String(node.key);
        if (!dropToGap) return studio.place(move, key);
        const target = tree.layers.get(key);
        if (target) studio.place(move, target.parent.key, target.index + Number(dropPosition > target.index));
      }} />
  </div>;
}
