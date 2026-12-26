import assert from "node:assert/strict";
import test from "node:test";
import { isVideoFileType, videoDownloads, videoDownloadState, videoFilename } from "../src/uiComponents/VideoPlayer/videoDownloads.ts";

const base = "https://player.example/series/1";
const variants = [
  { label: "1080P", src: "/hd.mp4?sig=123" },
  { label: "720P", src: "sd.webm" },
];
const source = { kind: "file", variants, defaultIndex: 1 };

test("作者与播放器均允许时才返回下载档位，受限原因区分权限和资源", () => {
  const episode = { source, allowDownload: true, authorAllowsDownload: true };
  assert.equal(videoDownloadState(episode, base).files.length, 2);
  const closed = videoDownloadState({ ...episode, authorAllowsDownload: false }, base);
  assert.deepEqual(closed.files, []);
  assert.match(closed.reason, /作者/);
  const disabled = videoDownloadState({ ...episode, allowDownload: false }, base);
  assert.deepEqual(disabled.files, []);
  assert.match(disabled.reason, /播放器/);
  for (const input of [{ ...source, downloads: [] }, { kind: "hls", src: "/index.m3u8" }]) {
    const state = videoDownloadState({ source: input }, base);
    assert.deepEqual(state.files, []);
    assert.match(state.reason, /完整视频文件/);
  }
  assert.equal(videoDownloadState({ source }, base).files.length, 2);
});

test("下载档位保留各自的实际地址和签名，与默认播放档位无关", () => {
  const files = videoDownloads(source, base);
  assert.deepEqual(files, [
    { label: "1080P", src: "https://player.example/hd.mp4?sig=123" },
    { label: "720P", src: "https://player.example/series/sd.webm" },
  ]);
  assert.equal(videoFilename("风/浪: 第1集", files[0]), "风_浪_ 第1集-1080P.mp4");
  assert.equal(videoFilename(undefined, files[1]), "视频-720P.webm");
  assert.equal(variants[0].src, "/hd.mp4?sig=123");
});

test("指定下载档位覆盖播放列表，HLS 只下载显式配置的完整文件", () => {
  const hls = { kind: "hls", src: "/index.m3u8" };
  assert.deepEqual(videoDownloads(hls, base), []);
  assert.deepEqual(videoDownloads({ ...source, downloads: [] }, base), []);
  const downloads = [{ label: "720P", src: "/export?id=1" }];
  for (const input of [source, hls]) {
    const files = videoDownloads({ ...input, downloads }, base);
    assert.deepEqual(files, [{ label: "720P", src: "https://player.example/export?id=1" }]);
    assert.equal(videoFilename("电影", files[0], "video/mp4"), "电影-720P.mp4");
  }
});

test("排除空地址、非视频响应、播放清单、分片和其他站点的临时链接", () => {
  const invalid = [" ", "javascript:void(0)", "data:text/html,abc", "blob:https://other.example/id",
    "https://user:pw@example.com/file.mp4", "/master.M3U8?x=1", "/segment.ts", "/part.m4s", "/manifest.mpd"];
  const downloads = invalid.map(src => ({ src, label: "原画" }));
  downloads.push({ src: "/playlist", type: "application/vnd.apple.mpegurl", label: "自动" });
  assert.deepEqual(videoDownloads({ ...source, downloads }, base), []);
  assert.equal(isVideoFileType("text/html; charset=utf-8"), false);
  assert.equal(isVideoFileType("application/json"), false);
  assert.equal(isVideoFileType("application/octet-stream"), true);
  const local = { src: "blob:https://player.example/id", label: "原画" };
  assert.deepEqual(videoDownloads({ kind: "file", variants: [local] }, base), [local]);
  assert.equal(videoFilename("旅行.webm", local), "旅行-原画.webm");
});
