import { useState } from "react";
import { VideoPlayer, type VideoUnavailable, type VideoSource } from "../../src/uiComponents/VideoPlayer";

export default function Video() {
  const [state, setState] = useState<VideoUnavailable | "available">("available");
  const [report, setReport] = useState("");
  const hls = new URLSearchParams(location.search).has("hls");
  const source: VideoSource = hls ? { kind: "hls", src: "/unavailable.m3u8" }
    : { kind: "file", variants: [{ label: "本地", src: "/media.webm" }] };
  return <>
    <VideoPlayer source={source} availability={state} title="测试片源" defaultVolume={0}
      feedback={{ delayMs: 40, metadataTimeoutMs: 1100, timeoutMs: 1100, states: {
        loading: { title: "正在缓冲测试片源" }, missing: { title: "这集丢失了" },
      } }} onContactAuthor={() => setReport("已打开修复申请")} />
    {(["damaged", "missing", "removed", "available"] as const).map(item =>
      <button key={item} onClick={() => setState(item)}>{item}</button>)}
    <output>{report}</output>
  </>;
}
