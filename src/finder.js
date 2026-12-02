// 3-tap finder on the home page: "I am a…" → "I need it for…" → (category) → a personal document kit.
// Progressive enhancement: without this file each tile links to a plain list (#kf-<persona>, shown with :target).
// No innerHTML anywhere (strict CSP + Trusted Types): every node is built with createElement / textContent.
(() => {
  "use strict";
  const root = document.querySelector("[data-kf]");
  const dataEl = document.getElementById("finder-data");
  const kit = document.querySelector("[data-kf-kit]");
  if (!root || !dataEl || !kit) return;
  let D, site = {};
  try { D = JSON.parse(dataEl.textContent); } catch { return; }
  try { site = JSON.parse(document.getElementById("site-data").textContent); } catch { /* defaults below */ }
  const NAME = site.name || "Tuljabhavani Enterprises", WA = site.whatsapp || "919892920688";
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => Array.from(r.querySelectorAll(s));
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const mr = (tag, text) => { const e = el(tag, null, text); e.lang = "mr"; return e; };
  const icon = (name) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("class", "ico"); s.setAttribute("aria-hidden", "true");
    const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    u.setAttribute("href", "#i-" + name); s.append(u); return s;
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  // Ticks share the service pages' key, so a tick here also shows on /services/<slug> and back.
  const ticks = (slug) => { try { return new Set(JSON.parse(store.get("tje-docs-" + slug) || "[]")); } catch { return new Set(); } };
  const saveTicks = (slug, set) => store.set("tje-docs-" + slug, JSON.stringify([...set].sort((a, b) => a - b)));
  const P = Object.fromEntries(D.personas.map((p) => [p.id, p]));
  const C = Object.fromEntries(D.categories.map((c) => [c.id, c]));
  const svc = (slug) => D.svc[slug];
  const steps = $$("[data-kf-stage] > .kf-step");
  const stage = $("[data-kf-stage]");
  const st = { step: 1, p: null, u: null, c: null };
  const purpose = () => (st.p && st.u ? P[st.p].purposes.find((x) => x.id === st.u) : null);
  let busy = false;

  root.classList.add("kf-js");
  // Tiles are links without JS; with JS they become real buttons that look the same.
  $$(".kf-tile").forEach((a, i) => {
    const b = el("button", a.className);
    b.type = "button"; b.dataset.p = a.dataset.p; b.dataset.tone = a.dataset.tone; b.style.setProperty("--i", i);
    b.append(...a.childNodes); a.replaceWith(b);
  });
  $$(".kf-cat").forEach((b, i) => b.style.setProperty("--i", i));
  // Two-column hero (desktop): keep the card the height of step 1, so the hero doesn't jump between the shorter steps.
  // Phones stack the hero, so there the card simply fits each step.
  const wide = window.matchMedia("(min-width: 960px)");
  const fit = () => {
    if (st.step !== 1) return;
    stage.style.minHeight = "";
    if (wide.matches) stage.style.minHeight = stage.offsetHeight + "px";
  };
  fit();
  window.addEventListener("resize", fit, { passive: true });

  /* ---------- the kit ---------- */
  const kitOf = () => {
    const p = P[st.p], u = purpose(), c = u.ask ? C[st.c] : null;
    const must = [...u.services], maybe = [...(u.maybe || [])], notes = {};
    if (c) {
      must.push(...(c.add || []));
      maybe.push(...(c.maybe || []));
      if (u.validity && c.validity) { must.push(D.validity.slug); notes[D.validity.slug] = D.validity.note; }
      if (u.validity && c.id === "unsure") maybe.push(D.validity);
    }
    const seen = new Set();
    const first = (s) => !seen.has(s) && seen.add(s);
    return { p, u, c, must: must.filter(first), maybe: maybe.filter((m) => first(m.slug)), notes };
  };
  const kitUrl = () => location.origin + location.pathname + "#kit=" + [st.p, st.u, st.c].filter(Boolean).join("/");
  const ready = (k) => k.must.reduce((a, s) => { const t = ticks(s), n = svc(s)[2].length; a.total += n; a.done += [...t].filter((j) => j < n).length; return a; }, { done: 0, total: 0 });
  const shopText = (k) => {
    const r = ready(k);
    return [
      `Hello ${NAME}, ${k.p.iam}${k.c ? ` (${k.c.short})` : ""} and I need documents for ${k.u.for}:`,
      ...k.must.map((s) => "• " + svc(s)[0]),
      k.maybe.length ? "Maybe: " + k.maybe.map((m) => svc(m.slug)[0]).join(", ") : "",
      r.done ? `I already have ${r.done} of ${r.total} documents ready.` : "",
      "Please tell me the fee and what to bring.",
    ].filter(Boolean).join("\n");
  };
  const familyText = (k) => [
    `📋 Documents for ${k.u.for} (${k.p.name}${k.c && k.c.id !== "unsure" ? ", " + k.c.short : ""})`,
    "आवश्यक कागदपत्रे:",
    ...k.must.map((s, i) => `${i + 1}. ${svc(s)[0]} (${svc(s)[1]})`),
    "",
    "Full checklist: " + kitUrl(),
    "",
    `Help: ${NAME}, Worli · Call/WhatsApp ${site.phone || "98929 20688"}`,
  ].join("\n");
  const links = (k) => {
    const shop = `https://wa.me/${WA}?text=${encodeURIComponent(shopText(k))}`;
    const fam = `https://wa.me/?text=${encodeURIComponent(familyText(k))}`;
    [root, kit].forEach((r) => {
      $$("[data-kf-send]", r).forEach((a) => { a.href = shop; });
      $$("[data-kf-share]", r).forEach((a) => { a.href = fam; });
    });
  };
  // Numbers count up once (the real figure always lands, even if frames are throttled)
  const countUp = (node, n, delay) => {
    const tok = (node._tok = {});
    if (still()) { node.textContent = n; return; }
    const t0 = performance.now() + delay, dur = 800;
    const fin = () => { if (node._tok === tok) node.textContent = n; };
    const tick = (t) => {
      if (node._tok !== tok) return;
      const p = Math.min(1, Math.max(0, (t - t0) / dur));
      node.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
      p < 1 ? requestAnimationFrame(tick) : fin();
    };
    node.textContent = "0"; requestAnimationFrame(tick); setTimeout(fin, delay + dur + 300);
  };

  let cards = [];
  const update = () => {
    const k = kitOf();
    let done = 0, total = 0;
    cards.forEach((d) => {
      const n = d._boxes.filter((b) => b.checked).length;
      d._cnt.textContent = n + " / " + d._boxes.length;
      d.classList.toggle("is-done", n === d._boxes.length);
      if (!d._maybe) { done += n; total += d._boxes.length; }
    });
    $("[data-kf-prog]", kit).textContent = done === total ? `All ${total} ready. Bring them to the counter!` : `${done} of ${total} ready`;
    $("[data-kf-bar]", kit).style.transform = `scaleX(${total ? done / total : 0})`;
    links(k);
  };
  const card = (slug, i, note, maybe) => {
    const [name, nameMr, docs] = svc(slug);
    const d = el("details", "kf-cert" + (maybe ? " is-maybe" : ""));
    d.open = !maybe && i === 0;
    d.style.setProperty("--i", i);
    const sum = el("summary");
    const t = el("span", "kf-cert-t");
    t.append(el("b", null, name), mr("small", nameMr));
    if (maybe) t.prepend(el("span", "kf-tag", "Maybe"));
    if (note) t.append(el("em", null, note));
    d._cnt = el("span", "kf-cnt");
    sum.append(el("span", "kf-num", maybe ? "?" : String(i + 1)), t, d._cnt);
    const ul = el("ul", "kf-docs"), set = ticks(slug);
    d._boxes = docs.map((doc, j) => {
      const li = el("li"), lab = el("label"), cb = el("input");
      cb.type = "checkbox"; cb.checked = set.has(j);
      cb.addEventListener("change", () => { const s = ticks(slug); cb.checked ? s.add(j) : s.delete(j); saveTicks(slug, s); update(); });
      lab.append(cb, el("span", null, doc)); li.append(lab); ul.append(li);
      return cb;
    });
    const foot = el("p", "kf-cert-foot"), a = el("a", null, "Full details and help");
    a.href = D.base + "/services/" + slug;
    foot.append(a, icon("arrow"));
    d._maybe = maybe;
    d.append(sum, ul, foot);
    return d;
  };
  const renderKit = () => {
    const k = kitOf();
    const crumb = $("[data-kf-crumb]");
    crumb.replaceChildren(...[k.p.name, k.u.name, k.c && k.c.name].filter(Boolean).map((t) => el("span", null, t)));
    const nDocs = k.must.reduce((a, s) => a + svc(s)[2].length, 0);
    countUp($("[data-kf-n1]"), k.must.length, 250);
    countUp($("[data-kf-n2]"), nDocs, 350);
    $("[data-kf-n1]").nextElementSibling.textContent = k.must.length === 1 ? "certificate" : "certificates";
    const chips = $("[data-kf-chips]");
    chips.replaceChildren(
      ...k.must.map((s) => { const li = el("li"); li.append(icon("check"), el("span", null, svc(s)[0])); return li; }),
      ...k.maybe.map((m) => { const li = el("li", "is-maybe"); li.append(icon("info"), el("span", null, svc(m.slug)[0]), el("small", null, "maybe")); return li; }),
    );
    Array.from(chips.children).forEach((li, i) => li.style.setProperty("--i", i));
    $("[data-kf-mhint]").hidden = !k.maybe.length;
    // full checklist under the hero
    $("[data-kf-for]", kit).textContent = k.u.for;
    $("[data-kf-sub]", kit).textContent = [k.p.name, k.c && k.c.name, `${k.must.length} certificate${k.must.length > 1 ? "s" : ""}, ${nDocs} checklist items`].filter(Boolean).join(" · ");
    cards = k.must.map((s, i) => card(s, i, k.notes[s]));
    const mcards = k.maybe.map((m, i) => card(m.slug, i, m.note, true));
    $("[data-kf-certs]", kit).replaceChildren(...cards);
    $("[data-kf-mcerts]", kit).replaceChildren(...mcards);
    $("[data-kf-maybe]", kit).hidden = !mcards.length;
    cards = cards.concat(mcards);
    update();
  };

  /* ---------- steps ---------- */
  const chosen = () => {
    const p = P[st.p], u = purpose();
    $$("[data-kf-chosen]").forEach((c) => {
      c.dataset.tone = p.tone;
      c.replaceChildren(icon(p.icon), el("span", null, p.name + (st.step === 3 && u ? " · " + u.name : "")));
    });
  };
  const renderPurposes = () => {
    $("[data-kf-purposes]").replaceChildren(...P[st.p].purposes.map((u, i) => {
      const b = el("button", "kf-opt"), t = el("span", "kf-opt-t");
      b.type = "button"; b.dataset.u = u.id; b.style.setProperty("--i", i);
      t.append(el("b", null, u.name), mr("small", u.nameMr));
      b.append(t, icon("arrow"));
      return b;
    }));
  };
  const swap = (n, dir) => {
    const next = steps[n - 1];
    steps.forEach((s) => { s.classList.remove("kf-enter", "kf-rev"); if (s !== next) s.hidden = true; });
    $$(".is-picked, .has-pick").forEach((x) => x.classList.remove("is-picked", "has-pick"));
    next.hidden = false;
    kit.classList.remove("kf-enter");
    if (still()) return;
    void next.offsetWidth; // restart the entrance animation
    next.classList.add("kf-enter");
    if (dir < 0) next.classList.add("kf-rev");
    if (n === 4) kit.classList.add("kf-enter");
    clearTimeout(next._t);
    next._t = setTimeout(() => next.classList.remove("kf-enter", "kf-rev"), 2400);
  };
  const hashOf = () => st.step === 1 ? "" : st.step === 4
    ? "#kit=" + [st.p, st.u, st.c].filter(Boolean).join("/")
    : "#find=" + [st.p, st.step === 3 ? st.u : null].filter(Boolean).join("/");
  const LIVE = { 1: "Step 1 of 3: I am a…", 2: "Step 2 of 3: I need it for…", 3: "Step 3 of 3: your category" };
  const go = (step, patch = {}, { url = "push", scroll = true, focus = true } = {}) => {
    const dir = step >= st.step ? 1 : -1;
    Object.assign(st, patch);
    if (step < 2) st.p = null;
    if (step < 3) st.u = null;
    if (step < 4) st.c = null;
    st.step = step;
    root.dataset.step = String(step);
    if (step === 2) renderPurposes();
    if (step === 2 || step === 3) chosen();
    if (step === 4) renderKit();
    kit.hidden = step !== 4;
    swap(step, dir);
    $("[data-kf-back]").hidden = step === 1;
    $("[data-kf-steplbl]").textContent = step === 4 ? "Your kit" : `Step ${step} of 3`;
    const href = location.pathname + location.search + hashOf();
    if (url === "push") history.pushState({ kf: 1 }, "", href);
    else if (url === "replace") history.replaceState({ kf: 0 }, "", href);
    $("[data-kf-live]").textContent = step === 4 ? `Your kit is ready: ${cards.filter((d) => !d._maybe).length} certificates.` : LIVE[step];
    if (focus) $(".kf-title", steps[step - 1]).focus({ preventScroll: true });
    if (scroll && root.getBoundingClientRect().top < 70) root.scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
    if (step === 1) fit();
  };
  const back = () => {
    // Step back through the browser's history when the previous entry is surely ours. Browsers cap a tab's
    // history at 50 entries and may prune ours once it is full, so then step back in place instead.
    if (history.state && history.state.kf === 1 && history.length < 50) return history.back();
    const u = purpose();
    go(st.step === 4 ? (u && u.ask ? 3 : 2) : st.step - 1, {}, { url: "replace" });
  };
  // Picked tile or option lights up for a moment, then the next step slides in
  const pick = (btn, next) => {
    if (busy) return;
    if (still()) return next();
    busy = true;
    btn.classList.add("is-picked");
    btn.parentElement.classList.add("has-pick");
    setTimeout(() => { busy = false; next(); }, 280);
  };

  root.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    if (t.matches(".kf-tile")) pick(t, () => go(2, { p: t.dataset.p }));
    else if (t.matches(".kf-opt[data-u]")) {
      const u = P[st.p].purposes.find((x) => x.id === t.dataset.u);
      pick(t, () => go(u.ask ? 3 : 4, { u: u.id }));
    } else if (t.matches(".kf-cat")) pick(t, () => go(4, { c: t.dataset.c }));
    else if (t.matches("[data-kf-back]")) back();
    else if (t.matches("[data-kf-restart]")) go(1);
    else if (t.matches("[data-kf-see]")) {
      e.preventDefault();
      kit.scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
      $("#kf-kit-h", kit).focus({ preventScroll: true });
    }
  });
  kit.addEventListener("click", (e) => {
    if (!e.target.closest("[data-kf-restart]")) return;
    go(1, {}, { scroll: false });
    root.scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
  });

  /* ---------- deep links (#kit=student/scholarship/obc) and back / forward ---------- */
  const fromHash = (hash) => {
    if (!hash || hash === "#") return { step: 1 };
    const m = /^#(kit|find)=([a-z]+)(?:\/([a-z]+))?(?:\/([a-z]+))?$/.exec(hash);
    if (!m) { const t = /^#kf-([a-z]+)$/.exec(hash); return t && P[t[1]] ? { step: 2, p: t[1] } : null; }
    const p = P[m[2]];
    if (!p) return null;
    const u = m[3] && p.purposes.find((x) => x.id === m[3]);
    if (!u) return { step: 2, p: p.id };
    if (u.ask && !C[m[4]]) return { step: 3, p: p.id, u: u.id };
    return { step: 4, p: p.id, u: u.id, c: u.ask ? m[4] : null };
  };
  const same = (s) => s.step === st.step && (s.p || null) === st.p && (s.u || null) === st.u && (s.c || null) === st.c;
  window.addEventListener("popstate", () => {
    const s = fromHash(location.hash);
    if (s && !same(s)) go(s.step, s, { url: "none" });
  });
  const start = fromHash(location.hash);
  if (start && start.step > 1) {
    go(start.step, start, { url: "replace", focus: false, scroll: false });
    // A shared link: bring the kit into view once the page has laid out
    requestAnimationFrame(() => root.scrollIntoView({ block: "start" }));
  }
})();
