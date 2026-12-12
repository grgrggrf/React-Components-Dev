import { EpisodeDirectory, type EpisodeItem } from "../../uiComponents/EpisodeDirectory";

export function VideoEpisodePanel({ episodes, index, accentColor, onSelect }: {
  episodes: readonly EpisodeItem[];
  index: number;
  accentColor?: string;
  onSelect: (index: number) => void;
}) {
  return <details open style={{ marginTop: 16 }}>
    <summary style={{ cursor: "pointer", marginBottom: 8 }}>选集 · {index + 1} / {episodes.length}　{episodes[index]?.title}</summary>
    <EpisodeDirectory title="海岸来信" items={episodes} layout="short" columns={4}
      showSort={false} showJump={false} showLocate={false} selectedNumber={index + 1}
      selectedBackground={accentColor} selectedColor="#10212b" onSelect={(_item, number) => onSelect(number - 1)} />
  </details>;
}
