// node export_review_pose.mjs WINDOWS.json RGB_ROOT OUTPUT_DIR [window-id ...]
// Requires the client workspace dependencies, built video workers, and Chrome.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { join, resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const require = createRequire(new URL("../../../core/packages/client/package.json", import.meta.url));
const { chromium } = require("@playwright/test"),
  { build } = require("esbuild");
const [manifest, paired, output, ...selected] = process.argv.slice(2);
if (!output) throw new Error("Expected windows JSON, RGB directory and output directory");
const windows = JSON.parse(await readFile(manifest, "utf8")).filter(
  (w) => !selected.length || selected.includes(w.id),
);
if (!windows.length || selected.some((id) => !windows.some((w) => w.id === id)))
  throw new Error("No matching windows for the requested selection");
const entry = fileURLToPath(new URL("./review_pose_export.ts", import.meta.url));
const assets = fileURLToPath(
  new URL("../../../core/packages/client/public/vendor/video-recon/", import.meta.url),
);
const bundle = (
  await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    logLevel: "silent",
  })
).outputFiles[0].contents;
const mime = {
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".png": "image/png",
};
const inputs = new Map();
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    if (path === "/") {
      res.setHeader("Content-Type", "text/html");
      return res.end("<!doctype html><title>Review pose export</title>");
    }
    if (path === "/browser.js") {
      res.setHeader("Content-Type", "application/javascript");
      return res.end(bundle);
    }
    if (inputs.has(path)) {
      res.setHeader("Content-Type", "image/png");
      return res.end(inputs.get(path));
    }
    let file;
    if (path.startsWith("/vendor/video-recon/")) {
      file = resolve(assets, path.slice("/vendor/video-recon/".length));
      if (!file.startsWith(resolve(assets) + sep)) file = undefined;
    }
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
    const data = await readFile(file);
    res.setHeader("Content-Type", mime[extname(file)] || "application/octet-stream");
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let browser;
try {
  await mkdir(output, { recursive: true });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + server.address().port);
  for (const [idx, w] of windows.entries()) {
    const view = String(w.rgbView ?? w.id.split("/").at(-1));
    if (!/^\d+$/.test(view)) throw new Error("Invalid RGB view");
    const file = join(output, encodeURIComponent(w.id) + ".json");
    inputs.clear();
    const rows = await Promise.all(
      [...(w.preFrames ?? []), ...w.frames].map(async ({ frame, ptsMs }) => {
        if (!Number.isSafeInteger(frame) || !Number.isFinite(ptsMs)) throw new Error("Invalid exposure");
        const path = join(paired, view, String(frame).padStart(3, "0") + ".png"),
          url = "/rgb/" + idx + "/" + frame + ".png";
        const pixels = await readFile(path);
        inputs.set(url, pixels);
        return { frame, ptsMs, url, sha256: createHash("sha256").update(pixels).digest("hex") };
      }),
    );
    const result = await page.evaluate(async (rows) => (await import("/browser.js")).measure(rows), rows);
    await writeFile(file + ".part", JSON.stringify({ id: w.id, ...result }));
    await rename(file + ".part", file);
    console.log(w.id, result.frames.filter((r) => r.faces.length).length + "/" + rows.length);
  }
} finally {
  await browser?.close();
  server.close();
}
