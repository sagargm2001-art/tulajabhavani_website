// Heritage hero, four layouts: the shared engine.
// It owns the data, the certificate, which service is selected, the motion (a critically damped spring),
// input (keys, wheel, drag/swipe, buttons, category shortcuts), autoplay and screen-reader announcements.
// Each layout registers a "picker" in its own file (suchi.js, toran.js, mala.js, bahi.js) that builds and places
// the service names, and animates the certificate swap:
//
//   SEVA.pickers.name = {
//     loop: true,                  // the picker is a loop (last → first is one step); false: a plain list
//     spring: true,                // positions glide on the spring; false: they jump (CSS transitions do the rest)
//     tabs: true,                  // the items are ARIA tabs controlling the certificate slot
//     build(ctx) -> elements[]     // one focusable element per service, in order
//     measure(ctx)                 // read the layout: on start and whenever the picker box resizes
//     render(ctx, pos)             // place everything for the (fractional) position
//     drag(ctx) -> { axis, px }    // drag along "x" or "y", px per service; null = no dragging
//     select(ctx, i, prev)         // the selection changed
//     swap(ctx, next, prev, dir) -> ms    // animate the certificates; returns the shortest gap before the next swap
//     intro(ctx, node)             // the first certificate
//   }
//
// No innerHTML (Trusted Types safe), no inline scripts or styles; animation frames run only while moving.
(() => {
  "use strict";
  const SEVA = (window.SEVA = window.SEVA || {});
  SEVA.pickers = SEVA.pickers || {};
  const SVG = "http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded", () => {
    const D = window.MATOSHREE, root = document.querySelector("[data-seva]");
    const P = root && SEVA.pickers[root.dataset.picker];
    if (!D || !P) return;

    const qs = new URLSearchParams(location.search);
    if (qs.has("clean") || qs.has("embed")) document.documentElement.classList.add("is-clean");

    const S = D.services, N = S.length;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const loop = P.loop !== false;
    const pad = (n) => String(n).padStart(2, "0");
    const mod = (a) => ((a % N) + N) % N;
    const wrap = (d) => d - N * Math.round(d / N); // shortest signed distance on the loop
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    const wa = (text) => `https://wa.me/${D.brand.whatsapp}?text=${encodeURIComponent(text)}`;
    const num = (el, k, d) => { const v = parseFloat(getComputedStyle(el).getPropertyValue(k)); return Number.isFinite(v) ? v : d; };
    const make = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    const icon = (name) => {
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", "ico");
      for (const [tag, attrs] of D.icons[name] || []) {
        const p = document.createElementNS(SVG, tag);
        for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v);
        svg.append(p);
      }
      return svg;
    };
    const paintIcons = (scope) => scope.querySelectorAll("[data-icon]").forEach((n) => {
      n.replaceChildren(icon(n.dataset.icon));
      n.removeAttribute("data-icon");
    });
    paintIcons(document);
    document.querySelectorAll("[data-tel]").forEach((a) => { a.href = `tel:${D.brand.phoneE164}`; });
    document.querySelectorAll("[data-wa]").forEach((a) => { a.href = wa(`Hello ${D.brand.name}, I need help with a document.`); });
    document.querySelectorAll("[data-phone]").forEach((n) => { n.textContent = D.brand.phoneDisplay; });
    document.querySelectorAll("[data-n-services]").forEach((n) => { n.textContent = N; });

    // Services are grouped by category: each category is one run of consecutive services.
    const runs = [];
    S.forEach((s, i) => { if (!runs.length || runs.at(-1).cat !== s.cat) runs.push({ cat: s.cat, a: i, b: i }); else runs.at(-1).b = i; });
    const firstOf = Object.fromEntries(runs.map((r) => [r.cat, r.a]));

    /* ---------- the certificate ---------- */
    const host = root.querySelector("[data-picker]");
    const slot = root.querySelector("[data-cert-slot]");
    const tpl = document.querySelector("template[data-cert]");
    const live = root.querySelector("[data-live]");
    // Phones (or whatever data-compact says) get the smaller certificate.
    const compact = matchMedia(root.dataset.compact || "(max-width: 859px)");
    compact.addEventListener?.("change", () => root.querySelectorAll(".cert").forEach((c) => c.classList.toggle("is-compact", compact.matches)));
    const fill = (node, f, text) => node.querySelectorAll(`[data-f="${f}"]`).forEach((n) => { n.textContent = text; });
    function buildCert(i) {
      const s = S[i], c = D.categories[s.cat];
      const node = tpl.content.firstElementChild.cloneNode(true);
      node.dataset.cat = s.cat;
      node.dataset.i = i;
      node.classList.toggle("is-compact", compact.matches);
      fill(node, "no", pad(i + 1));
      fill(node, "total", pad(N));
      fill(node, "name", s.name);
      fill(node, "mr", s.mr);
      fill(node, "summary", s.summary);
      fill(node, "cat", c.name);
      fill(node, "catMr", c.mr);
      fill(node, "docCount", `${s.docs.length} documents`);
      node.querySelectorAll('[data-f="docs"]').forEach((ol) => {
        const n = +ol.dataset.n || 3;
        s.docs.slice(0, n).forEach((t) => { const li = make("li"); li.append(make("span", "t", t)); ol.append(li); });
        const more = s.docs.length - n;
        node.querySelectorAll('[data-f="more"]').forEach((m) => { m.textContent = more > 0 ? `+ ${more} more` : ""; m.hidden = more <= 0; });
      });
      node.querySelectorAll('[data-f="icon"]').forEach((n) => n.replaceChildren(icon(D.catIcon[s.cat])));
      node.querySelectorAll('[data-f="sr"]').forEach((n) => { n.textContent = ` for ${s.name}`; });
      node.querySelectorAll('[data-f="wa"]').forEach((a) => { a.href = wa(`Hello ${D.brand.name}, I need help with ${s.name}.`); });
      node.querySelectorAll('[data-f="link"]').forEach((a) => { a.href = `${D.brand.servicesBase}${s.slug}`; });
      paintIcons(node);
      return node;
    }

    const ctx = { D, S, N, root, host, slot, runs, firstOf, reduce, fine, make, icon, pad, mod, wrap, clamp, smooth, num, buildCert };
    const items = P.build(ctx) || [];
    ctx.items = items;
    if (slot) slot.id ||= "svc-panel";
    items.forEach((b, i) => {
      b.id ||= `svc-tab-${i}`;
      b.dataset.i = i;
      b.tabIndex = -1;
      if (P.tabs !== false) {
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", "false");
        if (slot) b.setAttribute("aria-controls", slot.id);
      }
    });

    /* ---------- certificate swaps: spaced out, so fast spins land on the latest one without stutter ---------- */
    let shown = -1, busyUntil = 0, swapT = 0;
    function showCert(i, dir) {
      const next = buildCert(i), prev = slot.querySelector(".cert.is-now");
      next.classList.add("is-now");
      slot.append(next);
      if (P.tabs !== false) slot.setAttribute("aria-labelledby", items[i].id);
      if (!prev) return 0;
      prev.classList.remove("is-now");
      prev.classList.add("is-gone");
      prev.inert = true;
      prev.setAttribute("aria-hidden", "true");
      const gone = slot.querySelectorAll(".cert.is-gone");
      for (let k = 0; k < gone.length - 1; k++) gone[k].remove(); // keep one leaving certificate at most
      if (reduce.matches || !P.swap) {
        prev.remove();
        if (!reduce.matches) next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        return 0;
      }
      return P.swap(ctx, next, prev, dir) || 0;
    }
    function requestCert() {
      clearTimeout(swapT);
      const wait = busyUntil - performance.now();
      if (wait > 0) { swapT = setTimeout(requestCert, wait); return; }
      if (current === shown) return;
      const d = loop ? wrap(current - shown) : current - shown;
      const gap = showCert(current, Math.sign(d) || 1);
      shown = current;
      busyUntil = performance.now() + (reduce.matches ? 0 : gap);
    }

    /* ---------- state ---------- */
    const springy = () => P.spring !== false && !reduce.matches;
    const start = clamp(S.findIndex((s) => s.slug === qs.get("s")), 0, N - 1);
    let target = start, pos = springy() && P.windIn ? start - P.windIn : start, vel = 0, raf = 0, last = 0, drag = null, current = -1;
    let stiff = 9;
    const counts = root.querySelectorAll("[data-count]"), catNow = root.querySelectorAll("[data-cat-now]");
    const jumps = root.querySelectorAll("[data-jump]");

    function settle(announce) {
      const i = mod(Math.round(target));
      if (i === current) return;
      const prev = current;
      if (P.tabs !== false) {
        items[prev]?.setAttribute("aria-selected", "false");
        items[i].setAttribute("aria-selected", "true");
      }
      if (items[prev]) items[prev].tabIndex = -1;
      items[i].tabIndex = 0;
      current = i;
      ctx.current = i;
      P.select?.(ctx, i, prev);
      if (slot) {
        if (prev < 0) {
          const c = buildCert(i);
          c.classList.add("is-now");
          slot.append(c);
          if (P.tabs !== false) slot.setAttribute("aria-labelledby", items[i].id);
          shown = i;
          if (!reduce.matches) P.intro?.(ctx, c);
        } else requestCert();
      }
      root.style.setProperty("--progress", ((i + 1) / N).toFixed(4));
      root.dataset.cat = S[i].cat;
      counts.forEach((n) => { n.textContent = pad(i + 1); });
      catNow.forEach((n) => { n.textContent = D.categories[S[i].cat].name; });
      jumps.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.jump === S[i].cat)));
      if (announce && live) live.textContent = `${S[i].name}, ${i + 1} of ${N}`;
    }

    function render() { P.render?.(ctx, pos); }
    function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      if (!drag) {
        if (!springy()) { pos = target; vel = 0; } else {
          // semi-implicit Euler on a critically damped spring: eases in and out, never overshoots
          vel += (-2 * stiff * vel - stiff * stiff * (pos - target)) * dt;
          pos += vel * dt;
          if (Math.abs(target - pos) < .0005 && Math.abs(vel) < .01) { pos = target; vel = 0; }
        }
      }
      render();
      raf = drag || pos !== target ? requestAnimationFrame(tick) : 0;
    }
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    function go(t, user = true) {
      target = t;
      if (user) stopAuto();
      settle(user);
      kick();
    }
    const goTo = (i, user) => go(loop ? Math.round(target) + wrap(i - mod(Math.round(target))) : i, user);
    const step = (n, user = true) => go(loop ? Math.round(target) + n : mod(Math.round(target) + n), user);
    Object.assign(ctx, { goTo, step, stopAuto: () => stopAuto() });

    /* ---------- input ---------- */
    const keyZone = ctx.keys || items[0]?.parentElement;
    keyZone?.addEventListener("keydown", (e) => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 5, PageUp: -5 }[e.key];
      if (k) step(k);
      else if (e.key === "Home") goTo(0);
      else if (e.key === "End") goTo(N - 1);
      else return;
      e.preventDefault();
      if (items.includes(document.activeElement)) items[current].focus({ preventScroll: true });
    });
    items.forEach((b, i) => b.addEventListener("click", () => { if (!noClick) goTo(i); }));
    root.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => step(+b.dataset.step)));
    jumps.forEach((b) => {
      b.querySelectorAll("[data-n]").forEach((n) => { n.textContent = S.filter((s) => s.cat === b.dataset.jump).length; });
      b.addEventListener("click", () => goTo(firstOf[b.dataset.jump] ?? 0));
    });

    // Mouse wheel / trackpad over the picker, along its own axis only, so the page still scrolls otherwise.
    let wheelT = 0;
    host?.addEventListener("wheel", (e) => {
      const d = P.drag?.(ctx);
      if (!d || e.ctrlKey) return;
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if ((d.axis === "x") !== horiz) return;
      e.preventDefault();
      const px = (horiz ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1);
      stopAuto();
      target += clamp(px, -240, 240) / Math.max(60, d.px * 1.1);
      settle(true);
      kick();
      clearTimeout(wheelT);
      wheelT = setTimeout(() => { target = Math.round(target); kick(); }, 140);
    }, { passive: false });

    // Drag / swipe the picker: things follow the finger, then coast and snap.
    let noClick = false;
    host?.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || drag || !P.drag?.(ctx)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p0: pos, moved: false, t: e.timeStamp, lp: pos, v: 0, d: P.drag(ctx) };
    });
    host?.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const along = drag.d.axis === "x" ? dx : dy, across = drag.d.axis === "x" ? dy : dx;
      if (!drag.moved) {
        if (Math.abs(along) < 6) { if (Math.abs(across) > 10) drag = null; return; }
        drag.moved = true;
        host.setPointerCapture(e.pointerId);
        root.classList.add("is-dragging");
        stopAuto();
        vel = 0;
      }
      pos = drag.p0 - along / drag.d.px;
      if (!loop) pos = clamp(pos, -.4, N - .6);
      const dt = Math.max(1, e.timeStamp - drag.t) / 1000;
      drag.v = .7 * drag.v + .3 * ((pos - drag.lp) / dt);
      drag.lp = pos; drag.t = e.timeStamp;
      target = pos;
      settle(false);
      kick();
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      root.classList.remove("is-dragging");
      if (!d.moved) return;
      noClick = true;
      setTimeout(() => { noClick = false; }, 0);
      vel = clamp(d.v, -30, 30);
      const t = Math.round(pos + clamp(vel * .16, -6, 6));
      go(loop ? t : clamp(t, 0, N - 1));
    };
    host?.addEventListener("pointerup", endDrag);
    host?.addEventListener("pointercancel", endDrag);
    host?.addEventListener("click", (e) => { if (noClick) { e.stopPropagation(); e.preventDefault(); } }, true);

    // Swipe the certificate sideways for the next or previous service.
    if (slot) {
      let sw = null, swNoClick = false;
      slot.addEventListener("pointerdown", (e) => { if (e.button === 0) sw = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
      slot.addEventListener("pointerup", (e) => {
        if (!sw || e.pointerId !== sw.id) return;
        const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
        sw = null;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          step(dx < 0 ? 1 : -1);
          swNoClick = true;
          setTimeout(() => { swNoClick = false; }, 0);
        }
      });
      slot.addEventListener("pointercancel", () => { sw = null; });
      slot.addEventListener("click", (e) => { if (swNoClick) { e.preventDefault(); e.stopPropagation(); } }, true);
    }

    /* ---------- autoplay: on until the visitor takes over; pauses on hover, focus and off screen ---------- */
    const playBtns = root.querySelectorAll("[data-play]");
    const AUTO_MS = +root.dataset.interval || 4200;
    let auto = !reduce.matches && root.dataset.autoplay !== "off", hold = 0, seen = true, autoT = 0;
    const paintPlay = () => playBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(auto));
      b.setAttribute("aria-label", auto ? "Pause the slideshow" : "Play the slideshow");
      b.replaceChildren(icon(auto ? "pause" : "play"));
    });
    function schedule() {
      clearTimeout(autoT);
      if (auto && !hold && seen && !document.hidden) autoT = setTimeout(() => { step(1, false); schedule(); }, AUTO_MS);
    }
    function stopAuto() { if (auto) { auto = false; clearTimeout(autoT); paintPlay(); } }
    playBtns.forEach((b) => b.addEventListener("click", () => { auto = !auto; paintPlay(); if (auto) step(1, false); schedule(); }));
    for (const zone of new Set([host, slot].filter(Boolean))) {
      zone.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hold++; schedule(); } });
      zone.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hold = Math.max(0, hold - 1); schedule(); } });
    }
    root.addEventListener("focusin", (e) => { if (!e.target.closest(".top")) clearTimeout(autoT); });
    root.addEventListener("focusout", (e) => { if (!root.contains(e.relatedTarget)) schedule(); });
    document.addEventListener("visibilitychange", schedule);
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; schedule(); }, { threshold: .35 }).observe(root);
    reduce.addEventListener?.("change", () => { if (reduce.matches) stopAuto(); });

    /* ---------- go ---------- */
    const measure = () => {
      stiff = host ? num(host, "--stiff", 9) : 9;
      P.measure?.(ctx);
      render();
    };
    if (host) new ResizeObserver(measure).observe(host);
    measure();
    settle(false);
    paintPlay();
    root.classList.add("is-ready");
    kick();
    schedule();
  });
})();
