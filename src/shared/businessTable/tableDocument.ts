import { fieldValue } from "./model";
import type { TableField, TableRecord } from "./types";
import type { Work } from "./spreadsheet";

// 宽表分组打印。只在用户选中编号列时才重复编号。
function groups(fields: TableField[]) {
  const id = fields.find(field => field.key === "id");
  const rest = fields.filter(field => field !== id);
  const size = id ? 6 : 7;
  const result: TableField[][] = [];
  for (let i = 0; i < Math.max(1, rest.length); i += size)
    result.push([...(id ? [id] : []), ...rest.slice(i, i + size)]);
  return result;
}

export function printTable(title: string, fields: TableField[], rows: TableRecord[]) {
  const popup = window.open("", "_blank", "popup,width=1100,height=800");
  if (!popup) throw new Error("请允许弹出打印预览窗口");
  popup.opener = null;
  const doc = popup.document;
  doc.title = title;
  const style = doc.createElement("style");
  style.textContent = `@page {size: A4 landscape; margin:12mm}
    body{font:14px system-ui;color:#203447;margin:20px} table{width:100%;table-layout:fixed;border-collapse:collapse}
    section+section{break-before:page} th,td{text-align:left;overflow-wrap:anywhere;border:1px solid #bac7d1;padding:7px}
    tr{break-inside:avoid} th{background:#edf3f8} button{padding:8px 18px} @media print{button{display:none}body{margin:0}}`;
  doc.head.append(style);
  const print = doc.createElement("button");
  print.textContent = "打印 / 另存为 PDF";
  print.onclick = () => popup.print();
  doc.body.append(print);
  for (const group of groups(fields)) {
    const section = doc.createElement("section");
    const heading = doc.createElement("h3");
    heading.textContent = title + " · " + rows.length + " 条";
    const table = doc.createElement("table");
    const header = table.createTHead().insertRow();
    for (const field of group) {
      const cell = doc.createElement("th");
      cell.textContent = field.label;
      header.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const line = body.insertRow();
      for (const field of group) line.insertCell().textContent = String(fieldValue(row, field));
    }
    section.append(heading, table);
    doc.body.append(section);
  }
  popup.focus();
}

// 每页使用浏览器本机字体绘制为 JPEG，再写入 PDF，避免向第三方发送数据和打包中文字体。
function pdfFile(images: Blob[]) {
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

export async function makePdf(title: string, fields: TableField[], rows: TableRecord[], work: Work) {
  const canvas = document.createElement("canvas");
  canvas.width = 1684; canvas.height = 1190;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器不支持本地 PDF 生成");
  const images: Blob[] = [];
  const parts = groups(fields);
  async function finish() {
    work.signal.throwIfAborted();
    const page = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PDF 页面生成失败")), "image/jpeg", .94));
    images.push(page);
    work.signal.throwIfAborted();
  }
  for (const [groupIndex, group] of parts.entries()) {
    const width = 1584 / group.length;
    let y = 0;
    function startPage() {
      ctx!.fillStyle = "#ffffff"; ctx!.fillRect(0, 0, canvas.width, canvas.height);
      ctx!.fillStyle = "#1c3347"; ctx!.font = "bold 30px sans-serif";
      ctx!.fillText(title, 50, 66, 1230);
      ctx!.font = "20px sans-serif";
      ctx!.fillText("第 " + (images.length + 1) + " 页    字段组 " + (groupIndex + 1) + "/" + parts.length, 1370, 66);
      ctx!.fillStyle = "#294d5a"; ctx!.fillRect(50, 92, 1584, 52);
      ctx!.fillStyle = "#fff";
      group.forEach((field, c) => ctx!.fillText(field.label, 62 + c * width, 126, width - 24));
      y = 144;
    }
    startPage();
    for (const [i, row] of rows.entries()) {
      const cells = group.map(field => {
        const lines = [""];
        for (const ch of String(fieldValue(row, field))) {
          const next = lines[lines.length - 1] + ch;
          if (ch === "\n" || ctx.measureText(next).width > width - 24) lines.push(ch === "\n" ? "" : ch);
          else lines[lines.length - 1] = next;
        }
        return lines;
      });
      const count = Math.max(...cells.map(lines => lines.length));
      for (let line = 0; line < count;) {
        if (y > 1090 || (line === 0 && count <= 32 && y + count * 29 + 16 > 1140)) {
          await finish(); startPage();
        }
        const length = Math.min(count - line, Math.floor((1140 - y - 16) / 29));
        const height = length * 29 + 16;
        ctx.fillStyle = i % 2 ? "#eff4f6" : "#fafcfd"; ctx.fillRect(50, y, 1584, height);
        ctx.fillStyle = "#1c3347";
        cells.forEach((lines, c) => lines.slice(line, line + length).forEach((text, j) =>
          ctx.fillText(text, 62 + width * c, y + j * 29 + 29)));
        y += height; line += length;
      }
      if (i % 25 === 0) work.progress(Math.floor(99 * (groupIndex + i / rows.length) / parts.length));
    }
    await finish();
  }
  return pdfFile(images);
}
