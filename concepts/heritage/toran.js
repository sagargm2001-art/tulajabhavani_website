// Layout 2 · Toran (the temple arch): the service names sit along a gold arch over the door, like a festive toran.
// The arch itself stays still (it is architecture); the names glide along it. The certificate hangs from the
// apex on two cords and swings out and in like a hanging plaque when the service changes.
(() => {
  "use strict";
  const SEVA = (window.SEVA = window.SEVA || {});
  SEVA.pickers = SEVA.pickers || {};
  const RAD = Math.PI / 180;
  let STEP = 12, W = 0, R = 0, cx = 0, cy = 0, off = 0, tilt = 1, span = 40, fade = .2, shrink = .05, minS = .7, focus = 1;

  SEVA.pickers.toran = {
    windIn: 5,
    build(ctx) {
      const { S, N, host, make } = ctx;
      STEP = 360 / N;
      const list = make("div", "t-list");
      list.setAttribute("role", "tablist");
      list.setAttribute("aria-label", "Our services");
      list.setAttribute("aria-orientation", "horizontal");
      const items = S.map((s) => {
        const b = make("button", "t-item");
        b.type = "button";
        b.dataset.cat = s.cat;
        b.setAttribute("aria-label", s.name);
        const mr = make("span", "t-mr", s.mr);
        mr.lang = "mr";
        b.append(make("span", "t-name", s.short), mr);
        return b;
      });
      list.append(...items);
      host.append(list);
      return items;
    },
    measure(ctx) {
      const { host, num } = ctx;
      W = host.clientWidth;
      R = Math.max(num(host, "--t-rmin", 0), num(host, "--t-r", .62) * W);
      const apex = num(host, "--apex", 130);
      cx = W / 2;
      cy = apex + R;
      off = num(host, "--t-off", 10);
      tilt = num(host, "--t-tilt", 1);
      span = num(host, "--t-span", 40);
      fade = num(host, "--t-fade", .2);
      shrink = num(host, "--t-shrink", .05);
      minS = num(host, "--t-min", .7);
      focus = Math.max(1, num(host, "--t-focus", 1));
      host.style.setProperty("--cx", `${cx.toFixed(1)}px`);
      host.style.setProperty("--cy", `${cy.toFixed(1)}px`);
      host.style.setProperty("--R", `${R.toFixed(1)}px`);
      host.style.setProperty("--step", STEP.toFixed(4));
    },
    render(ctx, pos) {
      const { items, wrap, clamp, smooth } = ctx, r = R + off, base = 1 / focus;
      for (let i = 0; i < items.length; i++) {
        const b = items[i], d = wrap(i - pos), th = d * STEP, ad = Math.abs(d);
        if (Math.abs(th) > span) { b.classList.add("is-out"); continue; }
        b.classList.remove("is-out");
        const a = th * RAD;
        const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
        // names are laid out at the apex size and only ever scaled down, so the text stays sharp
        const s = Math.max(minS, 1 - shrink * ad) * (base + (1 - base) * smooth(1 - ad));
        const edge = clamp((span - Math.abs(th)) / (STEP * 1.2), 0, 1);
        b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(th * tilt).toFixed(2)}deg) scale(${s.toFixed(3)}) translate(-50%,-100%)`;
        b.style.opacity = (Math.max(0, 1 - fade * ad) * edge).toFixed(3);
        b.style.setProperty("--ad", Math.min(ad, 4).toFixed(2));
        b.classList.toggle("is-on", ad < .5);
      }
    },
    drag() { return { axis: "x", px: Math.max(40, (R + off) * STEP * RAD) }; },
    intro(ctx, node) {
      const sway = "cubic-bezier(.45,0,.55,1)"; // each half-swing eases in and out, like a real pendulum
      node.animate(
        [
          { opacity: 0, transform: "translateY(-26px) rotate(-5deg)", easing: "cubic-bezier(.3,0,.4,1)" },
          { opacity: 1, offset: .25 },
          { transform: "rotate(1.6deg)", offset: .5, easing: sway },
          { transform: "rotate(-.5deg)", offset: .78, easing: sway },
          { opacity: 1, transform: "none" },
        ],
        { duration: 1400, delay: 200, fill: "backwards" },
      );
    },
    // The plaque hangs from a point above it: the old one swings away in the direction the names moved,
    // the new one swings in from the other side and settles with a small, damped sway.
    swap(ctx, next, prev, dir) {
      const sway = "cubic-bezier(.45,0,.55,1)";
      prev.style.zIndex = 1;
      next.style.zIndex = 2;
      prev.animate(
        [{ opacity: 1, transform: "none", easing: "cubic-bezier(.5,0,.75,.4)" }, { opacity: .85, offset: .4 }, { opacity: 0, transform: `rotate(${9 * dir}deg)` }],
        { duration: 440, fill: "forwards" },
      ).onfinish = () => prev.remove();
      next.animate(
        [
          { opacity: 0, transform: `rotate(${-11 * dir}deg)`, easing: "cubic-bezier(.35,0,.45,1)" },
          { opacity: 1, offset: .26 },
          { transform: `rotate(${2.2 * dir}deg)`, offset: .47, easing: sway },
          { transform: `rotate(${-.6 * dir}deg)`, offset: .76, easing: sway },
          { opacity: 1, transform: "none" },
        ],
        { duration: 1200, delay: 170, fill: "backwards" },
      );
      return 420;
    },
  };
})();
