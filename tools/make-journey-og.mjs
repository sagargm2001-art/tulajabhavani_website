// Renders og-journey.png, the WhatsApp/Facebook preview for /life-journey, from the page's own illustrations.
// Usage: node tools/make-journey-og.mjs   → writes src/static/og-journey.png (re-run when the art or wording changes)
import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { scenes } from "../src/journey-art.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const site = JSON.parse(readFileSync(join(ROOT, "src/data/site.json"), "utf8"));
const stages = JSON.parse(readFileSync(join(ROOT, "src/data/journey.json"), "utf8")).stages;
const count = stages.reduce((n, s) => n + s.services.length, 0);
const CHROME = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
  .find((p) => p && existsSync(p));
if (!CHROME) throw new Error("Chrome/Edge not found. Set CHROME_PATH.");

const font = `'Segoe UI',system-ui,'Nirmala UI','Noto Sans Devanagari',sans-serif`;
const tint = ["#fff1e6", "#e8eef9", "#e2f3f5", "#fde8ee", "#e7f5ea", "#fff4d1", "#e6eefc", "#f1e9fb", "#e7f5ea"];
// Four moments on a winding road: school, college, wedding, retirement
const picks = [[0, 650, 40], [1, 900, 70], [3, 660, 330], [7, 910, 350]];
const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden}body{font-family:${font}}
.og{position:relative;width:1200px;height:630px;overflow:hidden;background:linear-gradient(120deg,#fff4e9 0%,#fff 48%,#e9f6ec 100%)}
.bar{position:absolute;left:0;right:0;top:0;height:12px;background:linear-gradient(90deg,#ff9933 0 33.4%,#fff 33.4% 66.6%,#138808 66.6%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(#c3ccdc 1.4px,transparent 1.4px);background-size:26px 26px;opacity:.45}
.road{position:absolute;left:600px;top:0;width:600px;height:630px}
.sc{position:absolute;width:270px}
.sc svg{width:100%;height:auto;display:block}
${picks.map(([i], k) => `.s${k} .jr-blob{fill:${tint[i]}}`).join("")}
.txt{position:absolute;left:72px;top:70px;width:560px;color:#12306b}
.chip{display:inline-block;background:#fff;border:2px solid #f3dcc8;color:#b34100;border-radius:999px;padding:10px 20px;font:700 22px/1 ${font}}
h1{margin:26px 0 0;font:800 74px/1.02 ${font};letter-spacing:-.03em}
.mr{margin-top:16px;font:650 36px/1.2 ${font};color:#b34100}
.sub{margin-top:18px;font:500 26px/1.4 ${font};color:#4a5873}
.cta{position:absolute;left:72px;bottom:62px;display:flex;gap:14px;align-items:center}
.btn{background:#12306b;color:#fff;border-radius:16px;padding:18px 26px;font:700 26px/1 ${font}}
</style><div class="og"><div class="dots"></div><div class="bar"></div>
<svg class="road" viewBox="0 0 600 630"><path d="M190 -20C120 120 420 120 380 260S80 380 150 470 420 560 420 660" fill="none" stroke="#e2e7f0" stroke-width="34" stroke-linecap="round"/><path d="M190 -20C120 120 420 120 380 260S80 380 150 470 420 560 420 660" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 16"/></svg>
${picks.map(([i, x, y], k) => `<div class="sc s${k}" style="left:${x - 30}px;top:${y}px">${scenes[i]}</div>`).join("")}
<div class="txt"><span class="chip">${site.name} · Worli</span><h1>Every certificate of your life</h1><div class="mr">आयुष्यातील प्रत्येक दाखला</div><div class="sub">From school admission to retirement: ${stages.length} stages of life, ${count} services, one counter.</div></div>
<div class="cta"><div class="btn">Call / WhatsApp ${site.phoneDisplay}</div></div>
</div>`;

const tmp = join(tmpdir(), "tje-images");
mkdirSync(tmp, { recursive: true });
const file = join(tmp, "og-journey.html");
writeFileSync(file, html);
const png = join(ROOT, "src", "static", "og-journey.png");
execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--user-data-dir=${join(tmp, "profile")}`, "--window-size=1200,630", `--screenshot=${png}`, pathToFileURL(file).href], { stdio: "ignore" });
console.log("wrote", png);
