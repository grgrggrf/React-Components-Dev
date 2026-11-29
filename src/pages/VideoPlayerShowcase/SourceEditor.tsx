import { useState } from "react";
import { Button, Input } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { VideoSource } from "../../uiComponents/VideoPlayer";
import type { DemoEpisode } from "./VideoPlaylist";
import { demoEpisodes } from "./demoEpisodes";

type SourceKind = "single" | "multi" | "hls";
function kindOf(source: VideoSource): SourceKind {
  if (source.kind === "hls") return "hls";
  return source.variants.length > 1 ? "multi" : "single";
}
function sourceText(source: VideoSource) {
  if (source.kind === "hls") return source.src;
  if (source.variants.length === 1) return source.variants[0].src;
  return source.variants.map(({ label, src }) => label + " | " + src).join("\n");
}
function validAddress(value: string) {
  try {
    return value.length > 0 && !/\s/.test(value) && ["http:", "https:"].includes(new URL(value, location.href).protocol);
  } catch { return false; }
}

export function SourceEditor({ episode, original, onApply }: {
  episode: DemoEpisode;
  original: DemoEpisode;
  onApply: (source: VideoSource, clip: string) => void;
}) {
  const [kind, setKind] = useState<SourceKind>(kindOf(episode.source));
  const [draft, setDraft] = useState(sourceText(episode.source));
  const [clip, setClip] = useState(episode.clip);
  const [error, setError] = useState("");

  function choose(next: SourceKind) {
    const preset = demoEpisodes.find((item) => kindOf(item.source) === next)!;
    setKind(next);
    setDraft(sourceText(preset.source));
    setClip(preset.clip);
    setError("");
    onApply(preset.source, preset.clip);
  }
  function apply() {
    const value = draft.trim();
    const title = clip.trim() || "自定义片源";
    let source: VideoSource;
    if (kind === "multi") {
      const variants = value.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
        const separator = line.indexOf("|");
        return { label: separator < 0 ? "" : line.slice(0, separator).trim(), src: line.slice(separator + 1).trim() };
      });
      if (variants.length < 2 || variants.some(({ label, src }) => !label || !validAddress(src))) {
        setError("请至少填写两档片源，每行填入清晰度、竖线和视频地址。");
        return;
      }
      source = { kind: "file", variants };
    } else {
      if (!validAddress(value)) { setError("请输入视频地址或本站的资源路径。"); return; }
      source = kind === "hls" ? { kind: "hls", src: value } : { kind: "file", variants: [{ src: value, label: "原画" }] };
    }
    setError("");
    onApply(source, title);
  }
  return <div className="grid gap-3">
    <label className="grid gap-1">演示片源
      <DropdownSelect<SourceKind> aria-label="演示片源" value={kind} animation="none"
        options={[{ value: "single", label: "单个视频文件（MP4 / WebM）" }, { value: "multi", label: "多档清晰度文件" }, { value: "hls", label: "自适应 HLS" }]}
        onChange={(next) => { if (next && next !== kind) choose(next); }} />
    </label>
    <p className="text-sm text-app-secondary">本集样片 · {episode.clip}</p>
    <details>
      <summary className="cursor-pointer font-medium">自定义本集片源</summary>
      <form className="mt-3 grid gap-2" onSubmit={(event) => { event.preventDefault(); apply(); }}>
        <label className="grid gap-1">样片名称<Input value={clip} onChange={(event) => setClip(event.target.value)} /></label>
        <label className="grid gap-1">{kind === "multi" ? "每行一档，格式为「清晰度 | 视频地址」" : kind === "hls" ? "HLS 播放列表地址" : "视频文件地址"}
          <Input.TextArea value={draft} rows={kind === "multi" ? 5 : 2} onChange={(event) => setDraft(event.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button htmlType="submit" type="primary">应用片源</Button>
          <Button onClick={() => {
            setKind(kindOf(original.source)); setDraft(sourceText(original.source)); setClip(original.clip); setError("");
            onApply(original.source, original.clip);
          }}>恢复本集样片</Button>
        </div>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  </div>;
}
