// Seva Line (/seva-line): station boards, the animated train and the journey planner.
// Progressive enhancement only: the map, strips and itineraries are all plain HTML/SVG links without this file.
// No innerHTML anywhere (strict CSP with Trusted Types): text goes in with textContent, SVG with createElementNS.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const D = JSON.parse(($("#sl-data") || {}).textContent || "null");
  if (!D) return;
  const NS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wa = (t) => `https://wa.me/${D.wa}?text=${encodeURIComponent(t)}`;
  const svg = $(".sl-map");
  const status = $("[data-status]");
  $$("[data-js]").forEach((el) => { el.hidden = false; });
  const tripsBox = $(".sl-trips");
  if (tripsBox) tripsBox.classList.add("js");

  /* ---------- station board (the yellow nameboard) ---------- */
  const board = $("#sl-board");
  const slot = (k) => $(`[data-slot="${k}"]`, board);
  let opener = null;
  const openBoard = (slug, from) => {
    const s = D.st[slug];
    if (!s || !board || typeof board.showModal !== "function") return false;
    const line = D.lines[s.l];
    board.dataset.line = s.l;
    slot("line").textContent = line.n;
    slot("mr").textContent = s.mr;
    slot("name").textContent = s.n;
    slot("plat").textContent = `Platform: ${line.n} · ${s.c} documents`;
    slot("docs").replaceChildren(...s.d.map((t) => { const li = document.createElement("li"); li.textContent = t; return li; }));
    slot("more").textContent = s.c > s.d.length ? `+ ${s.c - s.d.length} more on the full checklist` : "";
    slot("wa").href = wa(`Hello ${D.name}, I need help with ${s.n}. Please tell me the documents and fee.`);
    slot("go").href = from.getAttribute("href");
    slot("name").style.viewTransitionName = "";
    opener = from;
    board.showModal();
    return true;
  };
  if (board) {
    board.addEventListener("close", () => { if (opener && opener.isConnected) opener.focus(); });
    $("[data-close]", board).addEventListener("click", () => board.close());
    board.addEventListener("click", (e) => { if (e.target === board) board.close(); });
    // Going on to the service page: the board's name morphs into that page's heading (where supported).
    slot("go").addEventListener("click", () => { if (!reduce) slot("name").style.viewTransitionName = "svc-title"; });
    window.addEventListener("pageshow", () => { slot("name").style.viewTransitionName = ""; });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-slug]");
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (openBoard(a.dataset.slug, a)) e.preventDefault();
  });

  /* ---------- geometry (same rounded bends as the build) ---------- */
  const r1 = (n) => Math.round(n * 10) / 10;
  const rounded = (pts, r = 26) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
      const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const cross = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
      if (Math.abs(cross) < 1e-6 || !l1 || !l2) { d += ` L${p[0]} ${p[1]}`; continue; }
      const k = Math.min(r, l1 / 2, l2 / 2);
      d += ` L${r1(p[0] - ((p[0] - a[0]) / l1) * k)} ${r1(p[1] - ((p[1] - a[1]) / l1) * k)} Q${p[0]} ${p[1]} ${r1(p[0] + ((b[0] - p[0]) / l2) * k)} ${r1(p[1] + ((b[1] - p[1]) / l2) * k)}`;
    }
    const z = pts[pts.length - 1];
    return d + ` L${z[0]} ${z[1]}`;
  };
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  /* ---------- the train ---------- */
  // A ride moves the front coach along `path`; the other two follow 26 units behind, each turned to the track.
  const train = svg && $(".sl-train", svg);
  const coaches = train ? Array.from(train.children) : [];
  let ride = null, raf = 0, onScreen = false;
  const pointAt = (path, len, d) => {
    if (d >= 0) return path.getPointAtLength(Math.min(d, len));
    const a = path.getPointAtLength(0), b = path.getPointAtLength(Math.min(2, len)), L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: a.x + ((b.x - a.x) / L) * d, y: a.y + ((b.y - a.y) / L) * d };
  };
  const place = (path, len, d) => coaches.forEach((g, i) => {
    const dd = d - i * 26, p = pointAt(path, len, dd), q = pointAt(path, len, dd - 1.5), q2 = pointAt(path, len, dd + 1.5);
    const ang = (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI;
    g.setAttribute("transform", `translate(${r1(p.x)} ${r1(p.y)}) rotate(${r1(ang)})`);
  });
  const tick = (now) => {
    raf = 0;
    if (!ride || !onScreen || document.hidden) return;
    const dt = Math.min(50, ride.last ? now - ride.last : 16);
    ride.last = now;
    if (ride.wait > 0) ride.wait -= dt;
    else {
      const next = ride.stops[ride.si], prev = ride.si ? ride.stops[ride.si - 1] : 0;
      const near = Math.min(next === undefined ? ride.len - ride.d : next - ride.d, ride.d - prev + 30);
      ride.d += (ride.speed * dt / 1000) * Math.max(0.28, Math.min(1, near / 70));
      if (next !== undefined && ride.d >= next) { ride.d = next; ride.wait = ride.dwell; if (ride.onStop) ride.onStop(ride.si); ride.si++; }
      if (ride.d >= ride.len) { ride.d = ride.len; place(ride.path, ride.len, ride.d); const done = ride.done; ride = null; if (done) done(); return; }
    }
    place(ride.path, ride.len, ride.d);
    raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && ride && onScreen && !document.hidden) raf = requestAnimationFrame(tick); };
  const startRide = (r) => { ride = { d: 0, si: 0, wait: 0, last: 0, speed: 150, dwell: 900, stops: [], ...r, len: r.path.getTotalLength() }; place(ride.path, ride.len, 0); kick(); };
  document.addEventListener("visibilitychange", kick);

  /* ---------- map: lines draw themselves, stations ripple out from the junction, the train sets off ---------- */
  const base = svg ? $$(".sl-lines .sl-line:not(.sl-sh)", svg) : [];
  const tour = ["cert", "biz", "legal", "id", "other"];
  let tourAt = 0, routing = null, drawn = false;
  const show = (on) => { if (train) train.classList.toggle("off", !on); };
  const idle = () => {
    if (routing || reduce || !train) return;
    const path = base.find((p) => p.dataset.line === tour[tourAt % tour.length]);
    tourAt++;
    show(true);
    startRide({ path, speed: 170, done: () => { show(false); setTimeout(() => { if (!routing) idle(); }, 450); } });
  };
  if (svg) {
    const hub = D.hub;
    if (!reduce) {
      $$(".sl-line", svg).forEach((p, i) => { p.style.setProperty("--len", Math.ceil(p.getTotalLength()) + 1); p.style.setProperty("--d", (i % 5) * 0.12 + "s"); });
      $$(".sl-st", svg).forEach((a) => { const s = D.st[a.dataset.slug]; a.style.setProperty("--sd", (Math.hypot(s.x - hub.x, s.y - hub.y) / 900).toFixed(2) + "s"); });
      svg.classList.add("anim");
      show(false);
    }
    new IntersectionObserver(([en]) => {
      onScreen = en.isIntersecting;
      if (onScreen && !drawn) {
        drawn = true;
        svg.classList.add("drawn");
        if (!reduce) setTimeout(() => { if (routing) return; idle(); }, 1700);
      }
      kick();
    }, { threshold: 0.2 }).observe(svg);
  }

  /* ---------- journey planner ---------- */
  const events = $$(".sl-event");
  const trips = $$(".sl-trip");
  const empty = $(".sl-trip-empty");
  const ticker = $("[data-ticker]");
  const mapShown = () => svg && svg.getBoundingClientRect().width > 0;
  let hopToken = 0;

  // Phones: a little train hops down a list (a line strip, or the itinerary), row by row.
  const hopTpl = $("#sl-hop");
  const hop = (list, rows, { loop = false, dwell = 900, onRow } = {}) => {
    const token = ++hopToken;
    $$(".sl-hop").forEach((h) => h.remove());
    if (reduce || !hopTpl || !rows.length) { rows.forEach((r, i) => onRow && onRow(i)); return; }
    const t = hopTpl.content.firstElementChild.cloneNode(true);
    list.appendChild(t);
    let i = 0;
    const step = () => {
      if (token !== hopToken) return;
      if (document.hidden || list.getBoundingClientRect().height === 0) { setTimeout(step, 600); return; }
      const r = rows[i];
      t.style.transform = `translateY(${r.offsetTop + r.offsetHeight / 2 - 38}px)`;
      if (onRow) onRow(i);
      i++;
      if (i < rows.length) setTimeout(step, dwell);
      else if (loop) { i = 0; setTimeout(step, dwell * 2); }
    };
    step();
  };

  const choose = (id, user) => {
    const r = D.routes[id];
    if (!r) return;
    routing = id;
    events.forEach((a) => (a.dataset.route === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    trips.forEach((t) => t.classList.toggle("on", t.dataset.route === id));
    if (empty) empty.hidden = true;
    const trip = trips.find((t) => t.dataset.route === id);
    const steps = trip ? $$(".sl-step", trip) : [];
    const name = trip ? trip.querySelector("h3").firstChild.textContent.trim() : id;
    const changes = trip ? $$(".sl-change", trip).length : 0;
    if (status) status.textContent = `Route planned: ${name}. ${r.stops.length} stops${changes ? `, ${changes} change${changes > 1 ? "s" : ""}` : ""}.`;
    const mark = (i) => steps.forEach((s, k) => { s.classList.toggle("here", k === i); s.classList.toggle("done", k < i); });
    if (mapShown()) {
      drawRoute(r, name, mark);
      if (user) $(".sl-card").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    } else if (trip) {
      if (user) trip.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      hop($(".sl-steps", trip), steps, { onRow: mark });
    }
  };

  // Desktop: dim the network, draw the route in its line colours, and run the train along it stop by stop.
  const drawRoute = (r, name, mark) => {
    const g = $(".sl-route", svg);
    g.replaceChildren();
    const all = [];
    r.legs.forEach((leg) => {
      g.appendChild(el("path", { class: "sl-case", d: rounded(leg.p) }));
      all.push(...(all.length ? leg.p.slice(1) : leg.p));
    });
    r.legs.forEach((leg) => g.appendChild(el("path", { class: "sl-leg", d: rounded(leg.p), stroke: D.lines[leg.l].c })));
    const path = el("path", { class: "sl-run", d: rounded(all) });
    g.appendChild(path);
    svg.classList.add("routing");
    $$(".sl-st", svg).forEach((a) => a.classList.toggle("on", r.stops.includes(a.dataset.slug)));
    // where each stop falls along the ride (searching forward, since a route can double back)
    const len = path.getTotalLength(), stops = [];
    let from = 0;
    r.stops.forEach((slug) => {
      const s = D.st[slug];
      let best = from, bd = Infinity;
      for (let d = from; d <= len; d += 3) { const p = path.getPointAtLength(d), dd = Math.hypot(p.x - s.x, p.y - s.y); if (dd < bd) { bd = dd; best = d; } if (bd < 2 && dd > 30) break; }
      stops.push(best);
      from = best;
    });
    const say = (i) => {
      mark(i);
      if (ticker) { ticker.hidden = false; $("[data-t-name]", ticker).textContent = name; $("[data-t-stop]", ticker).textContent = `Stop ${i + 1} of ${stops.length}: ${D.st[r.stops[i]].n}`; }
    };
    if (reduce) { stops.forEach((_, i) => say(i)); place(path, len, len); show(true); return; }
    show(true);
    startRide({ path, stops, speed: 190, dwell: 1100, onStop: say, done: () => { if (ticker) $("[data-t-stop]", ticker).textContent = `Arrived. ${stops.length} stops, see the papers below.`; } });
  };

  events.forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    history.replaceState(null, "", "#route=" + a.dataset.route);
    choose(a.dataset.route, true);
  }));
  const fromHash = () => { const m = location.hash.match(/^#route=([\w-]+)$/); return m && D.routes[m[1]] ? m[1] : null; };
  window.addEventListener("hashchange", () => { const id = fromHash(); if (id) choose(id, true); });

  /* ---------- phones: one line strip at a time, chosen with the chips ---------- */
  const chips = $$(".sl-chip");
  const strips = $$(".sl-strip");
  const pick = (line, focus) => {
    chips.forEach((c) => { const on = c.dataset.line === line; c.setAttribute("aria-selected", String(on)); c.tabIndex = on ? 0 : -1; if (on && focus) c.focus(); });
    strips.forEach((s) => { s.hidden = s.dataset.line !== line; });
    const s = strips.find((x) => x.dataset.line === line);
    if (s && !routing) hop($(".sl-rows", s), $$(".sl-row", s), { loop: true, dwell: 1100 });
  };
  if (chips.length) {
    chips.forEach((c) => {
      c.setAttribute("role", "tab");
      c.addEventListener("click", () => pick(c.dataset.line));
    });
    strips.forEach((s) => { s.setAttribute("role", "tabpanel"); s.setAttribute("aria-labelledby", "sl-tab-" + s.dataset.line); });
    $(".sl-chips").addEventListener("keydown", (e) => {
      const i = chips.findIndex((c) => c.getAttribute("aria-selected") === "true");
      const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (n) { e.preventDefault(); pick(chips[(i + n + chips.length) % chips.length].dataset.line, true); }
    });
    pick(chips[0].dataset.line);
  }

  const start = fromHash();
  if (start) { choose(start, false); setTimeout(() => $(mapShown() ? ".sl-card" : ".sl-trip.on").scrollIntoView({ block: "start" }), 50); }
})();