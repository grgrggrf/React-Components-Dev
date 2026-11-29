import type { VideoSource } from "../../uiComponents/VideoPlayer";
import type { DemoEpisode } from "./VideoPlaylist";

const googleSamples = "https://storage.googleapis.com/gtv-videos-bucket/sample/";
const single = (src: string): VideoSource => ({ kind: "file", variants: [{ label: "原画", src, type: "video/mp4" }] });
const hls = (src: string): VideoSource => ({ kind: "hls", src });
const blueMoon = "https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-";
const surfTrailer: VideoSource = {
  kind: "file",
  defaultIndex: 1,
  variants: [1080, 720, 576].map((height) => ({
    label: `${height}P`, src: `${blueMoon}${height}p.mp4`, type: "video/mp4",
  })),
};

// 海岸来信使用设计稿中的分集标题；片源列给出当前分集实际播放的公开样片。
export const demoEpisodes: DemoEpisode[] = [
  { id: "sea-wind", title: "海风来信", clip: "Flowers · MDN", source: single("https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4") },
  { id: "tide", title: "潮汐手记", clip: "Big Buck Bunny · Blender", source: hls("https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8") },
  { id: "harbor", title: "雾过渔港", clip: "For Bigger Joyrides · Google", source: single(googleSamples + "ForBiggerJoyrides.mp4") },
  { id: "lighthouse", title: "灯塔守夜人", clip: "View From A Blue Moon · 冲浪预告", source: surfTrailer },
  { id: "return", title: "海鸟归巢", clip: "For Bigger Fun · Google", source: single(googleSamples + "ForBiggerFun.mp4") },
  { id: "storm", title: "风暴之后", clip: "Sintel · Blender", source: single(googleSamples + "Sintel.mp4") },
  { id: "boat", title: "远岸的船", clip: "For Bigger Escapes · Google", source: single(googleSamples + "ForBiggerEscapes.mp4") },
  { id: "waves", title: "潮声再起", clip: "Tears of Steel · Blender", source: single(googleSamples + "TearsOfSteel.mp4"), locked: true },
];
