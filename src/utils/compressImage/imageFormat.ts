// 读取文件头以识别格式，防止改后缀或缺少 MIME 的动图被当成静态图。
export async function inspectImage(file: File, signal?: AbortSignal) {
  const header = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  signal?.throwIfAborted();
  const tag = (offset: number, length: number) => String.fromCharCode(...header.subarray(offset, offset + length));
  if (header[0] === 255 && header[1] === 216 && header[2] === 255) return "image/jpeg";
  if (tag(0, 6) === "GIF87a" || tag(0, 6) === "GIF89a") return "gif";
  if (tag(0, 4) === "RIFF" && tag(8, 4) === "WEBP") {
    return tag(12, 4) === "VP8X" && (header[20] & 2) ? "animated" : "image/webp";
  }
  if (tag(0, 8) === "\x89PNG\r\n\x1a\n") {
    // APNG 的 acTL 必须在第一个 IDAT 前；按块长度跳过元数据和像素载荷。
    for (let offset = 8; offset + 12 <= file.size;) {
      const chunk = new Uint8Array(await file.slice(offset, offset + 8).arrayBuffer());
      signal?.throwIfAborted();
      const type = String.fromCharCode(...chunk.subarray(4));
      if (type === "acTL") return "animated";
      if (type === "IDAT") return "image/png";
      offset += 12 + new DataView(chunk.buffer).getUint32(0);
    }
    throw new Error("PNG 数据不完整");
  }
  if (tag(0, 2) === "BM") return "image/bmp";
  if (tag(4, 4) === "ftyp" && header.length >= 16) {
    const length = new DataView(header.buffer).getUint32(0);
    if (length >= 16 && length <= Math.min(65536, file.size)) {
      const box = new Uint8Array(await file.slice(0, length).arrayBuffer());
      signal?.throwIfAborted();
      let avif = false;
      for (let i = 8; i + 4 <= length; i += 4) {
        if (i === 12) continue; // minor_version
        const brand = String.fromCharCode(...box.subarray(i, i + 4));
        if (brand === "avis") return "animated";
        if (brand === "avif") avif = true;
      }
      if (avif) return "image/avif";
    }
  }
  if (file.type === "image/svg+xml") return "vector";
  throw new Error("不支持此图片格式，请选择 JPEG、PNG、WebP、AVIF、BMP、GIF 或 SVG");
}
