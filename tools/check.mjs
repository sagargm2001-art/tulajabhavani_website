// Pre-launch checks on dist/: SEO tags, headings, accessible names, JSON-LD, inline styles, stray props, weight, contrast.
// Usage: node tools/check.mjs   (run after node build.mjs). Exits 1 on errors.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, "dist");
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") && files.push(p); } })(DIST);

const errors = [], notes = [];
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
let maxGz = 0;
for (const f of files) {
  const rel = relative(DIST, f).replace(/\\/g, "/");
  const h = readFileSync(f, "utf8");
  const err = (m) => errors.push(`${rel}: ${m}`);
  const unesc = (t) => t.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const title = unesc((h.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  const desc = unesc((h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
  if (!title) err("missing <title>"); else if (title.length > 65) err(`title ${title.length} chars`);
  if (!desc) err("missing meta description"); else if (desc.length < 70 || desc.length > 165) err(`description ${desc.length} chars`);
  if (rel !== "404.html" && !/<link rel="canonical" href="https:\/\/tuljabhavanienterprises\.in[^"]*">/.test(h)) err("missing canonical");
  const h1 = (h.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) err(`${h1} <h1> elements`);
  if (/ style="/.test(h.replace(/<svg class="sprite"[^>]*>/, ""))) err("inline style attribute (blocked by CSP)");
  if (!/<html lang="en-IN">/.test(h)) err("missing lang");
  for (const m of h.matchAll(/<(div|span|ul|ol|li|section|p)\b[^>]*\sas="([a-z]+)"/g)) err(`<${m[1]}> has a stray as="${m[2]}" (the component does not support "as")`);
  if (/<(ul|ol)\b[^>]*>\s*<div/.test(h)) err("<div> directly inside a list");
  if (!/<main id="main">/.test(h)) err("missing <main>");
  if (/maximum-scale|user-scalable=no/.test(h)) err("zoom disabled");
  for (const m of h.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) if (!strip(m[2]) && !/aria-label="/.test(m[1])) err(`link without text: ${m[1].slice(0, 60)}`);
  for (const m of h.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) if (!strip(m[2]) && !/aria-label="/.test(m[1])) err(`button without text`);
  for (const m of h.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) if (/^(click here|read more|here)$/i.test(strip(m[1]))) err(`vague link text "${strip(m[1])}"`);
  for (const m of h.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    if (/type="(hidden|checkbox)"/.test(m[2])) continue;
    const id = (m[2].match(/id="([^"]+)"/) || [])[1];
    if (!id || !h.includes(`for="${id}"`)) err(`form field without label: ${m[0].slice(0, 60)}`);
  }
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i); if (dup.length) err(`duplicate ids: ${[...new Set(dup)].join(", ")}`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { err("invalid JSON-LD"); } }
  for (const m of h.matchAll(/<img\b([^>]*)>/g)) if (!/alt="/.test(m[1])) err("img without alt");
  maxGz = Math.max(maxGz, gzipSync(h).length);
}

// WCAG contrast for the colour pairs the pages use. Colours come from the seva theme's tokens (light mode), and the
// few mixes in src/site.css are worked out the same way the browser does (color-mix in oklab).
const themeCss = readFileSync(join(ROOT, "src/themes/seva/seva.css"), "utf8");
const tok = (name) => {
  const m = themeCss.match(new RegExp(`--color-${name}:\\s*light-dark\\((#[0-9a-fA-F]{6})`));
  if (!m) { errors.push(`contrast: token --color-${name} not found in the theme`); return "#000000"; }
  return m[1].toLowerCase();
};
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const rgb = (hex) => hex.match(/\w\w/g).map((x) => parseInt(x, 16) / 255);
const toLab = ([r, g, b]) => {
  [r, g, b] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromLab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((v) => Math.round(Math.min(1, Math.max(0, gam(v))) * 255).toString(16).padStart(2, "0")).reduce((h, x) => h + x, "#");
};
const mix = (a, pct, b) => { const x = toLab(rgb(a)), y = toLab(rgb(b)), p = pct / 100; return fromLab(x.map((v, i) => v * p + y[i] * (1 - p))); };
const lum = (hex) => { const c = rgb(hex).map(lin); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const T = (n) => tok(n);
const body = T("background-body"), surface = T("background-surface"), accent = T("accent"), onAccent = T("on-accent");
const pairs = {
  page: [
    ["text on page", T("text-primary"), body], ["secondary on page", T("text-secondary"), body], ["secondary on card", T("text-secondary"), surface],
    ["accent text on page", T("text-accent"), body], ["accent text on card", T("text-accent"), surface],
    ["kicker / Marathi on page", T("text-warning"), body], ["kicker / Marathi on card", T("text-warning"), surface],
    ["secondary on hero glow (orange peak)", T("text-secondary"), T("background-orange")], ["Marathi on hero glow", T("text-warning"), T("background-orange")],
    ["secondary on page-head tint", T("text-secondary"), T("accent-muted")], ["Marathi on page-head tint", T("text-warning"), T("accent-muted")],
    ["error text on card", T("text-error"), surface], ["success text on card", T("text-success"), surface],
  ],
  buttons: [["on-accent on accent (primary)", onAccent, accent], ["on-success on success (WhatsApp)", T("on-success"), T("success")], ["on-warning on warning", T("on-warning"), T("warning")]],
  tiles: ["blue", "orange", "green", "purple", "teal", "yellow"].map((c) => [`${c} icon on ${c} tile`, T(`icon-${c}`), T(`background-${c}`)]),
  navy: [
    ["footer / CTA text", onAccent, accent], ["footer headings", mix(T("warning"), 45, onAccent), accent],
    ["CTA paragraph", mix(onAccent, 86, accent), accent], ["footer note", mix(onAccent, 82, accent), accent],
  ],
};
for (const [mode, list] of Object.entries(pairs)) for (const [name, fg, bg] of list) {
  const r = ratio(fg, bg), min = mode === "tiles" ? 3 : 4.5; // icons are graphics: 3:1 (WCAG 1.4.11)
  if (r < min) errors.push(`contrast ${mode} ${name}: ${r.toFixed(2)}:1 (< ${min})`);
  else notes.push(`contrast ${mode.padEnd(7)} ${name.padEnd(38)} ${r.toFixed(2)}:1`);
}

console.log(`Checked ${files.length} pages. Largest page ${(maxGz / 1024).toFixed(1)} KB gzipped (HTML incl. inline CSS).`);
console.log(notes.join("\n"));
if (errors.length) { console.log(`\n${errors.length} problem(s):\n` + errors.map((e) => "  ✗ " + e).join("\n")); process.exit(1); }
console.log("\nAll checks passed.");
