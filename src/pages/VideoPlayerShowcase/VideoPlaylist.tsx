import { useEffect, useState, type ReactNode } from "react";
import { VideoPlayer, videoPlayerDemoPoster, type VideoPlayerProps, type VideoProblem, type VideoSource } from "../../uiComponents/VideoPlayer";

export type DemoEpisode = { id: string; title: string; clip: string; source: VideoSource; locked?: boolean; authorAllowsDownload?: boolean };
export type PlaybackSettings = Pick<VideoPlayerProps,
  "rates" | "defaultRate" | "defaultVolume" | "menuDirection" | "buttonBackground" | "buttonColor" |
  "accentColor" | "progressThumbSize" | "buttonScale" | "showTitleWhenPaused" | "playButtonSize" | "playButtonPosition" | "playButtonX" | "playButtonY" | "borderRadius" |
  "showDanmaku" | "defaultDanmakuOpacity" | "danmakuFontSize" | "defaultDanmakuArea" | "allowDanmakuLikes" | "allowDanmakuBlocking"
  | "showRepeatDanmaku" | "repeatDanmakuWindowSeconds" | "repeatDanmakuThreshold"
  | "captionTimeoutMs" | "captionTranslationMode" | "captionTranslationTargets" | "captionTranslationBadge" | "transcriptionMode" | "transcriptionEndpoint"
  | "fullscreenDirection" | "allowDirectionChange" | "rememberDirection" | "swipeEpisodes" | "showPortraitActions" | "allowDownload"
>;

const comments = [
  { id: "first", time: 0.5, text: "一起看这段短片", likeCount: 18 },
  { id: "second", time: 2.5, text: "这个镜头很漂亮", likeCount: 26 },
  { id: "third", time: 6, text: "再看一遍！", likeCount: 7 },
  ...[3, 3.5, 4, 4.5, 6.5].map((time, i) => ({
    id: "camera-" + i, time, text: "这个镜头很漂亮",
  })),
];

export function VideoPlaylist({ episodes, index, settings, progressThumbIcon, autoNext, autoPlay, emptySource, emptyComments,
  availability, feedback, contactAuthor, contactSupport, renderPlayer,
  onAutoNextChange, onSelect, onAreaChange }: {
  episodes: readonly DemoEpisode[];
  emptySource?: boolean;
  emptyComments?: boolean;
  availability?: VideoPlayerProps["availability"];
  feedback?: VideoPlayerProps["feedback"];
  contactAuthor?: boolean;
  contactSupport?: boolean;
  renderPlayer?: (options: VideoPlayerProps) => ReactNode;
  index: number;
  settings: PlaybackSettings;
  progressThumbIcon?: VideoPlayerProps["progressThumbIcon"];
  autoNext: boolean;
  autoPlay: boolean;
  onAutoNextChange: (enabled: boolean) => void;
  onSelect: (index: number, playing?: boolean) => void;
  onAreaChange?: VideoPlayerProps["onDanmakuAreaChange"];
}) {
  const episode = episodes[index];
  const [draft, setDraft] = useState<{ recipient: string; problem: VideoProblem }>();
  const [file, setFile] = useState<{ episodeId: string; name: string; url: string } | null>(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const local = file?.episodeId === episode.id ? file : null;
  const source: VideoSource = local ? { kind: "file", variants: [{ src: local.url, label: "原画" }] } : episode.source;
  const [caption, setCaption] = useState("");
  useEffect(() => {
    const vtt = [
      "WEBVTT", "", "00:00:00.000 --> 00:00:02.500", "中文字幕演示",
      "", "00:00:02.500 --> 00:00:07.000", episode.clip, "",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([vtt], { type: "text/vtt" }));
    setCaption(url);
    return () => URL.revokeObjectURL(url);
  }, [episode.clip]);

  const player: VideoPlayerProps = {
    ...settings, progressThumbIcon, feedback, availability,
    authorAllowsDownload: episode.authorAllowsDownload,
    source: emptySource ? { kind: "file", variants: [] } : source,
    videoId: local?.url ?? (emptyComments ? episode.id + "-empty" : episode.id),
    danmakuArea: onAreaChange ? settings.defaultDanmakuArea : undefined, onDanmakuAreaChange: onAreaChange,
    title: local?.name ?? `第 ${String(index + 1).padStart(2, "0")} 集　${episode.title}`,
    poster: local ? undefined : videoPlayerDemoPoster, comments: local || emptyComments ? undefined : comments,
    portraitSocial: local ? undefined : { favoriteCount: 126, likeCount: 358,
      comments: emptyComments ? [] : [{ author: "观众", text: "这个镜头很漂亮" }],
      shareUrl: source.kind === "file" ? source.variants[0]?.src : source.src },
    captions: !local && caption && settings.captionTranslationMode !== "speech" ? [{ src: caption, label: "中文字幕", lang: "zh" }] : [],
    autoPlay, autoNext, onAutoNextChange,
    nextUnavailableMessage: !local && episodes[index + 1]?.locked ? "下一集暂不可播放" : undefined,
    previousUnavailableMessage: !local && episodes[index - 1]?.locked ? "上一集暂不可播放" : undefined,
    onPrevious: !local && index > 0 && !episodes[index - 1].locked ? playing => onSelect(index - 1, playing) : undefined,
    onNext: !local && episodes[index + 1] && !episodes[index + 1].locked ? playing => onSelect(index + 1, playing) : undefined,
    // 示例仅打开本地草稿。业务项目可改为打开自己的站内信或客服工单。
    onContactAuthor: contactAuthor ? problem => setDraft({ recipient: "作者", problem }) : undefined,
    onContactSupport: contactSupport ? problem => setDraft({ recipient: "客服", problem }) : undefined,
  };
  return <>{renderPlayer ? renderPlayer(player) : <VideoPlayer {...player} />}
    {draft && <dialog aria-label={"联系" + draft.recipient} ref={node => { if (node && !node.open) node.showModal(); }}
      onClose={() => setDraft(undefined)} style={{ margin: "auto", width: "min(90vw, 420px)", padding: 20, borderRadius: 12 }}>
      <form method="dialog" style={{ display: "grid", gap: 12 }}>
        <strong>联系{draft.recipient} · 预览草稿</strong>
        <textarea aria-label="反馈内容" rows={4} style={{ border: "1px solid #94a3b8", padding: 8 }}
          defaultValue={"你好，《" + draft.problem.title + "》" +
            (draft.problem.reason === "damaged" ? "视频文件损坏" : draft.problem.reason === "missing" ? "片源缺失" : "无法播放") +
            "，请帮忙核查，谢谢。"} />
        <small>仅本地预览，关闭后丢弃，不会发送。</small>
        <button type="submit" style={{ padding: 8, background: "#1677ff", color: "white", borderRadius: 6 }}>关闭预览</button>
      </form>
    </dialog>}
    <div className="my-2 flex flex-wrap items-center gap-2">
      <label>选择本地视频 <input type="file" accept="video/*" onChange={event => {
        const selected = event.currentTarget.files?.[0];
        if (selected) setFile({ episodeId: episode.id, name: selected.name, url: URL.createObjectURL(selected) });
        event.currentTarget.value = "";
      }} /></label>
      {local && <button type="button" onClick={() => setFile(null)}>恢复本集片源</button>}
    </div></>;
}
