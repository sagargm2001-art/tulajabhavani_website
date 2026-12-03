// Static site generator for tuljabhavanienterprises.in (Node 18+).
// Pages are built with the Astryx design system (React components rendered to static HTML at build time);
// no React or framework code ships to the browser. Usage: node build.mjs → writes ./dist
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, copyFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build as esbuild, transform } from "esbuild";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "dist");
const CACHE = join(ROOT, "node_modules", ".cache", "tje-render");
const site = JSON.parse(readFileSync(join(SRC, "data/site.json"), "utf8"));
const services = JSON.parse(readFileSync(join(SRC, "data/services.json"), "utf8"));
const bannerMeta = existsSync(join(SRC, "data/banners.json")) ? JSON.parse(readFileSync(join(SRC, "data/banners.json"), "utf8")) : {};
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const YEAR = new Date().getFullYear();

/* ---------------- helpers ---------------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const sha = (s, enc = "base64") => createHash("sha256").update(s).digest(enc);
const abs = (p) => site.url + (p === "/" ? "/" : p);
const write = (rel, content) => { const f = join(OUT, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, content); };
const hashed = (dir, name, ext, content) => `${dir}/${name}.${sha(content, "hex").slice(0, 10)}.${ext}`;
// Preview build for a GitHub Pages project site, which lives under a sub-path:
//   PAGES_URL=https://<user>.github.io/<repo> node build.mjs
// Root-relative links get the /<repo> prefix, link previews (og:url / og:image) point at the preview,
// and every page is noindex so the copy never competes with the real domain in Google.
const PAGES_URL = (process.env.PAGES_URL || "").replace(/\/$/, "");
const BASE = PAGES_URL ? new URL(PAGES_URL).pathname.replace(/\/$/, "") : "";
const rebase = (html) => !PAGES_URL ? html : html
  .replace(/(\shref=")\/services(?=["?#])/g, "$1/services/") // on GitHub Pages /services is also a folder
  .replace(/(\s(?:href|src|action)=")\/(?!\/)/g, `$1${BASE}/`)
  .replace(/(\s(?:srcset|imagesrcset)=")([^"]*)"/gi, (m, a, v) => a + v.replace(/(^|,\s*)\/(?!\/)/g, `$1${BASE}/`) + '"');
const svcUrl = (s) => `/services/${s.slug}`;
const wa = (text) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
const tel = `tel:${site.phoneE164}`;
const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.mapsQuery)}`;
const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(site.mapsQuery)}&output=embed`;
const reviewUrl = site.googleReviewUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapsQuery)}`;
const addrLine = `${site.address.line1}, ${site.address.line2}, ${site.address.locality}, ${site.address.city} ${site.address.postalCode}`;
const years = YEAR - site.since + 1; // calendar years served, counting this one (2015–2026 = 12); same number everywhere
const waGeneral = wa(`Hello ${site.name}, I need help with a service.`);
const warnings = [];
const branches = site.branches || [];

/* banners + logo: copied with a content hash in the name so they can be cached for a year */
const bannerFiles = {};
const hashedImg = (dir, key) => {
  if (!bannerFiles[key]) {
    const buf = readFileSync(join(SRC, "static", dir, `${key}.webp`));
    bannerFiles[key] = { rel: `assets/b/${key}.${sha(buf, "hex").slice(0, 8)}.webp`, buf };
  }
  return "/" + bannerFiles[key].rel;
};
const bannerSrc = (name, w) => hashedImg("banners", `${name}-${w}`);
// Aaple Sarkar / Maha e-Seva Kendra logo, as on the old site (tools/make-logo.mjs). `w` = CSS width in px.
const logoMeta = existsSync(join(SRC, "data/logo.json")) ? JSON.parse(readFileSync(join(SRC, "data/logo.json"), "utf8")) : null;
const LOGO_ALT = "Aaple Sarkar and Maha e-Seva Kendra logo";
// Image helpers return attribute objects for the React components (<img {...attrs} />).
const logoImg = ({ w, sizes = `${w}px`, alt = LOGO_ALT }) => {
  if (!logoMeta) { warnings.push("Logo missing: run node tools/make-logo.mjs"); return { alt, hidden: true }; }
  const h = Math.round((w * logoMeta.height) / logoMeta.width);
  const set = logoMeta.widths.filter((x) => x <= w * 3).map((x) => `${hashedImg("logo", `logo-${x}`)} ${x}w`).join(", ");
  const def = logoMeta.widths.find((x) => x >= w * 2) || logoMeta.widths[logoMeta.widths.length - 1];
  return { src: hashedImg("logo", `logo-${def}`), srcSet: set, sizes, width: w, height: h, alt, decoding: "async" };
};
const srcset = (name) => bannerMeta[name].widths.map((w) => `${bannerSrc(name, w)} ${w}w`).join(", ");
const BANNER_SIZES = "(min-width: 1120px) 1072px, (min-width: 720px) calc(100vw - 48px), calc(100vw - 32px)";
const hasBanner = (b) => !!bannerMeta[b.name];
const bannerImg = (b, { eager = false, sizes = BANNER_SIZES } = {}) => {
  const m = bannerMeta[b.name];
  if (!m) { warnings.push(`Banner ${b.name} not found: run node tools/make-banners.mjs`); return { alt: b.alt, hidden: true }; }
  const def = m.widths.find((w) => w >= 800) || m.widths[m.widths.length - 1];
  return { src: bannerSrc(b.name, def), srcSet: srcset(b.name), sizes, width: m.width, height: m.height, alt: b.alt, decoding: "async", ...(eager ? { fetchPriority: "high" } : { loading: "lazy" }) };
};

const nice = (t) => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}`; };
const hoursSummary = (() => {
  const open = site.hours.week.filter((d) => d.open);
  const same = open.every((d) => d.open === open[0].open && d.close === open[0].close);
  if (same && open.length === 6 && !site.hours.week[6].open) return `Mon–Sat, ${nice(open[0].open)} – ${nice(open[0].close)}`;
  return "See opening hours";
})();
if (!site.hours.confirmed) warnings.push("Opening hours are sample values (site.json → hours.confirmed = false).");
if (!site.email) warnings.push("No email set (site.json → email). Pages show phone/WhatsApp only.");
if (!site.geo) warnings.push("No map coordinates (site.json → geo). LocalBusiness schema has no geo.");
if (!site.googleReviewUrl) warnings.push("No Google review link (site.json → googleReviewUrl). Falls back to a Maps search link.");
branches.length && warnings.push("Branch office (Kalachowki) comes from the owner's banner: confirm before launch.");
logoMeta && !site.centreId && warnings.push("Header/footer show the Aaple Sarkar + Maha e-Seva Kendra logo: confirm the centre is authorised and add its Centre ID (site.json → centreId).");
(site.banners?.home?.length || site.banners?.about) && warnings.push("Banners show the State Emblem of India / Maharashtra Govt seal: get emblem-free versions before launch.");
site.stats?.items?.length && warnings.push(`Trust numbers (${site.stats.items.filter((i) => i.value !== "years").map((i) => i.value).join(", ")}) come from the old site: confirm with the owner and keep site.json → stats.asOf current.`);
services.filter((s) => s.documentsNeedReview).forEach((s) => warnings.push(`Document list needs owner review: ${s.name}`));
services.filter((s) => s.fee == null).length && warnings.push(`${services.filter((s) => s.fee == null).length} services have no fee set (shown as "Ask us").`);

/* ---------------- shared content ---------------- */
const steps = [
  ["Tell us what you need", "Call, WhatsApp or walk in. We tell you which documents you need and what it will cost."],
  ["Bring your documents", "We check every document before filing. Most rejections come from a missing or wrong paper."],
  ["We file and follow up", "We submit the application, track it and update you on WhatsApp."],
  ["Collect your certificate", "We let you know when it is ready to collect or download."],
];
const faqs = [
  ["Are you a government office?", `No. ${site.name} is a private facilitation centre in Worli. We help you prepare documents and file applications on the official government portals. The certificate itself is issued by the government department.`],
  ["How much does it cost?", "You pay the official government fee plus our service charge. The total depends on the service, so ask us on WhatsApp or at the counter and we will tell you before we start."],
  ["How long does a certificate take?", "It depends on the certificate and on the government office. Some services, like a notary or a digital life certificate, are done the same day. Certificates such as caste or income usually take a few weeks. We tell you the expected time for your case."],
  ["Do I need to visit the centre?", "For most services, yes, at least once, because original documents need to be checked and some services need a fingerprint or photo. You can share the documents on WhatsApp first so we can check that nothing is missing."],
  ["Which languages do you speak?", "Marathi, Hindi and English."],
  ["Is my information safe?", "We use your documents only for your application. This website does not collect or store personal data. See our privacy policy for details."],
];
const QUICK = [["Caste", "caste"], ["Income", "income"], ["Domicile", "domicile"], ["PAN card", "pan"], ["Rent agreement", "leave license"], ["Name change", "gazette"]];
const kw = (s) => [s.name, s.nameMr, s.keywords, site.categories[s.category].name].join(" ").toLowerCase();

/* ---------------- structured data ---------------- */
const BIZ_ID = site.url + "/#business";
const business = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": BIZ_ID,
  name: site.name,
  alternateName: site.descriptor,
  url: site.url + "/",
  telephone: site.phoneE164,
  ...(site.email ? { email: site.email } : {}),
  image: site.url + "/og.png",
  logo: site.url + "/icon-512.png",
  priceRange: "₹",
  foundingDate: String(site.since),
  address: { "@type": "PostalAddress", streetAddress: `${site.address.line1}, ${site.address.line2}`, addressLocality: `${site.address.locality}, ${site.address.city}`, addressRegion: site.address.region, postalCode: site.address.postalCode, addressCountry: site.address.country },
  ...(site.geo ? { geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng } } : {}),
  areaServed: ["Worli", "Lower Parel", "Parel", "Prabhadevi", "Dadar", "Mumbai"].map((n) => ({ "@type": "Place", name: n })),
  knowsLanguage: ["mr", "hi", "en"],
  openingHoursSpecification: site.hours.week.filter((d) => d.open).map((d) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: d.day, opens: d.open, closes: d.close })),
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Services", itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, url: abs(svcUrl(s)) } })) },
};
const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })) });
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const faqSchema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };

/* ---------------- render with Astryx ---------------- */
// Bundle the React page modules (src/site/*.jsx) for Node. The CSS they import (reset, astryx.css, the seva theme,
// its fonts, site.css) comes out as one stylesheet next to the bundle; the font files are copied beside it.
rmSync(CACHE, { recursive: true, force: true });
const bundle = await esbuild({
  entryPoints: [join(SRC, "site/render.jsx")],
  bundle: true, platform: "node", format: "esm", jsx: "automatic", target: "node18",
  outdir: CACHE, entryNames: "render", assetNames: "f/[name]-[hash]",
  loader: { ".woff2": "file", ".woff": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
  banner: { js: "import {createRequire as __cr} from 'node:module'; const require = __cr(import.meta.url);" },
  metafile: true, logLevel: "warning",
});
const R = await import(pathToFileURL(join(CACHE, "render.js")).href);
R.setup({
  site, services, branches, steps, faqs, QUICK, kw, years, YEAR, BUILD_DATE, hoursSummary, nice, addrLine,
  svcUrl, wa, tel, waGeneral, directions, mapEmbed, reviewUrl,
  logoImg, bannerImg, hasBanner, inr: new Intl.NumberFormat("en-IN"),
});

/* ---------------- pages ---------------- */
const pages = []; // { file, path, opts, body }
const emit = (path, file, render, opts) => pages.push({ path, file, opts, body: R.renderPage(render.name, render.props, { path, waHref: opts.waHref }) });

emit("/", "index.html", { name: "home" }, {
  title: `Aaple Sarkar Seva Kendra in Worli | ${site.name}`,
  description: `Caste, income, domicile, PAN, passport, Gumasta and 20+ government services in Worli, Mumbai. Documents checked, filed and followed up. Call ${site.phoneDisplay}.`,
  schema: [business, faqSchema],
  preload: site.banners?.home?.[0],
});

emit("/services", "services.html", { name: "services" }, {
  title: "All Services: Certificates, Licences & Legal | Tuljabhavani",
  description: `All ${services.length} services at our Worli centre: caste, income, domicile and EWS certificates, Gumasta, Udyam, PAN, passport, notary and rent agreements.`,
  schema: [crumbs([["Home", "/"], ["Services", "/services"]]), { "@context": "https://schema.org", "@type": "ItemList", itemListElement: services.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: abs(svcUrl(s)), name: s.name })) }],
});

for (const s of services) {
  const cat = site.categories[s.category];
  const related = services.filter((x) => x.category === s.category && x.slug !== s.slug).slice(0, 6);
  const waSvc = wa(`Hello ${site.name}, I need help with ${s.name}. Please tell me the documents and fee.`);
  let title = `${s.name} in Worli, Mumbai – Documents & Help | Tuljabhavani`;
  if (title.length > 65) title = `${s.name.replace(/\s*\(.*\)/, "")} in Mumbai – Documents & Help | Tuljabhavani`;
  if (title.length > 65) title = `${s.name.replace(/\s*\(.*\)/, "")} in Mumbai | Tuljabhavani`;
  let description = `${s.summary} Document checklist and help at our Worli centre. Call or WhatsApp ${site.phoneDisplay}.`;
  if (description.length > 160) description = `${s.summary} Checklist and help in Worli. Call ${site.phoneDisplay}.`;
  emit(svcUrl(s), `services/${s.slug}.html`, { name: "service", props: { s, related, waHref: waSvc } }, {
    title, description, ogType: "article", waHref: waSvc,
    schema: [
      crumbs([["Home", "/"], ["Services", "/services"], [s.name, svcUrl(s)]]),
      { "@context": "https://schema.org", "@type": "Service", name: s.name, alternateName: s.nameMr, description: s.summary, serviceType: s.name, url: abs(svcUrl(s)), provider: { "@id": BIZ_ID }, areaServed: { "@type": "City", name: "Mumbai" }, category: cat.name },
    ],
  });
}

emit("/about", "about.html", { name: "about" }, {
  title: `About Us: Seva Kendra in Worli since ${site.since} | Tuljabhavani`,
  description: `${site.name} has helped people in Worli and nearby areas with government certificates, licences and legal documents since ${site.since}. Learn how we work.`,
  schema: [crumbs([["Home", "/"], ["About", "/about"]]), business],
});

emit("/contact", "contact.html", { name: "contact" }, {
  title: "Contact & Directions, Worli, Mumbai 400018 | Tuljabhavani",
  description: `Call or WhatsApp ${site.phoneDisplay}, or visit us at Parel Shivneri CHS, Kasturba Gandhi Nagar, Worli, Mumbai 400018. Opening hours and directions.`,
  schema: [crumbs([["Home", "/"], ["Contact", "/contact"]]), business],
});

emit("/feedback", "feedback.html", { name: "feedback" }, {
  title: `Feedback & Reviews | ${site.name}, Worli`,
  description: `Tell us how we did. Leave a Google review for ${site.name} in Worli or send your feedback and suggestions to us directly on WhatsApp.`,
  schema: [crumbs([["Home", "/"], ["Feedback", "/feedback"]])],
});

emit("/privacy-policy", "privacy-policy.html", { name: "privacy" }, {
  title: `Privacy Policy | ${site.name}`,
  description: `How ${site.name} handles your personal information and documents, in line with India's Digital Personal Data Protection Act, 2023.`,
  schema: [crumbs([["Home", "/"], ["Privacy policy", "/privacy-policy"]])],
});

emit("/404", "404.html", { name: "notfound" }, {
  title: `Page not found | ${site.name}`,
  description: `This page does not exist. Search all government services at ${site.name}, Worli, or call or WhatsApp us on ${site.phoneDisplay} for help.`,
  noindex: true,
});

/* ---------------- state tables for app.js ---------------- */
const tw = R.twins();
tw.problems.forEach((p) => warnings.push(`State table skipped (${p}); that control falls back to a plain toggle.`));

/* ---------------- CSP-safe styles ---------------- */
// A few Astryx components set values in style="" (a Grid's columns, a progress bar's fill). The CSP blocks inline
// styles, so each distinct value becomes a class (s-<hash>) in the stylesheet instead.
const hoistedCss = new Map();
const hoist = (html) => html.replace(/<[a-zA-Z][^>]*\sstyle="[^"]*"[^>]*>/g, (tag) => {
  const style = unesc(tag.match(/\sstyle="([^"]*)"/)[1]);
  const cls = "s-" + sha(style, "hex").slice(0, 8);
  hoistedCss.set(cls, style);
  const t = tag.replace(/\sstyle="[^"]*"/, "");
  return /\sclass="/.test(t) ? t.replace(/\sclass="([^"]*)"/, (m, c) => ` class="${c} ${cls}"`) : t.replace(/^<([a-zA-Z][\w-]*)/, `<$1 class="${cls}"`);
});
for (const p of pages) p.body = hoist(p.body);

/* ---------------- stylesheet: keep only the rules these pages use ---------------- */
// astryx.css carries every component (~300 KB). The pages use a fraction of it, so rules whose classes appear in no
// page (and in no state table) are dropped. Theme tokens, @font-face, @keyframes and the site layer are kept whole.
const used = new Set(tw.classes);
for (const p of pages) for (const m of p.body.matchAll(/\sclass="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && used.add(c));
function purgeCss(css, keep) {
  let i = 0;
  const skipString = (q) => { let j = i + 1; while (j < css.length && css[j] !== q) { if (css[j] === "\\") j++; j++; } return j + 1; };
  const read = () => { // up to a top-level { ; or }
    let s = "";
    while (i < css.length) {
      const ch = css[i];
      if (ch === "/" && css[i + 1] === "*") { const e = css.indexOf("*/", i + 2); i = e < 0 ? css.length : e + 2; continue; }
      if (ch === '"' || ch === "'") { const j = skipString(ch); s += css.slice(i, j); i = j; continue; }
      if (ch === "{" || ch === ";" || ch === "}") return { s, t: ch };
      s += ch; i++;
    }
    return { s, t: "" };
  };
  const raw = () => { // the rest of a block whose { was consumed, returned without the closing }
    const start = i;
    for (let depth = 1; i < css.length && depth;) {
      const ch = css[i];
      if (ch === "/" && css[i + 1] === "*") { const e = css.indexOf("*/", i + 2); i = e < 0 ? css.length : e + 2; continue; }
      if (ch === '"' || ch === "'") { i = skipString(ch); continue; }
      if (ch === "{") depth++; else if (ch === "}") depth--;
      i++;
    }
    return css.slice(start, i - 1);
  };
  const topSplit = (sel) => { const out = []; let d = 0, cur = ""; for (const ch of sel) { if (ch === "(" || ch === "[") d++; else if (ch === ")" || ch === "]") d--; if (ch === "," && !d) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out; };
  const stripArgs = (sel) => { let out = "", d = 0; for (const ch of sel) { if (ch === "(" || ch === "[") { d++; continue; } if (ch === ")" || ch === "]") { d--; continue; } if (!d) out += ch; } return out; };
  const alive = (pre) => topSplit(pre).some((sel) => [...stripArgs(sel).matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].every((m) => keep.has(m[1])));
  const list = () => {
    let out = "";
    for (;;) {
      const { s, t } = read(), pre = s.trim();
      if (!t) return out;
      if (t === "}") { i++; return out; }
      i++;
      if (t === ";") { if (pre) out += pre + ";"; continue; }
      if (pre.startsWith("@")) {
        const name = pre.slice(1).split(/[\s(]/)[0].toLowerCase();
        if (/^@layer\s+site$/.test(pre)) out += pre + "{" + raw() + "}";
        else if (["media", "supports", "layer", "scope", "container"].includes(name)) { const inner = list(); if (inner.trim()) out += pre + "{" + inner + "}"; }
        else out += pre + "{" + raw() + "}";
      } else {
        const body = raw();
        if (alive(pre)) out += pre + "{" + body + "}";
      }
    }
  };
  return list();
}
const fullCss = readFileSync(join(CACHE, "render.css"), "utf8");
const layers = "@layer reset, astryx-base, astryx-theme, site;";
const hoistedText = [...hoistedCss].map(([c, st]) => `.${c}{${st}}`).join("\n");

/* ---------------- short class names ---------------- */
// StyleX names each atomic class "x" + 6–8 characters, and a page repeats them thousands of times. Each one becomes
// "x" + the shortest free name (most used first) in the pages, the stylesheet and the state tables alike.
// Real StyleX names are never shorter than 6 characters, so the short ones cannot collide with them.
const ATOMIC = /^x[a-z0-9]{5,}$/;
const freq = new Map();
for (const p of pages) for (const m of p.body.matchAll(/\sclass="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) if (ATOMIC.test(c)) freq.set(c, (freq.get(c) || 0) + 1);
for (const c of tw.classes) if (ATOMIC.test(c) && !freq.has(c)) freq.set(c, 0);
const short = new Map([...freq].sort((x, y) => y[1] - x[1]).map(([c], n) => [c, "x" + n.toString(36)]));
const rename = (c) => short.get(c) || c;
for (const p of pages) p.body = p.body.replace(/(\sclass=")([^"]*)"/g, (m, a, v) => a + v.split(/\s+/).map(rename).join(" ") + '"');
for (const t of Object.values(tw.tables)) for (const e of t.e) if (e[1]) e[1] = e[1].map((l) => l.map(rename));
const purged = purgeCss(fullCss, used).replace(/\.(x[a-z0-9]{5,})(?![\w-])/g, (m, c) => (short.has(c) ? "." + short.get(c) : m));
const css = (await transform(layers + purged + "\n" + hoistedText, { loader: "css", minify: true, logLevel: "warning" })).code;
const cssName = hashed("assets", "site", "css", css);
const nojs = (await transform(readFileSync(join(SRC, "nojs.css"), "utf8"), { loader: "css", minify: true })).code;
const nojsName = hashed("assets", "nojs", "css", nojs);
const fontFiles = Object.keys(bundle.metafile.outputs).filter((f) => /\.woff2?$/.test(f)).map((f) => join(ROOT, f));
// Preload the two weights every page uses first (body text and bold headings); the rest load on demand.
const preloadFonts = fontFiles.map((f) => basename(f)).filter((f) => /figtree-latin-(400|700)-normal/.test(f)).map((f) => `/assets/f/${f}`);

/* ---------------- script ---------------- */
const js = (await transform(readFileSync(join(SRC, "app.js"), "utf8").replace("/*TWINS*/{}", JSON.stringify(tw.tables)), { loader: "js", minify: true, target: "es2020", logLevel: "warning" })).code;
const jsName = hashed("assets", "app", "js", js);
const siteData = JSON.stringify({ name: site.name, phone: site.phoneDisplay, whatsapp: site.whatsapp, hours: site.hours.week });

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src https://www.google.com https://maps.google.com",
  "form-action 'self' https://wa.me",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "require-trusted-types-for 'script'",
  "upgrade-insecure-requests",
].join("; ");

const preloadBanner = (b) => b && bannerMeta[b.name] ? `<link rel="preload" as="image" type="image/webp" imagesrcset="${srcset(b.name)}" imagesizes="${BANNER_SIZES}" fetchpriority="high">` : "";

function page({ path, opts, body }) {
  const { title, description, schema = [], ogType = "website", noindex = false } = opts;
  const url = abs(path);
  if (title.length > 65) warnings.push(`Long title (${title.length}) on ${path}`);
  if (description.length > 165 || description.length < 70) warnings.push(`Description length ${description.length} on ${path}`);
  const html = `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#12306b">${PAGES_URL && !noindex ? '\n<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${PAGES_URL ? PAGES_URL + (path === "/" ? "/" : path) : url}">
<meta property="og:image" content="${PAGES_URL || site.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(site.name)}, ${esc(site.descriptor)}. Call or WhatsApp ${esc(site.phoneDisplay)}">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${preloadFonts.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join("\n")}
${preloadBanner(opts.preload)}
<link rel="stylesheet" href="/${cssName}">
<noscript><link rel="stylesheet" href="/${nojsName}"></noscript>
<script src="/${jsName}" defer></script>
${schema.map(ld).join("\n")}
</head>
<body>
${body}
<script type="application/json" id="site-data">${siteData.replace(/</g, "\\u003c")}</script>
</body>
</html>`;
  return rebase(html.replace(/\n\s*\n/g, "\n"));
}

/* ---------------- write ---------------- */
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const p of pages) write(p.file, page(p));
const listed = pages.filter((p) => !p.opts.noindex).map((p) => p.path);

write(cssName, css);
write(nojsName, nojs);
write(jsName, js);
for (const f of fontFiles) write(`assets/f/${basename(f)}`, readFileSync(f));
write("site.webmanifest", JSON.stringify({ name: site.name, short_name: "Tuljabhavani", start_url: `${BASE}/`, display: "browser", background_color: "#ffffff", theme_color: "#12306b", icons: [{ src: `${BASE}/icon-192.png`, sizes: "192x192", type: "image/png" }, { src: `${BASE}/icon-512.png`, sizes: "512x512", type: "image/png" }] }, null, 1));
// Pre-rendered images (og.png, icons, favicon.ico) come from tools/make-images.mjs → src/static (logo: tools/make-logo.mjs)
const STATIC = join(SRC, "static");
if (existsSync(STATIC)) {
  for (const f of readdirSync(STATIC)) if (statSync(join(STATIC, f)).isFile()) copyFileSync(join(STATIC, f), join(OUT, f));
} else {
  warnings.push("src/static missing: run `node tools/make-images.mjs` to create og.png and icons.");
}
for (const { rel, buf } of Object.values(bannerFiles)) write(rel, buf);
if (PAGES_URL) {
  copyFileSync(join(OUT, "services.html"), join(OUT, "services", "index.html")); // serves /services/
  write(".nojekyll", ""); // publish files exactly as built
}

write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `<url><loc>${abs(p)}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join("\n")}\n</urlset>\n`);
write("llms.txt", `# ${site.name}\n\n> Private government-services facilitation centre (${site.descriptor}), ${addrLine}. Phone/WhatsApp ${site.phoneDisplay}. Not a government office.\n\n## Services\n\n${services.map((s) => `- [${s.name}](${abs(svcUrl(s))}): ${s.summary}`).join("\n")}\n\n## Pages\n\n- [About](${abs("/about")})\n- [Contact and opening hours](${abs("/contact")})\n- [Privacy policy](${abs("/privacy-policy")})\n`);
// Cloudflare Pages / Netlify config
write("_headers", `/*
  Content-Security-Policy: ${CSP}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/*.png
  Cache-Control: public, max-age=2592000

/favicon.*
  Cache-Control: public, max-age=2592000
`);
write("_redirects", [
  ...services.filter((s) => s.oldSlug).map((s) => `/services/${s.oldSlug} /services/${s.slug} 301`),
  "/gallery /about 301",
  "/index.php / 301",
  "/home / 301",
].join("\n") + "\n");

const kb = (n) => (n / 1024).toFixed(1) + " KB";
console.log(`Built ${pages.length} pages → dist/  (css ${kb(css.length)} of ${kb(fullCss.length)} after purge, js ${kb(js.length)}, ${short.size} class names shortened, ${hoistedCss.size} inline styles hoisted, ${Object.keys(tw.tables).length} state tables)`);
if (warnings.length) console.log("\nTo confirm before launch:\n" + warnings.map((w) => "  • " + w).join("\n"));
