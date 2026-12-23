// node motion/render.mjs hero [--still 2.5]   needs puppeteer (PUPPETEER_FROM=<folder>) and ffmpeg
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const here = path.dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(path.join(process.env.PUPPETEER_FROM || here, "x.js"))("puppeteer");
const [s, flag, at] = process.argv.slice(2), wide = ["hero", "systems", "method"].includes(s), FPS = wide ? 20 : 12;
const url = pathToFileURL(path.join(here, "index.html")).href + "?s=" + s;
const browser = await puppeteer.launch({ headless: true, args: ["--allow-file-access-from-files"] });
const open = async () => {
  const p = await browser.newPage(); p.on("pageerror", (e) => console.log(s, e.message));
  await p.setViewport({ width: 1300, height: 700 }); await p.goto(url);
  await p.waitForFunction("window.__D", { timeout: 30000 });
  p.cdp = await p.createCDPSession();
  await p.cdp.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  p.box = await p.evaluate(() => ({ x: 0, y: 0, width: document.getElementById("stage").offsetWidth, height: document.getElementById("stage").offsetHeight, scale: 1 }));
  return p;
};
const snap = async (p, t, file) => {
  await p.evaluate((t) => new Promise((r) => { __seek(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), t);
  const { data } = await p.cdp.send("Page.captureScreenshot", { format: "png", clip: p.box, optimizeForSpeed: true });
  fs.writeFileSync(file, Buffer.from(data, "base64"));
};
const page = await open(), out = path.join(here, "..", "assets");
if (flag === "--still") await snap(page, +at, path.join(os.tmpdir(), `still-${s}.png`));
else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "motion-")), n = Math.round(await page.evaluate("__D") * FPS);
  for (let i = 0; i < n; i++) await snap(page, i / FPS, path.join(dir, String(i).padStart(4, "0") + ".png"));
  const ff = (a) => { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a]); if (r.status) throw new Error(String(r.stderr) + r.signal); };
  ff(["-framerate", FPS, "-i", path.join(dir, "%04d.png"), "-c:v", "libwebp_anim", "-pix_fmt", "yuva420p", "-q:v", wide ? "74" : "62", "-compression_level", "4", "-loop", "0", path.join(out, s + ".webp")]);
  ff(["-i", path.join(dir, "0000.png"), "-c:v", "libwebp", "-q:v", "88", path.join(out, s + "-still.webp")]);
  fs.rmSync(dir, { recursive: true });
  console.log(s, n, "frames", (fs.statSync(path.join(out, s + ".webp")).size / 1e6).toFixed(2), "MB");
}
await browser.close();
