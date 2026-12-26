import { BufferTarget, CanvasSource, Output, WebMOutputFormat } from "mediabunny";

// 在测试页编码短片，播放器可实际解码、跳转，且不依赖第三方视频站点。
async function encode() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("缺少 Canvas 2D");
  const target = new BufferTarget();
  const output = new Output({ target, format: new WebMOutputFormat() });
  const track = new CanvasSource(canvas, { codec: "vp8", bitrate: 180000 });
  output.addVideoTrack(track);
  await output.start();
  for (let i = 0; i < 80; i++) {
    context.fillStyle = "hsl(" + i * 4 + " 60% 50%)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    await track.add(i / 10, .1);
  }
  await output.finalize();
  if (!target.buffer) throw new Error("短片生成失败");
  const bytes = new Uint8Array(target.buffer);
  document.documentElement.dataset.clip = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""));
}

export default function Clip() {
  return <button onClick={encode}>生成测试片段</button>;
}
