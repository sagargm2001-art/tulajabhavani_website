// Service card ring (top of the home page). Progressive enhancement: the HTML is a scroll-snap row of card links.
// This floats every card round a 3D ring that drifts on its own and lingers on each card. Drag or swipe to spin it
// (with a fling), tap a card to bring it to the front, tap the front card to flip it for the documents.
// Hand-rolled projection, no 3D library: one rAF loop that stops when nothing moves or the ring is off screen.
// CSP and Trusted Types safe: no innerHTML; styles are set through the CSSOM only.
(() => {
  "use strict";
  const root = document.querySelector("[data-deck]");
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => Array.from(r.querySelectorAll(s));
  const track = $(".deck-track");
  const cards = $$(".dcard", track);
  if (cards.length < 2) return;
  const mq = (q) => window.matchMedia(q);
  const reduce = mq("(prefers-reduced-motion: reduce)");
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const front = (li) => $(".dcard-front", li);
  const back = (li) => $(".dcard-back", li);
  const TAU = Math.PI * 2;
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  let order = cards.slice(); // base order: popular first (Shuffle changes it)
  let list = order.slice();  // the cards in the current filter, round the ring
  let pos = new Map();       // card → its place in list
  let rot = 0;               // ring position in cards: list[k] is at the front when rot = k
  let mode = "idle";         // idle | drift | drag | glide | seek
  let goal = 0, vel = 0;     // seek target, glide speed (cards per second)
  let open = null;           // the flipped card, popped out in front of the ring
  let auto = !reduce.matches;
  let hover = false, focusIn = false, seen = true, quietUntil = 0, drag = null, dragged = false;
  let intro = 0, gap = 38;   // when the cards were dealt round the ring (0 = no deal), ms between two cards
  let clock = 0;             // float clock, seconds
  let G = {};                // geometry, from measure()
  const S = new Map();       // per card: { v: shown state, w: last values written }

  /* ---------- set up ---------- */
  root.classList.add("on");
  $$("[data-js]").forEach((el) => { el.hidden = false; });
  cards.forEach((li, k) => {
    const f = front(li), b = back(li);
    b.hidden = false;
    b.tabIndex = -1;
    b.inert = true;
    f.setAttribute("role", "button");
    f.setAttribute("aria-expanded", "false");
    f.setAttribute("aria-controls", b.id);
    f.setAttribute("aria-label", `${li.dataset.name}, ${li.dataset.docs} documents. Show the document list`);
    f.tabIndex = -1;
    li.setAttribute("aria-hidden", "true");
    li.setAttribute("aria-roledescription", "card");
    S.set(li, { k, v: { x: 0, y: 0, s: .3, ry: 0, rz: (Math.random() - .5) * 40, o: 0, b: 1 }, w: {} });
  });
  const reindex = () => { pos = new Map(list.map((li, i) => [li, i])); };
  reindex();

  /* ---------- geometry ---------- */
  const floor = $(".ring-floor");
  const measure = () => {
    const W = track.clientWidth, H = track.clientHeight;
    const cw = cards[0].offsetWidth || 300, ch = cards[0].offsetHeight || 420;
    const phone = W < 640;
    const sF = Math.min(phone ? .74 : .8, (H * .66) / ch, (W * (phone ? .6 : .3)) / cw); // the front card
    const sB = sF * (phone ? .42 : .42);                                                  // the card at the back
    const rx = phone ? W * .8 : Math.min(W * .42, 600); // on phones the ring is wider than the screen: you stand inside it
    const ry = clamp((H - ((sF + sB) * ch) / 2 - 40) / 2, 30, H * .24);  // how far the back of the ring rises
    const yc = ((sB - sF) * ch) / 4;  // centres the ring: same margin under the front card as over the back one
    const sO = Math.min(phone ? 1.08 : 1.04, (W - 16) / cw, (H + 24) / ch);  // the open (flipped) card
    G = { W, H, cw, ch, sF, sB, rx0: rx, ry, yc, sO };
    fit();
  };
  // A short filter makes a tighter ring. The floor ellipse runs under the bottom edge of every card.
  const fit = () => {
    const { sF, sB, ch, cw, ry, yc } = G;
    const rx = G.rx = G.rx0 * clamp(list.length / 10, .55, 1);
    const fb = yc + ry + (sF * ch) / 2, bb = yc - ry + (sB * ch) / 2, fw = rx * 2.3, fh = fb - bb + 34;
    floor.style.setProperty("--fw", `${fw.toFixed(0)}px`);
    floor.style.setProperty("--fh", `${fh.toFixed(0)}px`);
    floor.style.setProperty("--fy", `${((fb + bb) / 2).toFixed(0)}px`);
    floor.style.setProperty("--fk", (fh / fw).toFixed(3));
    floor.style.setProperty("--sw", `${(sF * cw * 1.05).toFixed(0)}px`);
  };

  // Where a card sits for angle a round the ring (0 = front, positive = to the right). The angle is warped so the
  // cards near the front spread out and the ones at the back bunch up: the front card always has room.
  const WARP = .42;
  const ringAt = (a, k, t) => {
    const th = a + WARP * Math.sin(a);
    const c = Math.cos(th), depth = (1 + c) / 2; // 1 at the front, 0 at the back
    const s = G.sB + (G.sF - G.sB) * depth ** 1.3;
    return {
      x: G.rx * Math.sin(th),
      y: G.yc + G.ry * c + (t ? Math.sin(t * 1.15 + k * 2.39) * 8 * s : 0), // float: each card bobs on its own beat
      s,
      ry: 36 * Math.sin(2 * th), // turns outwards round the sides, never edge-on
      rz: t ? Math.sin(t * .8 + k * 1.7) * 1.8 : 0,
      o: 1,
      b: .3 + .7 * depth ** 1.8, // the far side of the ring is in shadow
      z: Math.round(500 + 400 * c),
    };
  };
  const OUT = () => ({ x: 0, y: G.yc + G.ry * 1.25, s: .2, ry: 0, rz: 0, o: 0, b: 1, z: 1 });
  const POP = () => ({ x: 0, y: 0, s: G.sO, ry: 0, rz: 0, o: 1, b: 1, z: 2000 });
  const PROPS = ["x", "y", "s", "ry", "rz", "o", "b"];
  const EPS = { x: .3, y: .3, s: .002, ry: .1, rz: .05, o: .01, b: .01 };

  /* ---------- drawing ---------- */
  const write = (li, v, z) => {
    const w = S.get(li).w;
    const tf = `translate3d(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px,0) rotateY(${v.ry.toFixed(1)}deg) rotate(${v.rz.toFixed(2)}deg) scale(${v.s.toFixed(3)})`;
    if (tf !== w.tf) { li.style.transform = tf; w.tf = tf; }
    const o = v.o.toFixed(2);
    if (o !== w.o) { li.style.opacity = o; w.o = o; }
    const b = Math.min(1, Math.round(v.b * 20) / 20).toFixed(2); // steps, so the shade changes rarely
    if (b !== w.b) { li.style.filter = b === "1.00" ? "" : `brightness(${b})`; w.b = b; }
    if (z !== w.z) { li.style.zIndex = String(z); w.z = z; }
    const hid = v.o < .02;
    if (hid !== w.hid) { li.classList.toggle("hid", hid); w.hid = hid; }
  };

  const floating = () => auto && !reduce.matches && seen;
  const canDrift = (now) => auto && !reduce.matches && seen && !hover && !focusIn && !open && !drag && now > quietUntil && list.length > 1 && !document.hidden;
  const touch = (ms = 6000) => { quietUntil = performance.now() + ms; };

  let raf = 0, last = 0;
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now;
    const n = list.length;
    if (floating()) clock += dt;

    // 1. move the ring
    if (mode === "glide") {
      rot += vel * dt;
      vel *= Math.exp(-dt * 2.4);
      if (Math.abs(vel) < 1.1) { mode = "seek"; goal = Math.round(rot + vel * .3); }
    }
    if (mode === "seek") {
      const d = goal - rot;
      rot += reduce.matches ? d : d * (1 - Math.exp(-dt * 6.5));
      if (Math.abs(goal - rot) < .002) { rot = goal; mode = "idle"; }
    }
    if (mode === "idle" && canDrift(now)) mode = "drift";
    if (mode === "drift") {
      if (!canDrift(now)) { mode = "seek"; goal = Math.round(rot); } // stop on the nearest card
      else rot += .57 * (.25 + .75 * Math.sin(Math.PI * mod(rot, 1)) ** 2) * dt; // lingers on each card: ~3.5 s a card
    }

    // 2. ease every card towards its place
    const t = floating() ? clock : 0;
    const dealing = intro && now - intro < 2600;
    let busy = mode !== "idle" || (t && seen) || dealing;
    for (const li of cards) {
      const st = S.get(li), i = pos.get(li);
      let tg;
      if (i === undefined) tg = OUT();
      else if (li === open) tg = POP();
      else {
        tg = ringAt((TAU * (i - rot)) / n, st.k, t);
        if (open) { tg.b *= .5; tg.s *= .94; }
      }
      const wait = dealing && i !== undefined && now - intro < i * gap; // dealt round the ring one by one
      const k = reduce.matches ? 1 : 1 - Math.exp(-dt * (mode === "drag" ? 24 : dealing ? 4.4 : 9));
      const v = st.v;
      if (!wait) for (const p of PROPS) {
        const d = tg[p] - v[p];
        if (Math.abs(d) > EPS[p]) { v[p] += d * k; busy = true; } else v[p] = tg[p];
      }
      write(li, v, tg.z);
    }
    setFront();
    if (busy && seen) raf = requestAnimationFrame(frame);
  }

  /* ---------- the front card ---------- */
  let top = null;
  const frontIndex = () => mod(Math.round(mode === "seek" ? goal : rot), list.length);
  const setFront = () => {
    const li = list[frontIndex()];
    if (li === top) return;
    const was = top;
    top = li;
    if (was) setTop(was, false);
    setTop(li, true);
    update();
  };
  const setTop = (li, on) => {
    li.classList.toggle("top", on);
    on ? li.removeAttribute("aria-hidden") : li.setAttribute("aria-hidden", "true");
    const fl = on && li.classList.contains("flip");
    front(li).tabIndex = on && !fl ? 0 : -1;
    back(li).inert = !fl;
  };

  /* ---------- counter ---------- */
  const nEl = $("[data-n]"), tEl = $("[data-t]"), nameEl = $("[data-now]"), bar = $(".deck-progress i"), count = $(".deck-count");
  const update = () => {
    const i = frontIndex();
    count.setAttribute("aria-live", mode === "drift" ? "off" : "polite"); // the slow spin is not announced
    nEl.textContent = String(i + 1);
    tEl.textContent = String(list.length);
    nameEl.textContent = ": " + list[i].dataset.name;
    bar.style.transform = `scaleX(${((i + 1) / list.length).toFixed(4)})`;
  };

  /* ---------- flip: the card pops out in front of the ring ---------- */
  // focus: "key" moves focus onto the face that is now showing; otherwise focus is only rescued if it would be lost.
  const flip = (li, on, focus) => {
    if (!li) return;
    on = on === undefined ? !li.classList.contains("flip") : on;
    if (on === li.classList.contains("flip")) return;
    if (on && open && open !== li) flip(open, false);
    const f = front(li), b = back(li), had = li.contains(document.activeElement);
    li.classList.toggle("flip", on);
    f.setAttribute("aria-expanded", String(on));
    if (on) {
      open = li;
      b.inert = false;
      if (focus === "key") ($(".btn-wa", b) || b).focus({ preventScroll: true });
      else if (had) b.focus({ preventScroll: true });
      f.tabIndex = -1;
      f.inert = true;
    } else {
      if (open === li) open = null;
      f.inert = false;
      f.tabIndex = li.classList.contains("top") ? 0 : -1;
      if (focus === "key" || (had && b.contains(document.activeElement))) f.focus({ preventScroll: true });
      b.inert = true;
      touch(4000);
    }
    root.classList.toggle("is-open", !!open);
    document.body.classList.toggle("deck-open", !!open);
    kick();
  };

  /* ---------- spin ---------- */
  const seek = (to) => { mode = "seek"; goal = to; touch(); kick(); };
  const seekCard = (i) => { // the short way round
    const n = list.length;
    let d = mod(i - rot, n);
    if (d > n / 2) d -= n;
    seek(Math.round(rot + d));
  };
  const step = (by, focusCard) => {
    const had = focusCard || root.contains(document.activeElement) && document.activeElement.closest(".dcard");
    if (open) flip(open, false);
    seek(Math.round(mode === "seek" ? goal : rot) + by);
    setFront();
    if (had) front(top).focus({ preventScroll: true });
  };

  /* ---------- deal: the cards fly out of a pile into the ring ---------- */
  const deal = () => {
    if (reduce.matches) return;
    intro = performance.now();
    gap = 38;
    cards.forEach((li) => {
      const v = S.get(li).v;
      Object.assign(v, { x: (Math.random() - .5) * 30, y: G.yc + G.ry * .55, s: .26, ry: 0, rz: (Math.random() - .5) * 40, o: 0, b: 1 });
    });
    kick();
  };

  /* ---------- filter + shuffle ---------- */
  const chips = $$("[data-f]");
  const regroup = (next) => {
    if (open) flip(open, false);
    list = next;
    reindex();
    fit();
    cards.forEach((li) => {
      const inList = pos.has(li);
      li.inert = !inList;
      if (!inList) setTop(li, false);
      else if (S.get(li).v.o < .02) Object.assign(S.get(li).v, OUT(), { o: 0 }); // newcomers grow out of the middle
    });
    if (top) setTop(top, false);
    rot = 0; goal = 0; mode = "idle"; top = null;
    touch(3500);
    setFront();
    intro = reduce.matches ? 0 : performance.now();
    gap = 16;
    kick();
  };
  const filter = (f) => {
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.f === f)));
    regroup(order.filter((li) => f === "all" || (f === "popular" ? li.dataset.pop === "1" : li.dataset.c === f)));
  };
  const shuffle = () => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    order = [...a, ...order.filter((li) => !a.includes(li))];
    regroup(a);
  };

  /* ---------- pointer: drag / swipe to spin ---------- */
  const unit = () => clamp((G.rx * TAU * (1 + WARP)) / list.length, 60, 230); // px of drag that moves the front card one place
  track.addEventListener("dragstart", (e) => e.preventDefault());
  track.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest(".dcard-back a, .dcard-back button")) return;
    if (open && e.target.closest(".dcard") === open) return; // reading the open card
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, r0: rot, v: 0, pt: e.timeStamp, on: false };
  });
  track.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // a vertical scroll
      if (Math.abs(dx) < 8) return;
      drag.on = true;
      drag.x = e.clientX; drag.r0 = rot; // no jump when the drag takes over
      try { track.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      if (open) flip(open, false);
      intro = 0;
      mode = "drag";
      root.classList.add("drag");
      hideHint();
      kick();
      return;
    }
    const u = unit(), dt = Math.max(1, e.timeStamp - drag.pt);
    drag.v = drag.v * .35 + ((-(dx - drag.dx) / u) / (dt / 1000)) * .65; // cards per second
    drag.dx = dx;
    drag.pt = e.timeStamp;
    rot = drag.r0 - dx / u;
    kick();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    root.classList.remove("drag");
    dragged = true;
    setTimeout(() => { dragged = false; }, 0);
    touch();
    if (e.timeStamp - d.pt > 90) d.v = 0; // held still before letting go: no fling
    vel = clamp(d.v, -14, 14);
    if (Math.abs(vel) > 1.1) mode = "glide";
    else { mode = "seek"; goal = Math.round(rot); }
    kick();
  };
  track.addEventListener("pointerup", end);
  track.addEventListener("pointercancel", end);

  /* ---------- hover and focus hold the ring still ---------- */
  track.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = true; kick(); } });
  track.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = false; touch(1200); kick(); } });
  // keyboard focus holds the ring still; a mouse click or a tap only pauses it for a while (touch())
  root.addEventListener("focusin", (e) => { focusIn = e.target.matches(":focus-visible"); kick(); });
  root.addEventListener("focusout", (e) => { if (!root.contains(e.relatedTarget)) { focusIn = false; touch(2000); kick(); } });

  /* ---------- click: bring a card to the front, flip the front card ---------- */
  track.addEventListener("click", (e) => {
    const li = e.target.closest(".dcard");
    if (!li) { if (open && !dragged) flip(open, false); return; } // a tap on the empty stage closes the open card
    if (!pos.has(li)) return;
    if (e.target.closest("[data-flip]")) { flip(li, false, e.detail === 0 ? "key" : ""); return; }
    if (e.target.closest(".dcard-back")) return; // WhatsApp and checklist links work as normal links
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open the service page in a new tab
    e.preventDefault();
    if (dragged) return;
    hideHint();
    if (li === open) return;
    if (open) { flip(open, false); seekCard(pos.get(li)); return; }
    if (li === top) { seek(Math.round(mode === "seek" ? goal : rot)); flip(li, true, e.detail === 0 ? "key" : ""); return; }
    seekCard(pos.get(li));
    setFront();
  });

  /* ---------- keyboard ---------- */
  root.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest(".deck-chips")) return; // let the chips keep their own keys
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1, !!e.target.closest(".dcard"));
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      flip(open, false, "key");
    } else if (e.key === " " && e.target.classList.contains("dcard-front")) {
      e.preventDefault();
      flip(top, true, "key");
    }
  });

  /* ---------- buttons ---------- */
  $(".deck-prev").addEventListener("click", () => { hideHint(); step(-1); });
  $(".deck-next").addEventListener("click", () => { hideHint(); step(1); });
  $("[data-flipcur]").addEventListener("click", () => { if (open) flip(open, false); else { seek(Math.round(rot)); flip(top, true); } });
  $("[data-shuffle]").addEventListener("click", shuffle);
  chips.forEach((c) => c.addEventListener("click", () => filter(c.dataset.f)));
  const spinBtn = $("[data-spin]"), spinTxt = $("span", spinBtn);
  const setAuto = (on) => {
    auto = on;
    root.classList.toggle("still", !on);
    spinTxt.textContent = on ? "Pause" : "Play";
    spinBtn.setAttribute("aria-label", on ? "Pause the moving cards" : "Play: let the cards float and spin");
    if (on) touch(400);
    kick();
  };
  spinBtn.addEventListener("click", () => setAuto(!auto));
  setAuto(auto);

  /* ---------- one-time "drag to spin" hint ---------- */
  let hintT = 0;
  const hideHint = () => { clearTimeout(hintT); root.classList.remove("hinting"); };
  const hint = () => {
    if (reduce.matches || store.get("tje-ring-hint")) return;
    hintT = setTimeout(() => {
      store.set("tje-ring-hint", "1");
      root.classList.add("hinting");
      hintT = setTimeout(hideHint, 4200);
    }, 2400);
  };

  /* ---------- go ---------- */
  let rz = 0;
  window.addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measure(); kick(); }); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
  reduce.addEventListener("change", () => setAuto(!reduce.matches));
  measure();
  setFront();
  if ("IntersectionObserver" in window) { // no frames while the ring is off screen
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) kick(); }, { threshold: 0 }).observe(track);
  }
  deal();
  cancelAnimationFrame(raf); raf = 0;
  last = performance.now();
  frame(last); // first positions right away, before the first paint
  hint();
})();
