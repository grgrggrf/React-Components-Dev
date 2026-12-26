import { base, browser, page } from "./studio-browser.mjs";
import { capture } from "./standalone/capture.mjs";
import { bundle } from "./standalone/build.mjs";
import { run } from "./standalone/run.mjs";

try {
  const copies = await capture(page, base);
  await page.close();
  const assets = await bundle(copies);
  await run(browser, assets);
  console.log("PASS 独立复用检查", copies.size, "份 TSX");
} finally {
  await browser.close();
}
