// Renders src/static/og-seva-line.png (1200x630), the WhatsApp/Facebook preview for /seva-line,
// from the same map the page uses. Needs Chrome or Edge. Re-run after changing src/data/sevaline.json.
// Usage: node tools/make-sevaline-og.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { buildNetwork, mapSvg } from "../src/sevaline-map.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const data = JSON.parse(readFileSync(join(ROOT, "src/data/sevaline.json"), "utf8"));
const services = JSON.parse(readFileSync(join(ROOT, "src/data/services.json"), "utf8"));
const site = JSON.parse(readFileSync(join(ROOT, "src/data/site.json"), "utf8"));
const css = readFileSync(join(ROOT, "src/sevaline.css"), "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const CHROME = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
  .find((p) => p && existsSync(p));
if (!CHROME) throw new Error("Chrome/Edge not found. Set CHROME_PATH.");

const svg = mapSvg(data, buildNetwork(data, services), services, esc);
const font = `'Segoe UI',system-ui,'Nirmala UI','Noto Sans Devanagari',sans-serif`;
const html = `<!doctype html><meta charset="utf-8"><style>
:root{--font:${font};--muted:#4a5873;--line:#dde3ee;--navy:#12306b}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fff;font-family:${font}}
${css}
.og{position:relative;width:1200px;height:630px;background:radial-gradient(#e3e8f1 1.2px,transparent 1.5px) 0 0/24px 24px #fff}
.og::before{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:linear-gradient(90deg,#ea6a12 0 20%,#2457c5 20% 40%,#1f9136 40% 60%,#8a46d0 60% 80%,#0f8f9a 80%)}
.og .sl-map{position:absolute;left:84px;top:8px;width:1032px;height:auto}
.og .sl-mr{display:none}
.tag{position:absolute;left:30px;top:30px;background:#0b1f4a;color:#fff;border-radius:14px;padding:12px 18px;font:700 22px/1.2 ${font}}
.tag small{display:block;color:#ffb27a;font-size:17px;font-weight:650}
</style><div class="og">${svg}<div class="tag">${esc(site.name)}, Worli<small>Call / WhatsApp ${esc(site.phoneDisplay)}</small></div></div>`;

const tmp = join(tmpdir(), "tje-images");
mkdirSync(tmp, { recursive: true });
const file = join(tmp, "og-seva-line.html");
writeFileSync(file, html);
const out = join(ROOT, "src", "static", "og-seva-line.png");
execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
  "--window-size=1200,630", `--screenshot=${out}`, pathToFileURL(file).href], { stdio: "ignore" });
console.log(`Wrote ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
