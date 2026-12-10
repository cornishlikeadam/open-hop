import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)(
  "../instagram-carousel/node_modules/playwright-core"
);

const dir = path.dirname(fileURLToPath(import.meta.url));
const html = path.join(dir, "slides.html");
const chrome =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const names = [
  "01-hook",
  "02-you-vs-reality",
  "03-why-this-happens",
  "04-reframe",
  "05-hangout",
  "06-stranger-3plus3",
  "07-facetime-bubbles",
  "08-study-panes",
  "09-proof",
  "10-cta",
];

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
await page.waitForTimeout(250);

for (let i = 0; i < names.length; i++) {
  const id = `s${String(i + 1).padStart(2, "0")}`;
  const out = path.join(dir, `${names[i]}.png`);
  await page.locator(`#${id}`).screenshot({ path: out, type: "png" });
  console.log(out);
}

await browser.close();
