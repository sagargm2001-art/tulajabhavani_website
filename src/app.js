// Tuljabhavani Enterprises: progressive enhancement only. Every page works without this file.
// No innerHTML / eval anywhere, so the site can run under a strict CSP with Trusted Types.
// Pages are built with the Astryx design system and ship as plain HTML. Its components show state (open, ticked,
// selected) through classes, so build.mjs renders each stateful part once per state and inlines the differences
// below. setState() applies one of those recorded states, so every control looks exactly like the Astryx original.
(() => {
  "use strict";
  const TWINS = /*TWINS*/{};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").trim();
  const matches = (hay, q) => norm(q).split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
  const site = JSON.parse(($("#site-data") || {}).textContent || "{}");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Put the subtree at `root` into recorded state `k` of table `kind`. False if the table does not fit. */
  const setState = (root, kind, k) => {
    const t = TWINS[kind];
    if (!t || !root) return false;
    const els = [root, ...root.querySelectorAll("*")];
    if (els.length !== t.n) return false;
    for (const [i, cls, attrs] of t.e) {
      const el = els[i];
      if (cls) {
        cls.forEach((list, j) => { if (j !== k) list.forEach((c) => el.classList.remove(c)); });
        cls[k].forEach((c) => el.classList.add(c));
      }
      for (const a in attrs) {
        const v = attrs[a][k];
        if (v === null) el.removeAttribute(a); else el.setAttribute(a, v);
      }
    }
    return true;
  };
  // Text of a button label (Astryx wraps it in spans; the innermost one holds the words).
  const setLabel = (btn, text) => {
    const leaf = $$("span", btn).find((s) => !s.children.length && s.textContent.trim() && !s.hasAttribute("aria-hidden") && s.getAttribute("role") !== "status");
    if (leaf) leaf.textContent = text;
  };

  /* ---------- larger text ---------- */
  const big = $$("[data-textsize]");
  const applyBig = (on) => {
    document.documentElement.classList.toggle("lg", on);
    big.forEach((b) => { if (!setState(b, "textsize", on ? 1 : 0)) b.setAttribute("aria-pressed", String(on)); });
  };
  applyBig(store.get("tje-lg") === "1");
  big.forEach((b) => b.addEventListener("click", () => {
    const on = !document.documentElement.classList.contains("lg");
    applyBig(on);
    store.set("tje-lg", on ? "1" : "0");
  }));

  /* ---------- phone menu (a native <details>): close on Escape, outside tap or link ---------- */
  $$(".tje-menu").forEach((menu) => {
    const close = () => menu.removeAttribute("open");
    document.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) close(); });
    menu.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) { close(); $("summary", menu).focus(); } });
    $$("a", menu).forEach((a) => a.addEventListener("click", close));
  });

  /* ---------- open / closed (India time) ---------- */
  const week = site.hours || [];
  if (week.length) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value]));
    const today = parts.weekday;
    const mins = (+parts.hour) * 60 + (+parts.minute);
    const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
    const nice = (t) => {
      const [h, m] = t.split(":").map(Number);
      const hh = ((h + 11) % 12) + 1;
      return hh + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " am" : " pm");
    };
    const idx = week.findIndex((d) => d.day === today);
    const d = week[idx];
    let open = false, text;
    if (d && d.open && mins >= toMin(d.open) && mins < toMin(d.close)) {
      open = true;
      text = "Open now · closes " + nice(d.close);
    } else if (d && d.open && mins < toMin(d.open)) {
      text = "Closed now · opens today at " + nice(d.open);
    } else if (idx >= 0) {
      for (let i = 1; i <= 7; i++) {
        const n = week[(idx + i) % 7];
        if (n.open) { text = "Closed now · opens " + (i === 1 ? "tomorrow" : n.day) + " at " + nice(n.open); break; }
      }
    }
    if (text) $$("[data-status]").forEach((el) => {
      const dot = el.firstElementChild;
      setState(dot, "status", open ? 1 : 2);
      if (dot) dot.setAttribute("aria-label", open ? "Open" : "Closed");
      const t = $("[data-status-text]", el);
      if (t) t.textContent = text;
    });
    $$(".tje-hours tr[data-day]").forEach((tr) => tr.classList.toggle("is-today", tr.dataset.day === today));
  }

  /* ---------- hero finder ---------- */
  const fq = $("#finder-q");
  if (fq) {
    const items = $$("#finder-results [data-k]");
    const none = $("#finder-none");
    const run = () => {
      const q = fq.value;
      let shown = 0;
      items.forEach((li) => {
        const ok = q.trim() ? matches(li.dataset.k, q) && shown < 8 : li.dataset.pop === "1" && shown < 6;
        li.hidden = !ok;
        if (ok) shown++;
      });
      if (none) none.hidden = shown > 0;
    };
    fq.addEventListener("input", run);
    fq.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const first = items.find((li) => !li.hidden);
      const a = first && $("a", first);
      if (a) { e.preventDefault(); location.href = a.href; }
    });
    $$("[data-fill]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); fq.value = a.dataset.fill; run(); fq.focus();
    }));
    run();
  }

  /* ---------- service desk: category tabs (+ search on /services) ---------- */
  $$("[data-desk]").forEach((desk) => {
    const strip = $("[data-desk-tabs]", desk);
    const tabs = strip ? $$("[data-c]", strip) : [];
    const panels = $$("[data-panel]", desk);
    if (!tabs.length) return;
    tabs.forEach((t, i) => { if (panels[i]) t.setAttribute("aria-controls", panels[i].id); });
    let current = 0;
    const show = (i, user) => {
      current = i;
      if (!setState(strip, "tabs", i)) {
        tabs.forEach((t, k) => {
          if (k === i) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
          t.tabIndex = k === i ? 0 : -1;
        });
      }
      panels.forEach((p, k) => { p.hidden = k !== i; });
      if (user && !reduce) {
        panels[i].classList.remove("enter");
        requestAnimationFrame(() => panels[i].classList.add("enter"));
      }
    };
    tabs.forEach((t, i) => t.addEventListener("click", () => show(i, true)));
    strip.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let n = null;
      if (step) n = (current + step + tabs.length) % tabs.length;
      if (e.key === "Home") n = 0;
      if (e.key === "End") n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); show(n, true); tabs[n].focus(); }
    });

    const q = $("#desk-q", desk);
    if (!q) return;
    const count = $("[data-count]", desk);
    const empty = $("[data-empty]", desk);
    const rows = $$("[data-svc]", desk);
    const total = rows.filter((r) => r.closest("[data-panel]").dataset.panel !== "popular").length;
    const run = () => {
      const term = q.value.trim();
      desk.classList.toggle("searching", !!term);
      if (!term) {
        rows.forEach((r) => { r.hidden = false; });
        show(current, false);
        if (count) count.textContent = `All ${total} services`;
        if (empty) empty.hidden = true;
        return;
      }
      let n = 0;
      panels.forEach((p) => {
        if (p.dataset.panel === "popular") { p.hidden = true; return; } // the same services appear in their own category
        let m = 0;
        $$("[data-svc]", p).forEach((r) => { const ok = matches(r.dataset.k, term); r.hidden = !ok; if (ok) m++; });
        p.hidden = m === 0;
        n += m;
      });
      if (count) count.textContent = n ? `${n} matching service${n > 1 ? "s" : ""}` : "No matching services";
      if (empty) empty.hidden = n > 0;
    };
    q.addEventListener("input", run);
    const pre = new URLSearchParams(location.search).get("q");
    if (pre) q.value = pre;
    run();
  });

  /* ---------- FAQ: open and close answers ---------- */
  $$(".tje-faq .astryx-collapsible").forEach((item) => {
    const trigger = $(".astryx-collapsible-trigger", item);
    const content = $(".astryx-collapsible-content", item);
    if (!trigger || !content) return;
    trigger.addEventListener("click", () => {
      const open = trigger.getAttribute("aria-expanded") !== "true";
      if (!setState(item, "faq", open ? 1 : 0)) {
        trigger.setAttribute("aria-expanded", String(open));
        content.hidden = !open;
      }
    });
  });

  /* ---------- document checklist ---------- */
  const list = $("[data-checklist]");
  if (list) {
    const key = "tje-docs-" + list.dataset.slug;
    const boxes = $$("input[type=checkbox]", list);
    const bar = $("[role=progressbar]", list);
    const fill = bar && $(".astryx-progress-bar-fill", bar);
    const label = bar && document.getElementById(bar.getAttribute("aria-labelledby"));
    const name = (b) => { const l = list.querySelector(`label[for="${b.id}"]`); return l ? l.textContent.trim() : ""; };
    let saved = [];
    try { saved = JSON.parse(store.get(key) || "[]"); } catch { saved = []; }
    boxes.forEach((b, i) => { b.checked = saved.includes(i); });
    const update = (persist) => {
      const done = boxes.filter((b) => b.checked).length, all = boxes.length;
      boxes.forEach((b) => setState(b.closest(".astryx-checkbox-input"), "check", b.checked ? 1 : 0));
      const pct = all ? Math.round((done / all) * 100) : 0;
      if (bar) {
        bar.setAttribute("aria-valuenow", String(done));
        bar.setAttribute("aria-valuetext", `${done} of ${all} ready`);
      }
      if (fill) fill.style.setProperty("--_progress-bar-fill", pct + "%");
      if (label) label.textContent = done === all ? `All ${all} documents ready. Bring them to the counter.` : `${done} of ${all} ready`;
      if (persist) store.set(key, JSON.stringify(boxes.map((b, i) => (b.checked ? i : -1)).filter((i) => i >= 0)));
    };
    boxes.forEach((b) => b.addEventListener("change", () => update(true)));
    update(false);
    list.addEventListener("submit", (e) => e.preventDefault());
    const share = $("[data-share]", list);
    share && share.addEventListener("click", () => {
      const lines = boxes.map((b) => (b.checked ? "✅ " : "⬜ ") + name(b));
      const msg = `Documents for ${list.dataset.name}\n\n${lines.join("\n")}\n\n${site.name}, Worli · Call/WhatsApp ${site.phone}\n${location.href}`;
      window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });
    const print = $("[data-print]", list);
    print && print.addEventListener("click", () => window.print());
    const reset = $("[data-reset]", list);
    reset && reset.addEventListener("click", () => { boxes.forEach((b) => { b.checked = false; }); update(true); });
  }

  /* ---------- enquiry form → WhatsApp ---------- */
  $$("[data-enquiry]").forEach((form) => {
    const msg = $("[data-form-msg]", form);
    const setErr = (input, errId, text) => {
      input.setAttribute("aria-invalid", text ? "true" : "false");
      const e = document.getElementById(errId);
      if (e) e.textContent = text || "";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = form.elements.namedItem("name");
      const phone = form.elements.namedItem("phone");
      const service = form.elements.namedItem("service");
      const note = form.elements.namedItem("text");
      const digits = phone.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
      const okName = !!name.value.trim();
      const okPhone = /^[6-9]\d{9}$/.test(digits);
      setErr(name, "e-name", okName ? "" : "Please enter your name.");
      setErr(phone, "e-phone", okPhone ? "" : "Enter a 10-digit mobile number.");
      if (!okName) { name.focus(); return; }
      if (!okPhone) { phone.focus(); return; }
      const text = [
        `Hello ${site.name}, I need help with: ${service && service.value ? service.value : "a service"}.`,
        `Name: ${name.value.trim()}`,
        `Mobile: ${digits}`,
        note && note.value.trim() ? `Message: ${note.value.trim()}` : "",
      ].filter(Boolean).join("\n");
      const url = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
      const w = window.open(url, "_blank", "noopener");
      if (!w) location.href = url;
      if (msg) msg.textContent = "Opening WhatsApp… If nothing happens, call us on " + site.phone + ".";
    });
  });

  /* ---------- banner carousel (swipe works without JS; this adds arrows, dots, autoplay) ---------- */
  $$("[data-carousel]").forEach((car) => {
    const root = car.closest(".tje-banners") || car;
    const track = $(".tje-car-track", car);
    const slides = track ? $$(".tje-car-slide", track) : [];
    if (slides.length < 2) return;
    const dots = $$(".tje-dot", root);
    const pauseBtn = $(".tje-car-pause", root);
    let index = 0, timer = null, hovering = false, visible = true, userPaused = reduce;
    const mark = (n) => {
      index = n;
      dots.forEach((d, k) => (k === n ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
    };
    const go = (n) => {
      const i = (n + slides.length) % slides.length;
      track.scrollTo({ left: i * track.clientWidth, behavior: reduce ? "auto" : "smooth" });
      mark(i);
    };
    let raf = 0;
    track.addEventListener("scroll", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => mark(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
    }, { passive: true });
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); if (!userPaused && !hovering && visible) timer = setInterval(() => go(index + 1), 6000); };
    const prev = $(".tje-car-prev", car), next = $(".tje-car-next", car);
    prev && prev.addEventListener("click", () => { go(index - 1); start(); });
    next && next.addEventListener("click", () => { go(index + 1); start(); });
    dots.forEach((d, k) => d.addEventListener("click", () => { go(k); start(); }));
    const setPaused = (p) => {
      userPaused = p;
      if (pauseBtn) { setLabel(pauseBtn, p ? "Play" : "Pause"); pauseBtn.setAttribute("aria-label", p ? "Play banners" : "Pause banners"); }
      start();
    };
    setPaused(userPaused);
    pauseBtn && pauseBtn.addEventListener("click", () => setPaused(!userPaused));
    [car, pauseBtn && pauseBtn.parentElement].filter(Boolean).forEach((el) => {
      el.addEventListener("pointerenter", () => { hovering = true; stop(); });
      el.addEventListener("pointerleave", () => { hovering = false; start(); });
      el.addEventListener("focusin", () => { hovering = true; stop(); });
      el.addEventListener("focusout", () => { hovering = false; start(); });
    });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; start(); }, { threshold: 0.3 }).observe(car);
    }
    document.addEventListener("visibilitychange", () => { visible = document.visibilityState === "visible"; start(); });
    window.addEventListener("resize", () => track.scrollTo({ left: index * track.clientWidth }), { passive: true });
  });

  /* ---------- trust numbers: count up once when they scroll into view ---------- */
  // The real figure is already in the HTML (for search engines, no-JS and reduced motion); this only animates it.
  const stats = $$("[data-stat]");
  if (stats.length && "IntersectionObserver" in window && !reduce) {
    const fmt = new Intl.NumberFormat("en-IN");
    const count = (el) => {
      const end = Number(el.dataset.stat), suffix = el.dataset.suffix || "", dur = end > 100 ? 1600 : 1000;
      let t0 = null, done = false;
      // Always land on the real figure, even if animation frames are paused or throttled
      // (background tab, battery saver, search-engine renderers that only advance timers).
      const finish = () => { done = true; el.textContent = fmt.format(end) + suffix; };
      const step = (t) => {
        if (done) return;
        if (t0 === null) t0 = t;
        const p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
        if (p >= 1) return finish();
        el.textContent = fmt.format(Math.round(end * eased)) + suffix;
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 250);
    };
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      count(en.target);
    }), { threshold: 0.5 });
    stats.forEach((el) => io.observe(el));
  }

  /* ---------- map facade (no Google requests until asked) ---------- */
  $$("[data-map]").forEach((btn) => btn.addEventListener("click", () => {
    const box = btn.closest("[data-map-box]");
    if (!box) return;
    const f = document.createElement("iframe");
    f.src = btn.dataset.map;
    f.title = "Map showing " + site.name + " in Worli";
    f.loading = "lazy";
    f.referrerPolicy = "no-referrer-when-downgrade";
    f.allowFullscreen = true;
    box.replaceChildren(f);
  }));
})();
