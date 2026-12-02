// The Seva Line: geometry, validation and route planning for the /seva-line transit map.
// Pure functions, no dependencies. Used by build.mjs (page) and tools/make-sevaline-og.mjs (share image).

const r1 = (n) => Math.round(n * 10) / 10;
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Distance from p to segment ab, and how far along the polyline the projection lands.
function project(pts, p) {
  let best = { d: Infinity, at: 0 }, run = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = dist(a, b);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L)));
    const q = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    const d = dist(p, q);
    if (d < best.d) best = { d, at: run + t * L };
    run += L;
  }
  return best;
}

// The part of a polyline between two distances along it (keeps the bend points in between).
function slice(pts, from, to) {
  const out = [];
  let run = 0;
  const at = (s) => {
    let r = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const L = dist(pts[i], pts[i + 1]);
      if (s <= r + L + 1e-6) { const t = (s - r) / L; return [r1(pts[i][0] + t * (pts[i + 1][0] - pts[i][0])), r1(pts[i][1] + t * (pts[i + 1][1] - pts[i][1]))]; }
      r += L;
    }
    return pts[pts.length - 1];
  };
  out.push(at(from));
  for (let i = 1; i < pts.length - 1; i++) {
    run += dist(pts[i - 1], pts[i]);
    if (run > from + 0.5 && run < to - 0.5) out.push(pts[i]);
  }
  out.push(at(to));
  return out;
}

// SVG path through points with rounded bends (radius r), straight where points are collinear.
export function roundedPath(pts, r = 26) {
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = dist(a, p), l2 = dist(p, b);
    const cross = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
    if (Math.abs(cross) < 1e-6 || !l1 || !l2) { d += ` L${r1(p[0])} ${r1(p[1])}`; continue; }
    const k = Math.min(r, l1 / 2, l2 / 2);
    const s = [p[0] - ((p[0] - a[0]) / l1) * k, p[1] - ((p[1] - a[1]) / l1) * k];
    const e = [p[0] + ((b[0] - p[0]) / l2) * k, p[1] + ((b[1] - p[1]) / l2) * k];
    d += ` L${r1(s[0])} ${r1(s[1])} Q${r1(p[0])} ${r1(p[1])} ${r1(e[0])} ${r1(e[1])}`;
  }
  const z = pts[pts.length - 1];
  return d + ` L${r1(z[0])} ${r1(z[1])}`;
}

// Checks the data and builds the network: nodes (hub + stations), the lines each station lies on,
// edges between neighbouring nodes on each line, and each line's node order (for the strip map).
export function buildNetwork(data, services) {
  const errors = [];
  const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
  const lines = Object.fromEntries(data.lines.map((l) => [l.id, l]));
  const seen = new Set();
  for (const st of data.stations) {
    if (!bySlug[st.slug]) errors.push(`Seva Line: unknown service slug "${st.slug}"`);
    if (seen.has(st.slug)) errors.push(`Seva Line: "${st.slug}" is on the map twice`);
    seen.add(st.slug);
  }
  for (const s of services) if (!seen.has(s.slug)) errors.push(`Seva Line: service "${s.slug}" is missing from the map`);
  const hub = { id: "hub", x: data.hub.x, y: data.hub.y };
  const nodes = { hub: { ...hub, lines: [] } };
  for (const st of data.stations) {
    const svc = bySlug[st.slug];
    if (!svc) continue;
    const home = svc.category;
    if (!lines[home]) { errors.push(`Seva Line: no line for category "${home}"`); continue; }
    nodes[st.slug] = { id: st.slug, x: st.x, y: st.y, home, lines: [] };
  }
  const order = {};
  const edges = new Map();
  for (const l of data.lines) {
    const onLine = [];
    for (const n of Object.values(nodes)) {
      const pr = project(l.path, [n.x, n.y]);
      if (pr.d < 1.5) { n.lines.push(l.id); onLine.push({ id: n.id, at: pr.at }); }
    }
    if (!onLine.some((o) => o.id === "hub")) errors.push(`Seva Line: ${l.name} does not pass the hub`);
    onLine.sort((a, b) => a.at - b.at);
    order[l.id] = onLine.map((o) => o.id);
    for (let i = 0; i < onLine.length - 1; i++) {
      const a = onLine[i], b = onLine[i + 1];
      const key = [a.id, b.id].sort().join("|");
      const pts = slice(l.path, a.at, b.at);
      if (edges.has(key)) edges.get(key).lines.push(l.id);
      else edges.set(key, { a: a.id, b: b.id, lines: [l.id], pts, len: b.at - a.at });
    }
  }
  for (const n of Object.values(nodes)) {
    if (n.id !== "hub" && !n.lines.includes(n.home)) errors.push(`Seva Line: "${n.id}" at ${n.x},${n.y} is not on its own line (${n.home})`);
    n.interchange = n.id !== "hub" && n.lines.length > 1;
  }
  hub.lines = nodes.hub.lines;
  for (const r of data.routes) for (const s of r.stops) if (!nodes[s]) errors.push(`Seva Line: route "${r.id}" has unknown stop "${s}"`);
  if (errors.length) throw new Error(errors.join("\n"));
  return { nodes, edges: [...edges.values()], order, lines };
}

// Shortest path between two nodes (Dijkstra on ~30 nodes), as a list of oriented edges.
function shortest(net, from, to) {
  const dists = { [from]: 0 }, prev = {}, done = new Set();
  while (true) {
    let u = null;
    for (const [k, v] of Object.entries(dists)) if (!done.has(k) && (u === null || v < dists[u])) u = k;
    if (u === null || u === to) break;
    done.add(u);
    for (const e of net.edges) {
      if (e.a !== u && e.b !== u) continue;
      const v = e.a === u ? e.b : e.a, nd = dists[u] + e.len;
      if (dists[v] === undefined || nd < dists[v]) { dists[v] = nd; prev[v] = { u, e }; }
    }
  }
  const path = [];
  for (let v = to; v !== from; v = prev[v].u) {
    const { u, e } = prev[v];
    path.unshift({ from: u, to: v, lines: e.lines, pts: e.a === u ? e.pts : [...e.pts].reverse() });
  }
  return path;
}

// Plans a route through its stops. Consecutive stretches that can stay on one line form a "run";
// a change is needed where the next stretch shares no line with the current run.
// Returns the steps (stops and changes, in order), the coloured legs to draw, and the full polyline.
export function planRoute(net, stops) {
  const runs = [], steps = [], all = [];
  const add = (pts) => { for (const p of pts) { const z = all[all.length - 1]; if (!z || z[0] !== p[0] || z[1] !== p[1]) all.push(p); } };
  for (let i = 0; i < stops.length; i++) {
    if (i > 0) {
      for (const e of shortest(net, stops[i - 1], stops[i])) {
        const run = runs[runs.length - 1];
        const keep = run ? run.set.filter((l) => e.lines.includes(l)) : [];
        if (run && keep.length) { run.set = keep; run.pts.push(...e.pts.slice(1)); run.end = e.to; }
        else {
          if (run) steps.push({ type: "change", at: e.from, run: runs.length });
          runs.push({ set: [...e.lines], pts: [...e.pts], end: e.to });
        }
        add(e.pts);
      }
    }
    steps.push({ type: "stop", at: stops[i], run: Math.max(0, runs.length - 1) });
  }
  // Pick each run's line: the home line of where it ends if possible, else the first shared one.
  for (const r of runs) { const home = net.nodes[r.end]?.home; r.line = r.set.includes(home) ? home : r.set[0]; }
  const lineOf = (k) => (runs[k] ? runs[k].line : net.nodes[stops[0]].home);
  for (const s of steps) s.line = lineOf(s.run);
  if (steps[0]) steps[0].line = lineOf(0);
  return { steps, legs: runs.map((r) => ({ line: r.line, pts: r.pts })), pts: all };
}
// Splits a label into at most two lines near the middle.
export function wrap(text, max = 13) {
  if (text.length <= max || !text.includes(" ")) return [text];
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return [text.slice(0, best), text.slice(best + 1)];
}

/* ---------------- drawing ---------------- */
const EN = 14, MR = 12.5, LH_EN = 15.5, LH_MR = 15;

// Text block for a station label. Positions follow transit-map habits: beside the dot, never on the line.
function label(x, y, side, en, mr, esc) {
  const lines = wrap(en, 13);
  const h = lines.length * LH_EN + LH_MR;
  const pos = {
    n: [x, y - 13 - h, "middle"], s: [x, y + 15, "middle"],
    e: [x + 15, y - h / 2, "start"], w: [x - 15, y - h / 2, "start"],
    ne: [x + 11, y - 10 - h, "start"], nw: [x - 11, y - 10 - h, "end"],
    se: [x + 11, y + 9, "start"], sw: [x - 11, y + 9, "end"],
  }[side] || [x, y + 15, "middle"];
  const anchor = side === "w" ? "end" : pos[2];
  const tx = Math.round(pos[0]);
  let ty = pos[1] + 12;
  const spans = lines.map((t, i) => `<tspan x="${tx}" ${i ? `dy="${LH_EN}"` : `y="${r1(ty)}"`}>${esc(t)}</tspan>`).join("");
  return `<text class="sl-lbl" x="${tx}" y="${r1(ty)}" text-anchor="${anchor}">${spans}<tspan class="sl-mr" x="${tx}" dy="${LH_MR}" lang="mr">${esc(mr)}</tspan></text>`;
}

// Two strokes side by side where lines share track (like parallel tracks on a real map).
function sharedTrack(e, lines) {
  const [a, b] = [e.pts[0], e.pts[e.pts.length - 1]];
  const L = dist(a, b), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, off = 4.6;
  return e.lines.map((id, i) => {
    const k = (i - (e.lines.length - 1) / 2) * off * 2;
    const p = e.pts.map(([x, y]) => [x + nx * k, y + ny * k]);
    return `<path class="sl-line sl-sh" data-line="${id}" d="${roundedPath(p)}" stroke="${lines[id].color}"/>`;
  }).join("");
}

// One local-train coach, 24 long, drawn around (0,0) and pointing right (+x).
const coach = (front) => `<g class="sl-coach">${front
  ? `<path d="M-12 -6h17a7 6 0 0 1 7 6a7 6 0 0 1 -7 6h-17z" fill="#fff7e6" stroke="#12306b" stroke-width="1.6"/><path d="M6 -4.2a5 4.2 0 0 1 4.4 4.2h-4.4z" fill="#12306b"/>`
  : `<rect x="-12" y="-6" width="24" height="12" rx="3" fill="#fff7e6" stroke="#12306b" stroke-width="1.6"/>`}<rect x="-12" y="2.4" width="${front ? 22 : 24}" height="2.4" fill="#ea6a12"/><rect x="-8.5" y="-3.6" width="4" height="3.6" rx=".8" fill="#12306b"/><rect x="-2" y="-3.6" width="4" height="3.6" rx=".8" fill="#12306b"/>${front ? "" : `<rect x="4.5" y="-3.6" width="4" height="3.6" rx=".8" fill="#12306b"/>`}</g>`;

// The parked train: three coaches on the platform just east of the hub.
export function trainSvg(x = 677, y = 370) {
  return `<g class="sl-train" aria-hidden="true">${[0, 1, 2].map((i) => `<g transform="translate(${x - i * 26} ${y})">${coach(i === 0)}</g>`).join("")}</g>`;
}

// The full map: lines, shared tracks, stations (real links), the hub, a legend and the parked train.
export function mapSvg(data, net, services, esc) {
  const { w, h } = data.view;
  const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
  const L = net.lines;
  const base = data.lines.map((l) => `<path class="sl-line" data-line="${l.id}" d="${roundedPath(l.path)}" stroke="${l.color}"/>`).join("");
  const shared = net.edges.filter((e) => e.lines.length > 1).map((e) => sharedTrack(e, L)).join("");
  const stations = data.stations.map((st) => {
    const n = net.nodes[st.slug], s = bySlug[st.slug], line = L[n.home];
    const dot = n.interchange
      ? `<rect class="sl-dot sl-ix" x="${st.x - 9}" y="${st.y - 9}" width="18" height="18" rx="9" fill="#fff" stroke="#0f1f3d" stroke-width="3.5"/>`
      : `<circle class="sl-dot" cx="${st.x}" cy="${st.y}" r="6.5" fill="#fff" stroke="${line.color}" stroke-width="3.6"/>`;
    const also = n.lines.filter((l) => l !== n.home).map((l) => L[l].name);
    return `<a class="sl-st" href="/services/${st.slug}" data-slug="${st.slug}" data-line="${n.home}" aria-label="${esc(`${s.name}, ${line.name}${also.length ? `, change here for the ${also.join(" and ")}` : ""}`)}"><circle class="sl-hit" cx="${st.x}" cy="${st.y}" r="20" fill="transparent"/>${dot}${label(st.x, st.y, st.side, st.label || s.name, st.labelMr || s.nameMr, esc)}</a>`;
  }).join("");
  const hb = data.hub;
  const hub = `<g class="sl-hub"><circle class="sl-pulse" cx="${hb.x}" cy="${hb.y}" r="25" fill="none" stroke="#ea6a12" stroke-width="3"/><circle cx="${hb.x}" cy="${hb.y}" r="25" fill="#fff" stroke="#0f1f3d" stroke-width="6"/><path d="M${hb.x} ${hb.y + 11}c-5-6-9-10-9-15a9 9 0 0 1 18 0c0 5-4 9-9 15z" fill="#ea6a12"/><circle cx="${hb.x}" cy="${hb.y - 4}" r="3.4" fill="#fff"/>
<text class="sl-hub-t" x="${hb.x - 32}" y="${hb.y + 40}" text-anchor="end">${esc(hb.name)}</text><text class="sl-hub-s" x="${hb.x - 32}" y="${hb.y + 58}" text-anchor="end">Worli · You are here</text></g>`;
  const legend = `<g class="sl-legend" aria-hidden="true" transform="translate(842 34)"><text class="sl-legend-t" x="0" y="0">Lines · लाईन</text>${data.lines.map((l, i) => `<g transform="translate(0 ${22 + i * 27})"><rect x="0" y="-6" width="34" height="9" rx="4.5" fill="${l.color}"/><text class="sl-legend-l" x="44" y="3">${esc(l.name)} <tspan class="sl-mr" lang="mr">${esc(l.nameMr)}</tspan></text></g>`).join("")}</g>`;
  const cart = `<g class="sl-cart" aria-hidden="true" transform="translate(30 584)"><rect width="336" height="110" rx="16" fill="#0b1f4a"/><rect x="22" y="16" width="28" height="4" rx="2" fill="#ff9933"/><rect x="54" y="16" width="28" height="4" rx="2" fill="#fff"/><rect x="86" y="16" width="28" height="4" rx="2" fill="#138808"/>
<text class="sl-cart-t" x="22" y="46">SEVA LINE</text><text class="sl-cart-mr" x="22" y="72" lang="mr">सेवा लाईन</text><text class="sl-cart-s" x="22" y="94">${services.length} services · ${data.lines.length} lines · 1 junction</text>
<g transform="translate(286 50) scale(1.25)">${[0, 1].map((i) => `<g transform="translate(${-i * 26} 0)">${coach(i === 0)}</g>`).join("")}</g></g>`;
  return `<svg class="sl-map" viewBox="0 0 ${w} ${h}" role="group" aria-labelledby="sl-map-t"><title id="sl-map-t">Seva Line route map: ${services.length} services as stations on five lines meeting at Tuljabhavani Junction, Worli</title>
<g class="sl-lines" aria-hidden="true">${base}${shared}</g><g class="sl-route" aria-hidden="true"></g>${legend}${cart}
<g class="sl-stations">${stations}</g>${hub}${trainSvg()}</svg>`;
}