import { useState } from "react";
import { Button, Input } from "antd";
import { DropdownSelect } from "../../uiComponents/DropdownSelect";
import type { VideoSource, VideoVariant } from "../../uiComponents/VideoPlayer";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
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
  return variantsText(source.variants);
}
function variantsText(variants: readonly VideoVariant[] = []) {
  return variants.map(({ label, src }) => label + " | " + src).join("\n");
}
function parseVariants(text: string) {
  return text.split(/\r?\n/).filter(line => line.trim()).map(line => {
    const separator = line.indexOf("|");
    return { label: separator < 0 ? "" : line.slice(0, separator).trim(), src: line.slice(separator + 1).trim() };
  });
}
function validAddress(value: string) {
  return !/\s/.test(value) && !!resolveHttpUrl(value, { baseUrl: document.baseURI });
}

export function SourceEditor({ episode, original, onApply }: {
  episode: DemoEpisode;
  original: DemoEpisode;
  onApply: (source: VideoSource, clip: string) => void;
}) {
  const [kind, setKind] = useState<SourceKind>(kindOf(episode.source));
  const [draft, setDraft] = useState(sourceText(episode.source));
  const [downloadDraft, setDownloadDraft] = useState(variantsText(episode.source.downloads));
  const [clip, setClip] = useState(episode.clip);
  const [error, setError] = useState("");

  function choose(next: SourceKind) {
    const preset = demoEpisodes.find((item) => kindOf(item.source) === next)!;
    setKind(next);
    setDraft(sourceText(preset.source));
    setDownloadDraft(variantsText(preset.source.downloads));
    setClip(preset.clip);
    setError("");
    onApply(preset.source, preset.clip);
  }
  function apply() {
    const value = draft.trim();
    const title = clip.trim() || "自定义片源";
    let source: VideoSource;
    if (kind === kindOf(episode.source) && value === sourceText(episode.source)) {
      // 只调整下载地址时，保留原有播放档位和 MIME 信息。
      source = { ...episode.source };
    } else if (kind === "multi") {
      const variants = parseVariants(value);
      if (variants.length < 2 || variants.some(({ label, src }) => !label || !validAddress(src))) {
        setError("请至少填写两档片源，每行填入清晰度、竖线和视频地址。");
        return;
      }
      source = { kind: "file", variants };
    } else {
      if (!validAddress(value)) { setError("请输入视频地址或本站的资源路径。"); return; }
      source = kind === "hls" ? { kind: "hls", src: value } : { kind: "file", variants: [{ src: value, label: "原画" }] };
    }
    const downloads = parseVariants(downloadDraft);
    if (downloads.some(({ label, src }) => !label || !validAddress(src) || /\.(m3u8?|mpd|m4s|ts)$/i.test(new URL(src, document.baseURI).pathname))) {
      setError("下载地址请按「清晰度 | 完整视频文件地址」填写，不能使用播放清单或分片。");
      return;
    }
    setError("");
    onApply({ ...source, downloads: downloads.length ? downloads : undefined }, title);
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
        <label className="grid gap-1">下载文件（可选，每行一档）
          <Input.TextArea value={downloadDraft} rows={3} placeholder={"1080P | /media/film-1080.mp4\n720P | /media/film-720.mp4"}
            onChange={event => setDownloadDraft(event.target.value)} />
        </label>
        <p className="text-sm text-app-secondary">
          {kind === "hls" ? "留空时下载按钮显示受限徽记。" : "留空时使用播放文件，填写后仅提供列出的档位。"}跨域文件需允许 CORS。
        </p>
        <div className="flex flex-wrap gap-2">
          <Button htmlType="submit" type="primary">应用片源</Button>
          <Button onClick={() => {
            setKind(kindOf(original.source)); setDraft(sourceText(original.source)); setClip(original.clip); setError("");
            setDownloadDraft(variantsText(original.source.downloads));
            onApply(original.source, original.clip);
          }}>恢复本集样片</Button>
        </div>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  </div>;
}
