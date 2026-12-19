import { useMemo, useState } from "react";
import { LeftOutlined, RightOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { landingImage, type LandingBlock, type LandingSlots, type LandingSeries } from "./landing";
import { isWebAddress } from "./bindings";
import s from "./ReadingMedia.module.css";

type Props = { block: LandingBlock; brand: string; slots?: LandingSlots; editing?: boolean };

export function ReadingMedia(props: Props) {
  const { block, brand, slots } = props;
  const Comments = slots?.comments;
  const { discussion, series } = block;
  if (block.kind === "comments") {
    return <div data-landing-widget="comments" data-landing-field="0">
      {Comments && discussion ? <Comments {...discussion} key={discussion.contentId} title={block.texts[0]} accent={brand} />
        : <div className={s.notice}>{block.texts[0]} · 暂无评论</div>}
    </div>;
  }
  if (!series?.entries.length) return <div className={s.notice} role="status">
    {block.kind === "video" ? "暂无可播放的视频" : series?.mode === "comic" ? "暂无漫画章节" : "暂无可阅读的章节"}
  </div>;
  return <Series {...props} series={series} key={series.start} />;
}

function Series({ block, series, slots, brand, editing }: Props & { series: LandingSeries }) {
  const { entries, start, directory, mode } = series;
  const [selection, select] = useState({ index: start - 1, play: false });
  const [activated, setActivated] = useState(false);
  const index = Math.max(0, Math.min(selection.index, entries.length - 1));
  const current = entries[index];
  const [size, setSize] = useState<number>();
  const [paper, setPaper] = useState<"default" | "warm" | "night">("default");
  const font = size ?? block.size ?? 17;
  const isVideo = block.kind === "video";
  const Player = slots?.video, Directory = slots?.directory;
  const items = useMemo(() => entries.map(({ title }, i) => ({
    id: String(i + 1), title: title.replace(/^第\s*[一二三四五六七八九十百千零〇\d]+\s*[章集话]\s*[·、]?\s*/u, "") || title,
  })), [entries]);
  const next = index < entries.length - 1 ? (play = false) => select({ index: index + 1, play }) : undefined;
  const src = current.content.trim();
  const source = useMemo(() => /\.m3u8($|[?#])/i.test(src)
    ? { kind: "hls" as const, src }
    : { kind: "file" as const, variants: [{ label: "原画", src }] }, [src]);
  const picture = landingImage(current.image);
  const title = block.texts[0] || "";
  const playable = isWebAddress(src);
  const key = block.id + "-" + index;
  return <section className={s.series}>
    <div className={s.title}>
      <strong data-landing-text={0}>{title}</strong>
      <small>{index + 1} / {entries.length}</small>
    </div>
    {isVideo ? <div className={s.film} data-landing-widget="video">
      {editing || !activated || !playable ? <button type="button" className={s.poster}
        disabled={!playable} aria-label="播放当前集" onClick={() => {
          setActivated(true);
          select({ index, play: true });
        }}><img src={picture} alt="" /><PlayCircleOutlined />
        {!playable && <span>请设置有效的视频地址</span>}</button> :
        Player ? <Player key={key} videoId={key} title={current.title} source={source} poster={picture}
          autoPlay={selection.play} accentColor={brand} onNext={next} /> :
          <video key={key} src={src} controls playsInline preload="metadata" poster={picture} autoPlay={selection.play} />}
      <div className={s.caption}>{current.title}</div>
    </div> : <article className={s.article} data-paper={paper}>
      <div className={s.tools}>
        <button type="button" disabled={font <= 12} aria-label="缩小字号" onClick={() => setSize(font - 1)}>A−</button>
        <button type="button" disabled={font >= 32} aria-label="放大字号" onClick={() => setSize(font + 1)}>A＋</button>
        <button type="button" onClick={() => setPaper(paper === "default" ? "warm" : paper === "warm" ? "night" : "default")}>
          {paper === "default" ? "暖纸" : paper === "warm" ? "夜读" : "默认配色"}</button>
      </div>
      <h2>{current.title}</h2>
      {mode !== "novel" && <img alt={current.title} src={picture} />}
      <p style={{ fontSize: font }}>{current.content}</p>
      <div className={s.turn}>
        <button type="button" disabled={!index} onClick={() => select({ index: index - 1, play: false })}><LeftOutlined />上一章</button>
        <button type="button" disabled={!next} onClick={() => next?.()}>下一章<RightOutlined /></button>
      </div>
    </article>}
    {directory && <div data-landing-widget="directory" data-landing-field="1">
      {Directory ? <Directory title={block.texts[1]} directoryKey={block.id} items={items}
        media={isVideo ? "video" : mode === "comic" ? "comic" : "novel"} selectedNumber={index + 1}
        selectedBackground={brand} onSelect={(_, n) => select({ index: n - 1, play: false })} /> :
        <div className={s.directory}><b>{block.texts[1]}</b>{items.map((item, i) =>
          <button type="button" aria-current={i === index} key={item.id}
            onClick={() => select({ index: i, play: false })}>{item.title}</button>)}</div>}
    </div>}
  </section>;
}
