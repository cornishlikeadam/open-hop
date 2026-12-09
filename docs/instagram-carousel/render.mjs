import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const html = path.join(dir, "slides.html");
const chrome =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const names = [
  "01-hook",
  "02-you-vs-reality",
  "03-why-this-happens",
  "04-reframe",
  "05-open-the-pad",
  "06-live-computers",
  "07-seed-map",
  "08-stretch",
  "09-proof",
  "10-cta",
];

await mkdir(dir, { recursive: true });

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 1080, height: 1350 },
  deviceScaleFactor: 1,
});
await page.goto(`file://${html}`, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await document.fonts.ready;
});
await page.waitForTimeout(200);

for (let i = 0; i < names.length; i++) {
  const id = `s${String(i + 1).padStart(2, "0")}`;
  const el = page.locator(`#${id}`);
  const out = path.join(dir, `${names[i]}.png`);
  await el.screenshot({ path: out, type: "png" });
  console.log(out);
}

await browser.close();
