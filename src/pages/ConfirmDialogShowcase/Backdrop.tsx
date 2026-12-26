import { useState } from "react";
import { Button, Slider } from "antd";
import { IconColorPicker } from "../../components/IconPicker/IconColorPicker";
import { CommonIcon } from "../../uiComponents/CommonIcon";
import { ArtworkView, type Artwork, type SceneConfig, type Selection } from "./Example";
import styles from "./showcase.module.css";

interface Favorite {
  subject: string;
  subjectInfo: string;
  folder: string;
  icon: Artwork;
}
const otherFavorites: Favorite[] = [
  { subject: "会员专属", subjectInfo: "爱心 · 42 px · #F6B713", folder: "社区互动", icon: { name: "heart-filled", color: "#F6B713", size: 42 } },
  { subject: "作品检索", subjectInfo: "搜索 · 24 px · #367DE6", folder: "默认收藏夹", icon: { name: "search", color: "#367DE6", size: 24 } },
  { subject: "章节目录", subjectInfo: "阅读 · 28 px · #0EAC90", folder: "内容展示", icon: { name: "book-open", color: "#0EAC90", size: 28 } },
];
const history = [["山间列车的清晨", "今天 · 10:32"], ["沿着海岸线骑行", "今天 · 09:15"],
  ["写给春天的信", "昨天 · 21:08"], ["旧城散步指南", "12 天前"]];

function rows(config: SceneConfig, result?: Selection) {
  const { id, words } = config;
  switch (id) {
    case "publish": return [["观看权限", "所有人可见"], ["发布时间", "立即发布"]];
    case "history": return result ? history.slice(result.selectedIds.includes("week") ? 3 : 4) : history;
    case "delete": return result ? [] : [["点赞动效", "爱心 · 24 px"], ["评分星形", "星标 · 18 px"], ["首页搜索", "搜索 · 32 px"]];
    case "sync": return [["林知夏", "已登录 · 个人账号"], [words.local, (result ? words.mergedValue : words.localValue) + " 份方案"],
      [words.cloud, (result ? words.mergedValue : words.cloudValue) + " 份方案"], ["同一图标的不同样式", "分别保留每份配置"]];
    case "conflict": return [[words.before, words.beforeValue], [words.after, words.afterValue]];
    default: return (config.choices ?? []).map(row => [words[row.id], row.cents ? "¥" + (row.cents / 100).toFixed(2) : words[row.id + "Meta"]]);
  }
}

export function Backdrop({ config, change, open, run, message, result, undo }: {
  config: SceneConfig; change: (config: SceneConfig) => void; open: boolean; run: () => void;
  message: string; result?: Selection; undo: () => void;
}) {
  const { words, art, id } = config;
  const [size, setSize] = useState<number>();
  const [others, setOthers] = useState(otherFavorites);
  const behind = rows(config, result);
  function adjust(px: number, color: string) {
    change({ ...config, art: { ...art, after: { ...art.after, size: px, color } },
      words: { ...words, afterValue: px + " px · " + color.toUpperCase() } });
  }
  function choose(item: Favorite) {
    const remaining = others.filter(entry => entry !== item);
    if (!result) remaining.push({ subject: words.subject, subjectInfo: words.subjectInfo, folder: words.folder, icon: art.subject });
    setOthers(remaining);
    const { icon, ...labels } = item;
    change({ ...config, words: { ...words, ...labels }, art: { ...art, subject: icon } });
    run();
  }
  return <section className={styles.backdrop} data-open={open} inert={open} aria-hidden={open}>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <b className="flex items-center gap-2"><ArtworkView art={art.symbol} />{words.area}</b>
      <Button onClick={run}>{message ? "再次演示" : words.trigger}</Button>
    </header>
    {message && <div className={styles.finished} role="status">
      <CommonIcon name="circle-check" size={40} color="#189a75" />
      <strong>{message}</strong>
      {id === "favorite" && result && <Button onClick={undo}>撤销取消收藏</Button>}
    </div>}
    {!message && art.subject && <div className={styles.row}><ArtworkView art={art.subject} size={32} />
      <div><b>{words.subject}</b><p>{words.subjectInfo}</p></div>
      {id === "favorite" && <Button onClick={run}>{words.trigger}</Button>}</div>}
    {id === "favorite" && others.map((item, i) => <div className={styles.row} key={i}>
      <ArtworkView art={item.icon} /><div><b>{item.subject}</b><p>{item.subjectInfo}</p></div>
      <Button onClick={() => choose(item)}>{words.trigger}</Button>
    </div>)}
    {result && id === "favorite" && !others.length && <p className="text-center">还没有收藏方案</p>}
    {message && id === "leave" && <div className={styles.row}>
      <ArtworkView art={result ? art.after : art.before} /><b>评论点赞</b>
      <span>{result ? words.afterValue : words.beforeValue}</span>
    </div>}
    {!message && id === "leave" && <div className="mx-auto grid max-w-80 gap-4 py-6">
      <b>评论点赞</b><ArtworkView art={{ ...art.after, size: size ?? art.after.size }} />
      <span>图标大小 · {size ?? art.after.size} px</span>
      <Slider aria-label="图标大小" min={24} max={52} value={size ?? art.after.size} onChange={setSize}
        onChangeComplete={n => { adjust(n, art.after.color ?? "#F6B713"); setSize(undefined); }} />
      <div className="flex justify-between"><label htmlFor="draft-color">图标颜色</label>
        <IconColorPicker id="draft-color" value={art.after.color ?? "#F6B713"}
          onCommit={color => adjust(art.after.size ?? 42, color)} /></div>
    </div>}
    {(!message || id === "history" || id === "sync") && behind.map(([title, info], i) =>
      <div key={i} className={styles.row}><span>{title}</span><small>{info}</small></div>)}
    {result && id === "history" && !behind.length && <p className="text-center">还没有浏览记录</p>}
    {result && id === "delete" && <p className="text-center">回收站是空的</p>}
  </section>;
}
