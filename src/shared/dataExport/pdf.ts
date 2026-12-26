// 每页使用浏览器本机字体绘制为 JPEG，再写入 PDF，避免向第三方发送数据和打包中文字体。
export function pdfFile(images: Blob[]) {
  const chunks: BlobPart[] = [];
  const offsets = [0];
  let size = 0;
  function append(chunk: string | Blob) {
    chunks.push(chunk);
    size += typeof chunk === "string" ? chunk.length : chunk.size;
  }
  function object(index: number, body: string) {
    offsets[index] = size;
    append(index + " 0 obj\n" + body + "\n");
  }
  append("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  object(2, "<< /Type /Pages /Count " + images.length + " /Kids [" + images.map((_, i) => 3 + i * 3 + " 0 R").join(" ") + "] >>\nendobj");
  images.forEach((image, i) => {
    const n = 3 + i * 3;
    object(n, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Sheet " + (n + 1) + " 0 R >> >> /Contents " + (n + 2) + " 0 R >>\nendobj");
    object(n + 1, "<< /Type /XObject /Subtype /Image /Width 1684 /Height 1190 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + image.size + " >>\nstream");
    append(image);
    append("\nendstream\nendobj\n");
    const draw = "q 842 0 0 595 0 0 cm /Sheet Do Q\n";
    object(n + 2, "<< /Length " + draw.length + " >>\nstream\n" + draw + "endstream\nendobj");
  });
  const start = size;
  append("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, "0") + " 00000 n \n");
  append("trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF\n");
  return new Blob(chunks, { type: "application/pdf" });
}
