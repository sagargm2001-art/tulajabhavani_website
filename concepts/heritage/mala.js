// Layout 3 · Mala (the garland): the certificates themselves are strung on a wide arc, centred under the headline.
// There is no swap: the whole garland glides, the one in the middle comes forward and gets its seal stamped.
// Drag or swipe anywhere on it, use the arrow keys, the buttons, the category shortcuts, or click a side card.
(() => {
  "use strict";
  const SEVA = (window.SEVA = window.SEVA || {});
  SEVA.pickers = SEVA.pickers || {};
  let space = 330, a1 = .2, R = 1600, tiltDeg = 8, shrink = .1, vis = 2.3;
  let slides = [];

  SEVA.pickers.mala = {
    tabs: false,
    windIn: 4,
    build(ctx) {
      const { S, N, host, make, buildCert } = ctx;
      host.setAttribute("role", "region");
      host.setAttribute("aria-roledescription", "carousel");
      host.setAttribute("aria-label", "Our services");
      ctx.keys = host;
      const track = make("div", "m-track");
      slides = S.map((s, i) => {
        const sl = make("div", "m-slide");
        sl.setAttribute("role", "group");
        sl.setAttribute("aria-roledescription", "slide");
        sl.setAttribute("aria-label", `${i + 1} of ${N}: ${s.name}`);
        // side cards can't be used directly (inert); a click on one brings it to the middle
        const pick = make("button", "m-pick");
        pick.type = "button";
        pick.tabIndex = -1;
        pick.setAttribute("aria-hidden", "true");
        sl.append(buildCert(i), pick);
        track.append(sl);
        return sl;
      });
      host.append(track);
      return slides;
    },
    measure(ctx) {
      const { host, num } = ctx;
      space = num(host, "--m-space", 330);
      const drop = num(host, "--m-drop", 40);
      a1 = 2 * Math.atan(drop / space); // the arc through the middle card and its neighbours
      R = space / Math.sin(a1);
      tiltDeg = num(host, "--m-tilt", 8);
      shrink = num(host, "--m-shrink", .1);
      vis = num(host, "--m-vis", 2.3);
      host.style.setProperty("--m-R", `${R.toFixed(1)}px`); // for the string the cards hang on
    },
    render(ctx, pos) {
      const { wrap, clamp } = ctx;
      for (let i = 0; i < slides.length; i++) {
        const sl = slides[i], d = wrap(i - pos), ad = Math.abs(d);
        if (ad > vis) { sl.classList.add("is-out"); continue; }
        sl.classList.remove("is-out");
        const a = d * a1;
        const x = R * Math.sin(a), y = R * (1 - Math.cos(a));
        const s = 1 - shrink * Math.min(ad, 2.5);
        sl.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(d * tiltDeg).toFixed(2)}deg) scale(${s.toFixed(3)})`;
        sl.style.opacity = clamp(vis - ad, 0, 1).toFixed(3);
        sl.style.zIndex = String(100 - Math.round(ad * 10));
      }
    },
    select(ctx, i) {
      slides.forEach((sl, k) => {
        const on = k === i;
        sl.classList.toggle("is-on", on);
        sl.firstElementChild.inert = !on;
      });
    },
    drag() { return { axis: "x", px: space }; },
  };
})();
