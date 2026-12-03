// Build-time entry: build.mjs bundles this file with esbuild, then calls setup(), renderPage() and twins().
// Pages are rendered to static HTML with Astryx components. No React ships to the browser.
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "../site.css";
import { renderToStaticMarkup } from "react-dom/server";
import { Theme } from "@astryxdesign/core/theme";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { themes, defaultThemeSlug, themeModes } from "../astryx-themes.js";
import { C } from "./ctx.js";
import { SkipLink, Header, Footer, Fab } from "./chrome.jsx";
import { DeskTabs, deskGroups, FaqItem, DocCheck } from "./blocks.jsx";
import * as P from "./pages.jsx";

const theme = themes[defaultThemeSlug];
const mode = themeModes?.[defaultThemeSlug] ?? "light";
const inTheme = (node) => renderToStaticMarkup(<Theme theme={theme} mode={mode}>{node}</Theme>);

export function setup(ctx) { Object.assign(C, ctx); }

const PAGES = { home: P.Home, services: P.Services, service: P.Service, about: P.About, contact: P.Contact, feedback: P.Feedback, privacy: P.Privacy, notfound: P.NotFound };

/** One page body (everything inside <body>), rendered as a single tree so generated ids never repeat. */
export function renderPage(name, props = {}, { path, waHref } = {}) {
  const Body = PAGES[name];
  return inTheme(
    <>
      <SkipLink />
      <Header path={path} />
      <main id="main"><Body {...props} /></main>
      <Footer />
      <Fab waHref={waHref} />
    </>,
  );
}

/* ---------- state tables ("twins") ----------
   Astryx (StyleX) shows state by swapping atomic classes, which needs React in the browser. Instead, each stateful
   part is rendered here once per state; the differences (classes and attributes, element by element) go into a
   small table that app.js applies. A state is only recorded when every state has the same elements, so the table
   can never point at the wrong node. */
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function elements(html) {
  const out = [];
  let depth = 0;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=/>]+(?:="[^"]*")?)*)\s*(\/?)>/g)) {
    const [, close, tag, rawAttrs, selfClose] = m;
    if (close) { depth--; continue; }
    const attrs = {};
    for (const a of rawAttrs.matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)) attrs[a[1]] = unesc(a[2] ?? "");
    out.push({ tag, attrs, depth });
    if (!selfClose && !VOID.has(tag.toLowerCase())) depth++;
  }
  return out;
}
/** The subtree (root + descendants, document order) of the first element that `match` accepts. */
function subtree(html, match) {
  const els = elements(html);
  const i = els.findIndex(match);
  if (i < 0) return null;
  const d = els[i].depth, list = [els[i]];
  for (let k = i + 1; k < els.length && els[k].depth > d; k++) list.push(els[k]);
  return list;
}
const SKIP = new Set(["style", "id", "for", "aria-controls", "aria-labelledby", "aria-describedby"]);
function table(states, problems, kind) {
  const n = states[0].length;
  if (states.some((s) => s.length !== n || s.some((e, i) => e.tag !== states[0][i].tag))) { problems.push(`${kind}: states differ in shape`); return null; }
  const e = [];
  for (let i = 0; i < n; i++) {
    const per = states.map((s) => s[i].attrs);
    const sets = per.map((a) => new Set((a.class || "").split(/\s+/).filter(Boolean)));
    const common = [...sets[0]].filter((c) => sets.every((s) => s.has(c)));
    const extras = sets.map((s) => [...s].filter((c) => !common.includes(c)));
    const cls = extras.some((x) => x.length) ? extras : 0;
    const attrs = {};
    for (const k of new Set(per.flatMap(Object.keys))) {
      if (k === "class" || SKIP.has(k)) continue;
      const vals = per.map((a) => (k in a ? a[k] : null));
      if (vals.some((v) => v !== vals[0])) attrs[k] = vals;
    }
    if (cls || Object.keys(attrs).length) e.push([i, cls, attrs]);
  }
  return { n, e };
}

/** Every state table app.js needs, plus the set of classes they can add (so the CSS purge keeps them). */
export function twins() {
  const problems = [], T = {};
  const add = (kind, nodes, match) => {
    const states = nodes.map((nd) => subtree(inTheme(nd), match));
    if (states.some((s) => !s)) { problems.push(`${kind}: root not found`); return; }
    const t = table(states, problems, kind);
    if (t) T[kind] = t;
  };
  const byAttr = (a) => (e) => a in e.attrs;
  const byClass = (c) => (e) => (e.attrs.class || "").split(" ").includes(c);

  // FAQ question: closed, open (inside a group, as on the page)
  add("faq", [[], ["t"]].map((v) => (
    <CollapsibleGroup type="multiple" hasDividers defaultValue={v}><FaqItem q="Q" a="A" value="t" /></CollapsibleGroup>
  )), byClass("astryx-collapsible"));
  // checklist row: unticked, ticked
  add("check", [false, true].map((v) => <DocCheck label="Doc" i={0} value={v} />), byClass("astryx-checkbox-input"));
  // larger-text toggle: off, on
  add("textsize", [false, true].map((v) => <ToggleButton label="Larger text" isPressed={v} data-textsize className="tje-textsize">A+</ToggleButton>), byAttr("data-textsize"));
  // open/closed dot: unknown, open, closed
  add("status", ["neutral", "success", "warning"].map((v) => <StatusDot variant={v} label="Opening hours" />), (e) => e.depth === 1);
  // category strip: one state per selected category
  const groups = deskGroups();
  add("tabs", groups.map((g) => <DeskTabs groups={groups} value={g.key} />), byAttr("data-desk-tabs"));

  const classes = new Set();
  for (const t of Object.values(T)) for (const [, cls] of t.e) if (cls) cls.flat().forEach((c) => classes.add(c));
  return { tables: T, classes: [...classes], problems };
}
