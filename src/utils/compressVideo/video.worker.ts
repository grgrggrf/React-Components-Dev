import {
  BlobSource, BufferTarget, Conversion, Input, MATROSKA, MP4, Mp4OutputFormat,
  OGG, Output, QTFF, Quality, WEBM, WebMOutputFormat,
} from 'mediabunny';
import type { VideoWorkerReply, VideoWorkerRequest } from './compressVideo';

const audioBitrate = 128_000;

/** 预留 6% 封装和波动空间，再扣除音轨预算。 */
function estimateVideoBitrate(bytes: number, seconds: number, hasAudio: boolean) {
  return Math.min(5_000_000, Math.floor(bytes * 8 * 0.94 / seconds) - (hasAudio ? audioBitrate : 0));
}

async function convert({ file, maxBytes, maxDimension, reportProgress }: VideoWorkerRequest): Promise<VideoWorkerReply> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') {
    return { kind: 'keep', reason: 'unsupported' };
  }
  const input = new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM, MATROSKA, OGG] });
  try {
    if (!await input.canRead()) return { kind: 'keep', reason: 'unsupported' };
    const tracks = await input.getTracks();
    const videos = tracks.filter(track => track.isVideoTrack());
    const audioTracks = tracks.filter(track => track.isAudioTrack());
    // 业务附件通常只有一路视频和至多一路声音。复杂素材留给原件处理。
    if (videos.length !== 1 || audioTracks.length > 1 || tracks.length !== 1 + audioTracks.length) {
      return { kind: 'keep', reason: 'unsupported' };
    }
    const [end, start, width, height, audioCodec, sourceAudioBitrate] = await Promise.all([
      input.getDurationFromMetadata(tracks), input.getFirstTimestamp(tracks),
      videos[0].getDisplayWidth(), videos[0].getDisplayHeight(),
      audioTracks[0]?.getCodec(), audioTracks[0]?.getAverageBitrate(),
    ]);
    const seconds = (end ?? await input.computeDuration(tracks)) - start;
    if (!Number.isFinite(seconds) || seconds <= 0 || !(width >= 2 && height >= 2)) {
      return { kind: 'keep', reason: 'failed' };
    }
    const bitrate = estimateVideoBitrate(maxBytes, seconds, audioTracks.length > 0);
    if (bitrate < 200_000) return { kind: 'keep', reason: 'budget-too-low' };
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const size = {
      width: Math.max(2, 2 * Math.floor(width * scale / 2)),
      height: Math.max(2, 2 * Math.floor(height * scale / 2)),
    };
    const candidates = [
      { format: new Mp4OutputFormat({ fastStart: false }), video: 'avc', audio: 'aac' },
      { format: new WebMOutputFormat(), video: 'vp9', audio: 'opus' },
    ] as const;
    for (const candidate of candidates) {
      const target = new BufferTarget();
      const output = new Output({ target, format: candidate.format });
      const copyAudio = audioCodec === candidate.audio && sourceAudioBitrate != null
        && sourceAudioBitrate > 0 && sourceAudioBitrate <= audioBitrate;
      try {
        const conversion = await Conversion.init({
          input, output, tracks: 'all', showWarnings: false,
          video: { ...size, fit: 'contain', codec: candidate.video, quality: new Quality({ bitrate }), forceTranscode: true },
          audio: copyAudio ? { codec: candidate.audio } : { codec: candidate.audio, quality: new Quality({ bitrate: audioBitrate }) },
        });
        if (!conversion.isValid || conversion.discardedTracks.length) continue;
        let lastPercent = -1;
        if (reportProgress) {
          conversion.onProgress = fraction => {
            const percent = Math.floor(fraction * 100);
            if (percent === lastPercent) return;
            lastPercent = percent;
            self.postMessage({ kind: 'progress', fraction: percent / 100 } satisfies VideoWorkerReply);
          };
        }
        await conversion.execute();
        const buffer = target.buffer;
        if (!buffer?.byteLength) return { kind: 'keep', reason: 'failed' };
        if (buffer.byteLength >= file.size) return { kind: 'keep', reason: 'no-gain' };
        const name = file.name.replace(/\.[^./]+$/, '') + candidate.format.fileExtension;
        return { kind: 'compressed', file: new File([buffer], name, { type: candidate.format.mimeType, lastModified: file.lastModified }) };
      } finally {
        if (output.state !== 'finalized') await output.cancel();
      }
    }
    return { kind: 'keep', reason: 'unsupported' };
  } finally {
    input.dispose();
  }
}

self.onmessage = async ({ data }: MessageEvent<VideoWorkerRequest>) => {
  try {
    self.postMessage(await convert(data));
  } catch {
    self.postMessage({ kind: 'keep', reason: 'failed' } satisfies VideoWorkerReply);
  }
};
