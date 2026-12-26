import { downloadBlob } from "../../utils/downloadBlob/downloadBlob";

async function imageFrom(url: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  return image;
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器无法导出图片");
  return ctx;
}

export async function savePNG(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("生成 PNG 失败");
  downloadBlob(blob, name + ".png");
}

// 保留矢量路径，外部 Logo 转为内嵌 PNG，使保存的 SVG 离线也能打开。
async function serialize(svg: SVGSVGElement) {
  const node = svg.cloneNode(true);
  if (!(node instanceof SVGSVGElement)) throw new Error("未找到二维码");
  node.removeAttribute("style");
  const logo = node.querySelector("image");
  const href = logo?.getAttribute("href");
  if (logo && href && !href.startsWith("data:")) {
    const ctx = surface(192, 192);
    ctx.drawImage(await imageFrom(href), 0, 0, 192, 192);
    logo.setAttribute("href", ctx.canvas.toDataURL());
  }
  return new Blob([new XMLSerializer().serializeToString(node)], { type: "image/svg+xml;charset=utf-8" });
}

export async function exportQR(svg: SVGSVGElement, type: "svg" | "png", name: string) {
  const blob = await serialize(svg);
  if (type === "svg") return downloadBlob(blob, name + ".svg");
  const url = URL.createObjectURL(blob);
  try {
    const image = await imageFrom(url);
    const size = Math.max(768, image.width * 2);
    const ctx = surface(size, size);
    ctx.drawImage(image, 0, 0, size, size);
    await savePNG(ctx.canvas, name);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function saveProfile(graphic: SVGSVGElement | HTMLCanvasElement, cover: string, name: string, bio: string) {
  const url = graphic instanceof SVGSVGElement ? URL.createObjectURL(await serialize(graphic)) : "";
  try {
    const ctx = surface(840, 1140);
    const [qr, art] = await Promise.all([graphic instanceof HTMLCanvasElement ? graphic : imageFrom(url), imageFrom(cover)]);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 840, 1140);
    ctx.drawImage(art, 0, 0, 840, 385);
    ctx.textAlign = "center";
    ctx.fillStyle = "#172c4a";
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(name, 420, 475, 768);
    ctx.font = "30px sans-serif";
    ctx.fillStyle = "#536985";
    ctx.fillText(bio, 420, 536, 772);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, 186, 575, 468, 468);
    ctx.fillText("扫一扫，查看个人主页", 420, 1080);
    await savePNG(ctx.canvas, "我的二维码名片");
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
