// Layout 4 · Bahi (the ledger book): an open register. The left page is a drum of service names that rolls in 3D
// past a ruled selection line; the right page is the certificate, and changing service turns the page over the spine.
// On phones the book closes into a pad: the certificate is on top, the drum below it, and pages flip up instead.
(() => {
  "use strict";
  const SEVA = (window.SEVA = window.SEVA || {});
  SEVA.pickers = SEVA.pickers || {};
  const RAD = Math.PI / 180;
  let rows = [], Rd = 190, ang = 15, vis = 80, flip = false;

  SEVA.pickers.bahi = {
    windIn: 5,
    build(ctx) {
      const { S, host, make, pad } = ctx;
      const list = make("div", "d-list");
      list.setAttribute("role", "tablist");
      list.setAttribute("aria-label", "Our services");
      list.setAttribute("aria-orientation", "vertical");
      rows = S.map((s, i) => {
        const b = make("button", "d-item");
        b.type = "button";
        b.dataset.cat = s.cat;
        b.setAttribute("aria-label", s.name);
        const mr = make("span", "d-mr", s.mr);
        mr.lang = "mr";
        b.append(make("span", "d-no", pad(i + 1)), make("span", "d-name", s.label), make("span", "d-short", s.short), mr);
        return b;
      });
      list.append(...rows);
      host.append(list);
      return rows;
    },
    measure(ctx) {
      const { host, num } = ctx;
      Rd = num(host, "--d-r", 190);
      ang = num(host, "--d-step", 15);
      vis = num(host, "--d-vis", 80);
      flip = num(host, "--d-flip", 0) > 0;
    },
    render(ctx, pos) {
      const { wrap, clamp } = ctx;
      for (let i = 0; i < rows.length; i++) {
        const b = rows[i], d = wrap(i - pos), a = d * ang;
        if (Math.abs(a) > vis) { b.classList.add("is-out"); continue; }
        b.classList.remove("is-out");
        const c = Math.cos(a * RAD), y = Rd * Math.sin(a * RAD), z = Rd * (c - 1);
        b.style.transform = `translate3d(0,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(-a).toFixed(2)}deg)`;
        b.style.opacity = (clamp((vis - Math.abs(a)) / 14, 0, 1) * (.25 + .75 * c * c)).toFixed(3);
        b.style.setProperty("--ad", Math.min(Math.abs(d), 3).toFixed(2));
        b.classList.toggle("is-on", Math.abs(d) < .5);
      }
    },
    drag() { return { axis: "y", px: Math.max(24, Rd * ang * RAD) }; },
    intro(ctx, node) { // the page is laid open from the spine (or dropped onto the pad)
      node.animate(
        flip
          ? [{ opacity: 0, transform: "perspective(1400px) rotateX(70deg)" }, { opacity: 1, offset: .3 }, { opacity: 1, transform: "none" }]
          : [{ opacity: 0, transform: "perspective(1800px) rotateY(-80deg)" }, { opacity: 1, offset: .3 }, { opacity: 1, transform: "none" }],
        { duration: 1000, delay: 250, easing: "cubic-bezier(.2,.7,.25,1)", fill: "backwards" },
      );
    },
    // Next: the top page lifts from its outer edge, turns over the spine (or flips up off the pad) and is gone;
    // the next page is already underneath, coming out of the turning page's shadow. Previous: the reverse.
    swap(ctx, next, prev, dir) {
      const slot = ctx.slot;
      const lift = flip ? "perspective(1400px) rotateX(88deg)" : "perspective(1800px) rotateY(-90deg)";
      const over = "perspective(1800px) rotateY(-178deg)";
      const leaf = () => { // the back of the turning page, landing on the left page (book only)
        const l = ctx.make("div", "leaf");
        l.setAttribute("aria-hidden", "true");
        slot.append(l);
        return l;
      };
      if (dir > 0) {
        prev.style.zIndex = 3;
        next.style.zIndex = 1;
        prev.animate([{ transform: "none" }, { transform: lift }], { duration: 430, easing: "cubic-bezier(.45,0,.8,.45)", fill: "forwards" })
          .onfinish = () => prev.remove();
        next.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 780, easing: "cubic-bezier(.3,.5,.4,1)" });
        if (!flip) {
          const l = leaf();
          l.animate([{ transform: lift, opacity: 1 }, { opacity: 1, offset: .55 }, { transform: over, opacity: 0 }],
            { duration: 420, delay: 430, easing: "cubic-bezier(.2,.55,.35,1)", fill: "both" }).onfinish = () => l.remove();
        }
        return 520;
      }
      prev.style.zIndex = 1;
      next.style.zIndex = 3;
      let d0 = 0;
      if (!flip) {
        const l = leaf();
        l.animate([{ transform: over, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: lift, opacity: 1 }],
          { duration: 360, easing: "cubic-bezier(.55,0,.8,.5)", fill: "forwards" }).onfinish = () => l.remove();
        d0 = 360;
      }
      next.animate([{ transform: lift }, { transform: "none" }], { duration: 520, delay: d0, easing: "cubic-bezier(.15,.55,.3,1)", fill: "backwards" })
        .onfinish = () => prev.remove();
      prev.animate([{ opacity: 1 }, { opacity: .5 }], { duration: d0 + 260, easing: "ease-in", fill: "forwards" });
      return d0 + 340;
    },
  };
})();
