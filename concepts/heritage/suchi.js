// Layout 1 · Suchi (the register's index): every service is on the page at once, grouped by category.
// Pointing at a name (or tapping it) brings up its certificate; a marker glides to the chosen entry,
// and the new certificate is dropped on the pile and stamped with the seal.
(() => {
  "use strict";
  const SEVA = (window.SEVA = window.SEVA || {});
  SEVA.pickers = SEVA.pickers || {};
  let mark = null, hoverT = 0;
  // Index entries: under "Certificates" the word is implied; very long names use their short form.
  const ixName = (s) => (s.cat === "cert" ? s.label.replace(/\s*Certificate\b/, "").trim() || s.label : s.label.length > 24 ? s.short : s.label);

  function placeMark(ctx, animate) {
    const b = ctx.items[ctx.current];
    if (!b || !mark) return;
    ctx.host.classList.toggle("no-anim", !animate);
    mark.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    mark.style.width = `${b.offsetWidth}px`;
    mark.style.height = `${b.offsetHeight}px`;
    if (!animate) requestAnimationFrame(() => ctx.host.classList.remove("no-anim"));
  }

  function stampIn(node, delay) {
    node.animate(
      [{ opacity: 0, transform: "translateY(-18px) scale(1.03)" }, { opacity: 1, transform: "none" }],
      { duration: 560, delay, easing: "cubic-bezier(.2,.7,.25,1)", fill: "backwards" },
    );
    node.querySelector(".seal")?.animate(
      [
        { opacity: 0, transform: "rotate(-50deg) scale(1.9)" },
        { opacity: 1, transform: "rotate(-9deg) scale(.9)", offset: .7 },
        { opacity: 1, transform: "rotate(-12deg) scale(1)" },
      ],
      { duration: 560, delay: delay + 320, easing: "cubic-bezier(.3,.55,.35,1)", fill: "backwards" },
    );
  }

  SEVA.pickers.suchi = {
    loop: false,
    spring: false,
    build(ctx) {
      const { D, S, runs, host, make, icon, pad } = ctx;
      host.setAttribute("role", "tablist");
      host.setAttribute("aria-label", "All services");
      host.setAttribute("aria-orientation", "vertical");
      mark = make("span", "ix-mark");
      mark.setAttribute("aria-hidden", "true");
      host.append(mark);

      // Three columns of about the same height: biggest category first, then keep the service order in each column.
      const K = 3, height = Array(K).fill(0), cols = Array.from({ length: K }, () => []);
      [...runs].sort((a, b) => (b.b - b.a) - (a.b - a.a)).forEach((r) => {
        const c = height.indexOf(Math.min(...height));
        cols[c].push(r);
        height[c] += r.b - r.a + 2.6; // entries plus the heading
      });
      const items = [];
      cols.forEach((list) => {
        const col = make("div", "ix-col");
        col.setAttribute("role", "none");
        list.sort((a, b) => a.a - b.a).forEach((r) => {
          const c = D.categories[r.cat];
          const g = make("div", "ix-g");
          g.dataset.cat = r.cat;
          g.setAttribute("role", "none");
          const h = make("p", "ix-h");
          h.setAttribute("aria-hidden", "true");
          const mr = make("span", "ix-hmr", c.mr);
          mr.lang = "mr";
          h.append(icon(D.catIcon[r.cat]), make("span", "ix-hname", c.name), mr);
          g.append(h);
          for (let i = r.a; i <= r.b; i++) {
            const s = S[i], b = make("button", "ix-item");
            b.type = "button";
            b.dataset.cat = s.cat;
            b.setAttribute("aria-label", s.name);
            const docs = make("span", "ix-docs", String(s.docs.length));
            docs.title = `${s.docs.length} documents`;
            b.append(make("span", "ix-no", pad(i + 1)), make("span", "ix-name", ixName(s)), make("span", "ix-short", s.short), make("span", "ix-lead"), docs);
            // Point at an entry to preview it (a short pause, so sweeping the mouse across doesn't flicker).
            b.addEventListener("pointerenter", (e) => {
              if (e.pointerType !== "mouse") return;
              clearTimeout(hoverT);
              hoverT = setTimeout(() => ctx.goTo(i), 110);
            });
            b.addEventListener("pointerleave", () => clearTimeout(hoverT));
            items[i] = b;
            g.append(b);
          }
          col.append(g);
        });
        host.append(col);
      });
      return items;
    },
    measure(ctx) { placeMark(ctx, false); },
    select(ctx, i, prev) { placeMark(ctx, prev >= 0 && !ctx.reduce.matches); },
    intro(ctx, node) { stampIn(node, 200); },
    swap(ctx, next, prev) {
      prev.style.zIndex = 1;
      next.style.zIndex = 2;
      prev.animate(
        [{ opacity: 1, transform: "none" }, { opacity: 0, offset: .6 }, { opacity: 0, transform: "translateY(14px) scale(.985)" }],
        { duration: 360, easing: "cubic-bezier(.3,0,.6,1)", fill: "forwards" },
      ).onfinish = () => prev.remove();
      stampIn(next, 80);
      return 320;
    },
  };
})();
