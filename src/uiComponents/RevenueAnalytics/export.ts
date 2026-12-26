import { reportCSV, reportWorkbook, type ReportSheet } from "../../shared/dataExport/sheets";
import { pdfFile } from "../../shared/dataExport/pdf";
import { chartOptions, init } from "./chart";
import { amount, percent, type RevenueReport } from "./model";
import type { RevenueAppearance, RevenueFormat } from "./types";

export interface ExportOptions {
  title: string;
  watermark?: string;
  appearance: RevenueAppearance;
  format: RevenueFormat;
  breakdown: boolean;
}

function dataSheet(report: RevenueReport, breakdown: boolean): ReportSheet {
  const { label, scope, periods, split, compare, intervalReference, reference } = report;
  const byGroup = breakdown && split !== "time";
  const dimension = byGroup ? split === "department" ? "部门" : "产品" : "时间";
  return {
    name: byGroup ? "营收构成" : "分期明细",
    headers: ["统计周期", "筛选范围", dimension, "营收（元）", (byGroup ? intervalReference : reference) + "（元）",
      compare + "增长率", "目标（元）", "达成率", "营收占比"],
    rows: (byGroup ? report.breakdown : periods).map(p =>
      [label, scope, p.name, p.revenue, p.previous, p.growth, p.target, p.achievement, p.share]),
    percentages: [5, 7, 8],
  };
}

function encode(canvas: HTMLCanvasElement, mime: string) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error("当前浏览器无法编码图片"));
  }, mime, .95));
}

function drawPlot(ctx: CanvasRenderingContext2D, report: RevenueReport, style: RevenueAppearance, height: number) {
  const width = ctx.canvas.width - 144;
  const chart = init(document.createElement("div"), undefined, { width, height, renderer: "canvas", devicePixelRatio: 1 });
  try {
    chart.setOption(chartOptions(report, style, "#475569", width, true));
    ctx.drawImage(chart.renderToCanvas({ pixelRatio: 1 }), 72, 174);
  } finally {
    chart.dispose();
  }
}

async function imageReport(report: RevenueReport, options: ExportOptions) {
  const { title, watermark, appearance, format, breakdown } = options;
  const { label, scope, compare, summary, reference, intervalReference } = report;
  const canvas = document.createElement("canvas");
  canvas.width = 1684;
  canvas.height = format === "png" ? 930 : 1190;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("无法绘制报表");
  function pageHeader(number: number) {
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#172847";
    ctx.font = "bold 40px system-ui";
    ctx.fillText(title, 72, 79, 1000);
    ctx.font = "25px system-ui";
    ctx.fillStyle = "#526683";
    ctx.fillText([label, scope, report.view.grain === "month" ? "按月" : "按季", compare, "单位 万元"].join("  ·  "), 72, 131, 1500);
    ctx.textAlign = "right";
    if (watermark) ctx.fillText(watermark, 1608, 78, 415);
    if (number) ctx.fillText(String(number), 1610, 1140);
    ctx.textAlign = "left";
  }
  pageHeader(format === "png" ? 0 : 1);
  drawPlot(ctx, report, appearance, format === "png" ? 670 : 618);
  ctx.font = "22px system-ui";
  ctx.fillStyle = "#5b708d";
  const note = (report.gap ? "存在缺报，合计不完整。 " : "") + "缺报或对比基数为零时，对应比率显示为 —。";
  if (format === "png") {
    ctx.fillText(note, 72, 893);
    return encode(canvas, "image/png");
  }
  const cards = [
    ["营业收入", amount(summary.revenue)], [intervalReference, amount(summary.previous)],
    ["区间" + compare + "增长率", percent(summary.growth, true)],
    ["目标", amount(summary.target)], ["目标达成率", percent(summary.achievement)],
  ];
  cards.forEach(([name, value], i) => {
    const x = 72 + i * 312;
    ctx.fillStyle = "#eff5ff";
    ctx.fillRect(x, 854, 286, 158);
    ctx.fillStyle = "#526683";
    ctx.font = "24px system-ui";
    ctx.fillText(name, x + 16, 905);
    ctx.fillStyle = "#132e59";
    ctx.font = "bold 34px system-ui";
    ctx.fillText(value, x + 16, 971, 254);
  });
  ctx.fillStyle = "#526683";
  ctx.font = "23px system-ui";
  ctx.fillText(note, 72, 1081);
  const pages = [await encode(canvas, "image/jpeg")];
  const parts = [{ name: "分期明细", reference, rows: report.periods }];
  if (breakdown && report.split !== "time") parts.push({
    name: report.split === "department" ? "部门构成" : "产品构成", reference: intervalReference, rows: report.breakdown,
  });
  for (const part of parts) {
    for (let start = 0; start < part.rows.length; start += 14) {
      pageHeader(pages.length + 1);
      const columns = [part.name, "营收", part.reference, compare + "增长率", "目标", "达成率", "营收占比"];
      const lines = part.rows.slice(start, start + 14).map(p => [p.name, amount(p.revenue), amount(p.previous),
        percent(p.growth, true), amount(p.target), percent(p.achievement), percent(p.share)]);
      [columns, ...lines].forEach((line, row) => {
        const y = 184 + row * 61;
        ctx.fillStyle = row === 0 ? "#265eca" : row % 2 ? "#f0f5fc" : "#ffffff";
        ctx.fillRect(72, y, 1540, 61);
        ctx.fillStyle = row === 0 ? "#ffffff" : "#182f50";
        ctx.font = "24px system-ui";
        line.forEach((value, col) => ctx.fillText(value, 88 + col * 220, y + 40, 202));
      });
      pages.push(await encode(canvas, "image/jpeg"));
    }
  }
  return pdfFile(pages);
}

export async function makeRevenueFile(report: RevenueReport, options: ExportOptions) {
  if (options.format === "csv") return reportCSV(dataSheet(report, options.breakdown));
  if (options.format !== "xlsx") return imageReport(report, options);
  const { summary, label, scope, intervalReference, compare } = report;
  const sheets = [
    { name: "区间汇总", headers: ["报表", "统计周期", "筛选范围", "营收（元）", intervalReference + "（元）",
      compare + "增长率", "目标（元）", "达成率"],
      rows: [[options.title, label, scope, summary.revenue, summary.previous, summary.growth, summary.target, summary.achievement]],
      percentages: [5, 7] },
    dataSheet(report, false),
  ];
  if (options.breakdown && report.split !== "time") sheets.push(dataSheet(report, true));
  return reportWorkbook(sheets);
}
