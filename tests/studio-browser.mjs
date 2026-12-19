import { createRequire } from "node:module";

import { env } from "node:process";
const { chromium } = createRequire(import.meta.url)("playwright");
export const base = env.STUDIO_URL || "http://127.0.0.1:5186";
export const browser = await chromium.launch({ channel: env.CHROME_CHANNEL || "chrome", headless: true });
export const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.setDefaultTimeout(12000);
export const routes = [
  "/file-uploader",
  "/image-viewer",
  "/file-preview",
  "/dynamic-form",
  "/query-builder",
  "/tree-picker",
  "/detail-view",
  "/statistic-card",
  "/data-chart",
  "/ranking-list",
  "/notification-center",
  "/favorites",
  "/interaction-bar",
  "/content-publisher",
  "/product-card",
  "/sku-selector",
  "/shopping-cart",
  "/order-card",
  "/schedule-calendar",
  "/kanban-board",
  "/approval-flow",
  "/print-preview",
];
