import { useEffect, useState } from "react";
import { VideoPlayer, videoPlayerDemoPoster, type VideoPlayerProps, type VideoSource } from "../../uiComponents/VideoPlayer";
import { EpisodeDirectory } from "../../uiComponents/EpisodeDirectory";

export type DemoEpisode = { id: string; title: string; clip: string; source: VideoSource; locked?: boolean };
export type PlaybackSettings = Pick<VideoPlayerProps,
  "rates" | "defaultRate" | "defaultVolume" | "menuDirection" | "buttonBackground" | "buttonColor" |
  "accentColor" | "buttonScale" | "playButtonPosition" | "playButtonX" | "playButtonY" | "borderRadius" |
  "showDanmaku" | "defaultDanmakuOpacity" | "danmakuFontSize"
>;

const comments = [
  { id: "first", time: 0.5, text: "一起看这段短片" },
  { id: "second", time: 2.5, text: "这个镜头很漂亮" },
  { id: "third", time: 6, text: "再看一遍！" },
];

export function VideoPlaylist({ episodes, index, settings, showEpisodes, autoNext, autoPlay,
  onAutoNextChange, onSelect }: {
  episodes: readonly DemoEpisode[];
  index: number;
  settings: PlaybackSettings;
  showEpisodes: boolean;
  autoNext: boolean;
  autoPlay: boolean;
  onAutoNextChange: (enabled: boolean) => void;
  onSelect: (index: number) => void;
}) {
  const episode = episodes[index];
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

  return <>
    <VideoPlayer {...settings} source={episode.source} videoId={episode.id}
      title={`第 ${String(index + 1).padStart(2, "0")} 集　${episode.title}`}
      poster={videoPlayerDemoPoster} comments={comments}
      captions={caption ? [{ src: caption, label: "中文字幕", lang: "zh" }] : []}
      autoPlay={autoPlay} autoNext={autoNext} onAutoNextChange={onAutoNextChange}
      onNext={episodes[index + 1] && !episodes[index + 1].locked ? () => onSelect(index + 1) : undefined} />
    {showEpisodes && <details open style={{ marginTop: 16 }}>
      <summary style={{ cursor: "pointer", marginBottom: 8 }}>选集 · {index + 1} / {episodes.length}　{episode.title}</summary>
      <EpisodeDirectory title="海岸来信" items={episodes} layout="short" columns={4}
        showSort={false} showJump={false} showLocate={false}
        selectedNumber={index + 1} selectedBackground={settings.accentColor}
        selectedColor="#10212b" onSelect={(_item, number) => onSelect(number - 1)} />
    </details>}
  </>;
}
