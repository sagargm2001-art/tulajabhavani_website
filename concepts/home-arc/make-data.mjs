// Builds data.js for the home-page arc concepts from the main site's data (src/data/*.json).
// Run from the repo root:  node concepts/home-arc/make-data.mjs
// data.js is a plain script (window.MATOSHREE = …) so the concept pages also open straight from disk (file://).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const services = JSON.parse(readFileSync(join(ROOT, "src/data/services.json"), "utf8"));
const site = JSON.parse(readFileSync(join(ROOT, "src/data/site.json"), "utf8"));

// TODO before launch: Matoshree Enterprises' own phone and WhatsApp numbers.
// These are the reference site's numbers, kept only so the WhatsApp and Call buttons can be tried out.
const brand = {
  name: "Matoshree Enterprises",
  nameMr: "मातोश्री एंटरप्रायझेस",
  phoneDisplay: site.phoneDisplay,
  phoneE164: site.phoneE164,
  whatsapp: site.whatsapp,
  servicesBase: "/services/",
};

// Wheel labels. `label` is used on the left wheel (wide screens), `short` on the phone dial.
const LABEL = {
  "inspector-general-of-registration-igr": "IGR Registration & Stamp Duty",
};
const SHORT = {
  "senior-citizen-certificate": "Senior Citizen",
  "caste-certificate-document": "Caste Certificate",
  "caste-validity-certificate": "Caste Validity",
  "non-creamy-layer-certificate": "Non-Creamy Layer",
  "ews-certificate-document": "EWS Certificate",
  "income-certificate-document-education": "Income · Education",
  "income-certificate-document-medical": "Income · Medical",
  "domicile-certificate-document": "Domicile",
  "residence-certificate": "Residence",
  "heirship-certificate": "Heirship",
  "digital-life-certificate": "Life Certificate",
  "gumasta-license": "Gumasta / Shop Act",
  "udyam-registration-msme": "Udyam (MSME)",
  "mcgm-license-renewal": "MCGM Renewal",
  "digital-signature-certificate": "Digital Signature",
  "gazette-name-change": "Gazette Name Change",
  "marriage-registration": "Marriage Registration",
  "notary": "Notary",
  "agreement-registration": "Agreement Registration",
  "leave-and-license-agreement": "Rent Agreement",
  "inspector-general-of-registration-igr": "IGR & Stamp Duty",
  "deemed-conveyance": "Deemed Conveyance",
  "property-card": "Property Card",
  "collector-land-noc-service": "Collector NOC",
  "pan-card": "PAN Card",
  "passport-application": "Passport",
  "rto-services": "RTO Services",
  "insurance-service": "Insurance",
  "government-scheme-services": "Govt Schemes",
};

// "Aadhaar Card (mandatory ID proof)" → "Aadhaar Card": the card has room for names, not notes.
const cleanDoc = (d) => d.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").replace(/[.;:,]$/, "").trim();

const out = {
  brand,
  categories: Object.fromEntries(Object.entries(site.categories).map(([k, c]) => [k, { name: c.name, mr: c.nameMr }])),
  catIcon: { cert: "doc", biz: "store", legal: "scale", id: "idcard", other: "shield" },
  services: services.map((s) => {
    if (!SHORT[s.slug]) throw new Error(`No short label for ${s.slug}`);
    return {
      slug: s.slug,
      name: s.name,
      label: LABEL[s.slug] || s.name,
      short: SHORT[s.slug],
      mr: s.nameMr,
      cat: s.category,
      summary: s.summary,
      docs: s.documents.map(cleanDoc).filter(Boolean),
      fee: s.fee,
      time: s.processingTime,
      popular: !!s.popular,
    };
  }),
  // Icons as [tag, attributes] lists so arc.js can draw them with createElementNS (no innerHTML).
  icons: {
    doc: [["path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }], ["path", { d: "M14 2v6h6M8 13h8M8 17h5" }]],
    store: [["path", { d: "M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6" }]],
    scale: [["path", { d: "M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0zM8 21h8" }]],
    idcard: [["rect", { x: 3, y: 5, width: 18, height: 14, rx: 2 }], ["circle", { cx: 9, cy: 11, r: 2 }], ["path", { d: "M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M14 10h4M14 13h3" }]],
    shield: [["path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }], ["path", { d: "m9 12 2 2 4-4" }]],
    phone: [["path", { d: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" }]],
    arrow: [["path", { d: "M5 12h14M13 6l6 6-6 6" }]],
    up: [["path", { d: "m6 15 6-6 6 6" }]],
    down: [["path", { d: "m6 9 6 6 6-6" }]],
    left: [["path", { d: "m15 6-6 6 6 6" }]],
    right: [["path", { d: "m9 6 6 6-6 6" }]],
    check: [["path", { d: "M20 6 9 17l-5-5" }]],
    clock: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 7v5l3 2" }]],
    lang: [["path", { d: "M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c-1 4-4 7-6 8M13 21l4-10 4 10M14.5 17.5h5" }]],
    list: [["path", { d: "M9 6h11M9 12h11M9 18h11" }], ["path", { d: "m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2" }]],
    play: [["path", { d: "M8 5v14l11-7z", fill: "currentColor", stroke: "none" }]],
    pause: [["path", { d: "M8 5h3v14H8zM13 5h3v14h-3z", fill: "currentColor", stroke: "none" }]],
    whatsapp: [["path", { fill: "currentColor", stroke: "none", d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" }]],
  },
};

const js = `// Generated by make-data.mjs from src/data/*.json. Do not edit by hand.\nwindow.MATOSHREE = ${JSON.stringify(out, null, 1)};\n`;
writeFileSync(join(HERE, "data.js"), js);
console.log(`data.js: ${out.services.length} services, ${(js.length / 1024).toFixed(1)} KB`);
