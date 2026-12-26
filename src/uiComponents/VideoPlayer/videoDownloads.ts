import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl.ts";
import type { VideoPlayerProps, VideoSource, VideoVariant } from "./types";

const videoExtension = /\.(mp4|webm|mov|m4v|mkv|ogv|avi|mpeg|mpg|3gp)$/i;
const extensions: Record<string, string> = {
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "video/ogg": "ogv", "video/x-matroska": "mkv", "application/mp4": "mp4",
};

function mime(type?: string) {
  return type?.split(";")[0].trim().toLowerCase() ?? "";
}

export function isVideoFileType(type?: string) {
  const value = mime(type);
  return !value || value === "application/octet-stream" || value === "application/mp4" ||
    (value.startsWith("video/") && value !== "video/mp2t" && !value.includes("mpegurl"));
}

// 播放清单、分片和自适应档位都不能直接当作整片文件。显式的空列表也要保留。
export function videoDownloads(source: VideoSource, baseUrl = globalThis.document?.baseURI): VideoVariant[] {
  const files = source.downloads ?? (source.kind === "file" ? source.variants : []);
  const result: VideoVariant[] = [];
  for (const file of files) {
    if (!file.src?.trim() || !isVideoFileType(file.type)) continue;
    const address = file.src.trim();
    const local = address.startsWith("blob:") && baseUrl && new URL(address).origin === new URL(baseUrl).origin;
    const src = local ? address : resolveHttpUrl(address, { baseUrl });
    if (!src || /\.(m3u8?|mpd|m4s|ts)$/i.test(new URL(src).pathname)) continue;
    result.push({ ...file, src, label: file.label?.trim() || "原画" });
  }
  return result;
}

type DownloadOptions = Pick<VideoPlayerProps, "source" | "allowDownload" | "authorAllowsDownload">;

export function videoDownloadState({ source, allowDownload, authorAllowsDownload }: DownloadOptions, baseUrl?: string) {
  if (authorAllowsDownload === false) return { files: [], reason: "作者未开放本集下载。" };
  if (allowDownload === false) return { files: [], reason: "当前播放器已关闭下载功能。" };
  const files = videoDownloads(source, baseUrl);
  return { files, reason: files.length ? undefined : "本集暂未提供可下载的完整视频文件。" };
}

function filenamePart(value: string) {
  return value.replace(/[\\/:*?"<>|\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, "_").trim();
}

export function videoFilename(title: string | undefined, file: VideoVariant, contentType?: string) {
  const name = filenamePart(title ?? "");
  const path = new URL(file.src).pathname;
  const suffix = path.match(videoExtension)?.[1] ?? extensions[mime(contentType)] ??
    extensions[mime(file.type)] ?? name.match(videoExtension)?.[1];
  const stem = name.replace(videoExtension, "").slice(0, 80) || "视频";
  const quality = filenamePart(file.label).slice(0, 24) || "原画";
  return stem + "-" + quality + (suffix ? "." + suffix.toLowerCase() : "");
}
